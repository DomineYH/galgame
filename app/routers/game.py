"""
Game page routes for the galgame project.
"""
from fastapi import APIRouter, Request, Form, Depends
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.templating import Jinja2Templates
from typing import Optional
from urllib.parse import quote
from functools import lru_cache


router = APIRouter(tags=["game"])


@lru_cache()
def get_templates():
    """
    Dependency function to get Jinja2 templates engine.
    This ensures templates are properly configured and can be easily tested.
    """
    from pathlib import Path
    BASE_DIR = Path(__file__).parent.parent.parent
    TEMPLATES_DIR = BASE_DIR / "app" / "templates"
    return Jinja2Templates(directory=str(TEMPLATES_DIR))


@router.get("/", response_class=HTMLResponse)
async def index(
    request: Request,
    templates: Jinja2Templates = Depends(get_templates)
):
    """
    Render the main index page.

    Args:
        request: FastAPI request object.
        templates: Jinja2 templates engine (injected via dependency).

    Returns:
        HTML response with the index page.
    """
    return templates.TemplateResponse(
        "index.html",
        {"request": request}
    )


@router.get("/game", response_class=HTMLResponse)
async def game_page(
    request: Request,
    player_name: Optional[str] = "PLAYER",
    difficulty: Optional[str] = "normal",
    templates: Jinja2Templates = Depends(get_templates)
):
    """
    Render the game page.

    Args:
        request: FastAPI request object.
        player_name: Player name from query params.
        difficulty: Difficulty level from query params.
        templates: Jinja2 templates engine (injected via dependency).

    Returns:
        HTML response with the game page.
    """
    return templates.TemplateResponse(
        "game.html",
        {
            "request": request,
            "player_name": player_name[:10],  # Limit to 10 characters
            "difficulty": difficulty.lower() if difficulty in ["easy", "normal", "hard"] else "normal"
        }
    )


@router.post("/game")
async def start_game(
    request: Request,
    player_name: str = Form(...),
    difficulty: str = Form("normal")
):
    """
    Handle game start form submission and redirect to game page.

    Args:
        request: FastAPI request object.
        player_name: Player name from form.
        difficulty: Difficulty level from form.

    Returns:
        Redirect to game page with URL-encoded query parameters.
    """
    # Validate and sanitize
    difficulty = difficulty.lower() if difficulty in ["easy", "normal", "hard"] else "normal"
    player_name = player_name[:10] if player_name else "PLAYER"

    # URL encode parameters to handle special characters safely
    encoded_player_name = quote(player_name, safe='')
    encoded_difficulty = quote(difficulty, safe='')

    return RedirectResponse(
        url=f"/game?player_name={encoded_player_name}&difficulty={encoded_difficulty}",
        status_code=303
    )


@router.get("/rankings", response_class=HTMLResponse)
async def rankings_page(
    request: Request,
    templates: Jinja2Templates = Depends(get_templates)
):
    """
    Render the rankings page.

    Args:
        request: FastAPI request object.
        templates: Jinja2 templates engine (injected via dependency).

    Returns:
        HTML response with the rankings page.
    """
    # Fetch top rankings
    from app.database import get_top_scores
    rankings = get_top_scores(limit=50)

    return templates.TemplateResponse(
        "rankings.html",
        {"request": request, "rankings": rankings}
    )
