"""
API routes for the galgame project.
"""
from fastapi import APIRouter, HTTPException, Query, Request, Response
from typing import List, Optional

from app.models import RankingResponse, ScoreSubmit, validate_score
from app.database import get_top_scores, insert_score


router = APIRouter(prefix="/api", tags=["api"])

# In-memory rate limit storage (in production, use Redis)
_rate_limit_store: dict = {}


def _check_rate_limit(request: Request, limit: int = 10, window: int = 60) -> bool:
    """
    Check rate limit based on client IP.

    Args:
        request: FastAPI request object
        limit: Maximum number of requests allowed
        window: Time window in seconds

    Returns:
        True if within rate limit, False otherwise
    """
    # Get client IP
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        client_ip = forwarded.split(",")[0].strip()
    else:
        client_ip = request.client.host if request.client else "unknown"

    import time
    current_time = int(time.time())

    # Get or create client's request history
    if client_ip not in _rate_limit_store:
        _rate_limit_store[client_ip] = []

    # Remove expired entries
    _rate_limit_store[client_ip] = [
        timestamp for timestamp in _rate_limit_store[client_ip]
        if current_time - timestamp < window
    ]

    # Check if limit exceeded
    if len(_rate_limit_store[client_ip]) >= limit:
        return False

    # Add current request
    _rate_limit_store[client_ip].append(current_time)
    return True


@router.get("/ranking", response_model=List[RankingResponse])
async def get_ranking(
    difficulty: Optional[str] = Query(
        None,
        description="Filter by difficulty level: easy, normal, or hard"
    ),
    limit: int = Query(
        100,
        ge=1,
        le=100,
        description="Maximum number of rankings to return"
    )
) -> List[RankingResponse]:
    """
    Get top scores from the leaderboard.

    Args:
        difficulty: Optional difficulty filter (easy, normal, hard).
        limit: Maximum number of results (1-100).

    Returns:
        List of ranking entries sorted by score descending.

    Raises:
        HTTPException: If difficulty parameter is invalid.
    """
    # Validate difficulty if provided
    if difficulty is not None:
        allowed_difficulties = {'easy', 'normal', 'hard'}
        if difficulty.lower() not in allowed_difficulties:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid difficulty. Must be one of: {allowed_difficulties}"
            )
        difficulty = difficulty.lower()

    try:
        rankings = get_top_scores(limit=limit, difficulty=difficulty)
        return rankings
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to retrieve rankings: {str(e)}"
        )


@router.get("/scores", response_model=List[RankingResponse])
async def get_scores(
    request: Request,
    difficulty: Optional[str] = Query(
        None,
        description="Filter by difficulty level: easy, normal, or hard"
    ),
    limit: int = Query(
        50,
        ge=1,
        le=100,
        description="Maximum number of rankings to return"
    )
) -> List[RankingResponse]:
    """
    Get top scores from the leaderboard (with rate limiting).

    Args:
        request: FastAPI request object for rate limiting
        difficulty: Optional difficulty filter (easy, normal, hard).
        limit: Maximum number of results (1-100).

    Returns:
        List of ranking entries sorted by score descending.

    Raises:
        HTTPException: If difficulty parameter is invalid or rate limit exceeded.
    """
    # Apply rate limiting: 10 requests per minute per IP
    if not _check_rate_limit(request, limit=10, window=60):
        raise HTTPException(
            status_code=429,
            detail="Too many requests. Please try again later.",
            headers={"Retry-After": "60"}
        )

    # Validate difficulty if provided
    if difficulty is not None:
        allowed_difficulties = {'easy', 'normal', 'hard'}
        if difficulty.lower() not in allowed_difficulties:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid difficulty. Must be one of: {allowed_difficulties}"
            )
        difficulty = difficulty.lower()

    try:
        rankings = get_top_scores(limit=limit, difficulty=difficulty)
        return rankings
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to retrieve rankings: {str(e)}"
        )


@router.post("/scores")
@router.post("/score")  # Alias for compatibility with existing frontend code
async def submit_score(request: Request, score_data: ScoreSubmit) -> dict:
    """
    Submit a new score to the leaderboard (with rate limiting).

    Args:
        request: FastAPI request object for rate limiting
        score_data: Score submission data.

    Returns:
        Dictionary with submission result.

    Raises:
        HTTPException: If score validation fails, rate limit exceeded, or submission fails.
    """
    # Apply rate limiting: 10 submissions per minute per IP
    if not _check_rate_limit(request, limit=10, window=60):
        raise HTTPException(
            status_code=429,
            detail="Too many score submissions. Please try again later.",
            headers={"Retry-After": "60"}
        )

    # Validate score against game logic constraints
    is_valid, error_message = validate_score(
        score=score_data.score,
        stage=score_data.stage,
        difficulty=score_data.difficulty
    )

    if not is_valid:
        raise HTTPException(
            status_code=400,
            detail=error_message
        )

    try:
        score_id = insert_score(
            player_name=score_data.player_name,
            score=score_data.score,
            stage=score_data.stage,
            difficulty=score_data.difficulty
        )

        return {
            "success": True,
            "score_id": score_id,
            "message": "Score submitted successfully"
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to submit score: {str(e)}"
        )


@router.get("/health")
async def health_check() -> dict:
    """
    Health check endpoint.

    Returns:
        Dictionary with API status.
    """
    return {"status": "healthy", "service": "galgame-api"}
