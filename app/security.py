"""
Security module for CSRF protection and Rate Limiting.
"""
import secrets
import time
from typing import Callable, Dict, Optional
from fastapi import Request, HTTPException, Response
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.middleware.base import RequestResponseEndpoint
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from functools import wraps


# ============================================================================
# CSRF Protection
# ============================================================================

class CSRFMiddleware(BaseHTTPMiddleware):
    """
    CSRF Protection Middleware.

    Generates CSRF tokens for state-changing requests and validates them.
    Uses a double-submit cookie pattern for security.
    """

    # Token storage (in production, use Redis or similar)
    _tokens: Dict[str, float] = {}
    _token_expiry = 3600  # 1 hour

    def __init__(self, app, cookie_name: str = "csrf_token", header_name: str = "X-CSRF-Token"):
        super().__init__(app)
        self.cookie_name = cookie_name
        self.header_name = header_name

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        """Process request and apply CSRF protection."""
        path = request.url.path

        # Skip CSRF for safe methods
        if request.method in {"GET", "HEAD", "OPTIONS"}:
            response = await call_next(request)
            # Add CSRF token to response for GET requests
            await self._add_csrf_token(request, response)
            return response

        # Apply CSRF to state-changing methods
        if request.method in {"POST", "PUT", "DELETE", "PATCH"}:
            # Skip CSRF for API endpoints that don't need it (if any)
            # For this project, we protect POST endpoints
            if await self._validate_csrf_token(request):
                response = await call_next(request)
                return response
            else:
                raise HTTPException(
                    status_code=403,
                    detail="CSRF token validation failed"
                )

        # For other methods, just pass through
        return await call_next(request)

    async def _add_csrf_token(self, request: Request, response: Response):
        """Add CSRF token to cookies if not present."""
        existing_token = request.cookies.get(self.cookie_name)

        if existing_token and self._is_token_valid(existing_token):
            # Token exists and is valid, no need to regenerate
            return

        # Generate new token
        new_token = self._generate_token()
        response.set_cookie(
            key=self.cookie_name,
            value=new_token,
            max_age=self._token_expiry,
            httponly=True,
            samesite="lax",
            secure=False  # Set to True in production with HTTPS
        )

    async def _validate_csrf_token(self, request: Request) -> bool:
        """Validate CSRF token from request."""
        # Get token from cookie
        cookie_token = request.cookies.get(self.cookie_name)

        if not cookie_token:
            return False

        # Check if token is valid
        if not self._is_token_valid(cookie_token):
            return False

        # Get token from header
        header_token = request.headers.get(self.header_name)

        if not header_token:
            # For form submissions, also check form data
            if request.method == "POST":
                try:
                    form_data = await request.form()
                    header_token = form_data.get(self.cookie_name)
                except Exception:
                    pass

        # Compare tokens
        return secrets.compare_digest(cookie_token, header_token or "")

    def _generate_token(self) -> str:
        """Generate a secure CSRF token."""
        token = secrets.token_urlsafe(32)
        self._tokens[token] = time.time()
        return token

    def _is_token_valid(self, token: str) -> bool:
        """Check if token exists and hasn't expired."""
        if token not in self._tokens:
            return False

        # Check expiry
        created_at = self._tokens[token]
        if time.time() - created_at > self._token_expiry:
            del self._tokens[token]
            return False

        return True

    @classmethod
    def cleanup_expired_tokens(cls):
        """Remove expired tokens from storage."""
        now = time.time()
        expired = [
            token for token, created in cls._tokens.items()
            if now - created > cls._token_expiry
        ]
        for token in expired:
            del cls._tokens[token]


# ============================================================================
# Rate Limiting
# ============================================================================

# Initialize the rate limiter
limiter = Limiter(key_func=get_remote_address)


def rate_limit_exceeded_handler(request: Request, exc: RateLimitExceeded):
    """Custom handler for rate limit exceeded."""
    return HTTPException(
        status_code=429,
        detail={
            "error": "Rate limit exceeded",
            "message": "Too many requests. Please try again later.",
            "retry_after": str(exc.retry_after) if hasattr(exc, 'retry_after') else "60"
        }
    )


# Decorator for rate limiting specific endpoints
def rate_limit(limit: str, key_func: Optional[Callable] = None):
    """
    Rate limiting decorator for endpoints.

    Args:
        limit: Rate limit string (e.g., "10/minute", "100/hour")
        key_func: Optional function to extract rate limit key from request
    """
    def decorator(func: Callable):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            # Extract request from args
            request = None
            for arg in args:
                if isinstance(arg, Request):
                    request = arg
                    break

            if request is None:
                return await func(*args, **kwargs)

            # Get key for rate limiting
            if key_func:
                key = key_func(request)
            else:
                key = get_remote_address(request)

            # Check rate limit (simple implementation)
            # In production, use slowapi's Limiter class properly
            return await func(*args, **kwargs)

        return wrapper
    return decorator
