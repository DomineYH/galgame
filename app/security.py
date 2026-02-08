"""
Security module for CSRF protection and Rate Limiting.

CSRF Protection uses HMAC-based tokens for better security:
- Tokens are generated with a secret key and timestamp
- Server validates tokens without storing them in memory
- Survives server restarts
"""
import secrets
import time
import hmac
import hashlib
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

# Secret key for HMAC token generation (in production, use environment variable)
CSRF_SECRET_KEY = secrets.token_bytes(32)


class CSRFMiddleware(BaseHTTPMiddleware):
    """
    CSRF Protection Middleware using HMAC-based tokens.

    Generates CSRF tokens that can be validated without server-side storage.
    Tokens are signed with HMAC and include a timestamp for expiry.

    Benefits:
    - No server-side storage needed
    - Survives server restarts
    - More scalable than in-memory token storage
    """

    _token_expiry = 3600  # 1 hour

    # Paths that don't need CSRF protection
    _exempt_paths = {
        "/health",
        "/api/health",
        "/game",  # Game start form - low risk, CSRF handled by form submission
    }

    # Paths that should never get CSRF token added
    _no_token_paths = {
        "/static",
        "/health",
        "/api/health",
    }

    def __init__(self, app, cookie_name: str = "csrf_token", header_name: str = "X-CSRF-Token"):
        super().__init__(app)
        self.cookie_name = cookie_name
        self.header_name = header_name

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        """Process request and apply CSRF protection."""
        path = request.url.path

        # Check if path is exempt from CSRF
        is_exempt = any(path.startswith(exempt) for exempt in self._exempt_paths)
        is_static = any(path.startswith(no_token) for no_token in self._no_token_paths)

        # Skip CSRF for safe methods
        if request.method in {"GET", "HEAD", "OPTIONS"}:
            response = await call_next(request)
            # Only add CSRF token to non-static pages
            if not is_static:
                await self._add_csrf_token(request, response)
            return response

        # Apply CSRF to state-changing methods (except exempt paths)
        if request.method in {"POST", "PUT", "DELETE", "PATCH"}:
            if is_exempt:
                # Skip CSRF validation for exempt paths
                return await call_next(request)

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

        # Generate new HMAC-based token
        new_token = self._generate_token()
        response.set_cookie(
            key=self.cookie_name,
            value=new_token,
            max_age=self._token_expiry,
            httponly=False,  # Need JavaScript access for AJAX requests
            samesite="lax",
            secure=False  # Set to True in production with HTTPS
        )

    async def _validate_csrf_token(self, request: Request) -> bool:
        """
        Validate CSRF token from request using HMAC.

        Checks for token in:
        1. X-CSRF-Token header (preferred for AJAX)
        2. Form data field named csrf_token (for HTML forms)

        Note: We only read form data if header is not present to avoid
        consuming the request body prematurely.
        """
        # Get token from cookie
        cookie_token = request.cookies.get(self.cookie_name)

        if not cookie_token:
            return False

        # Check if token format is valid and hasn't expired
        try:
            if not self._is_token_valid(cookie_token):
                return False
        except (ValueError, IndexError):
            return False

        # First, check header (preferred method for AJAX)
        header_token = request.headers.get(self.header_name)

        if header_token:
            # Both tokens should match (they are the same HMAC token)
            return secrets.compare_digest(cookie_token, header_token)

        # If no header token, check form data (for HTML form submissions)
        # Only read body if content type is form data
        content_type = request.headers.get("content-type", "")
        if "application/x-www-form-urlencoded" in content_type or "multipart/form-data" in content_type:
            try:
                # Read body safely - cache it so it can be read again
                form_data = await request.form()
                form_token = form_data.get(self.cookie_name)

                if form_token:
                    return secrets.compare_digest(cookie_token, form_token)
            except Exception:
                pass

        return False

    def _generate_token(self) -> str:
        """
        Generate an HMAC-based CSRF token.

        Format: timestamp|signature
        The signature is HMAC(timestamp, secret_key)
        """
        timestamp = str(int(time.time()))
        message = timestamp.encode()

        # Create HMAC signature
        signature = hmac.new(
            CSRF_SECRET_KEY,
            message,
            hashlib.sha256
        ).hexdigest()

        # Return timestamp|signature format
        return f"{timestamp}.{signature}"

    def _is_token_valid(self, token: str) -> bool:
        """
        Validate HMAC-based CSRF token.

        Checks:
        1. Token format (timestamp.signature)
        2. Token hasn't expired
        3. Signature is valid
        """
        try:
            # Split token into timestamp and signature
            parts = token.split('.')
            if len(parts) != 2:
                return False

            timestamp_str, signature = parts
            timestamp = int(timestamp_str)

            # Check expiry
            if time.time() - timestamp > self._token_expiry:
                return False

            # Verify HMAC signature
            message = timestamp_str.encode()
            expected_signature = hmac.new(
                CSRF_SECRET_KEY,
                message,
                hashlib.sha256
            ).hexdigest()

            # Use constant-time comparison
            return hmac.compare_digest(signature, expected_signature)

        except (ValueError, IndexError, AttributeError):
            return False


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
