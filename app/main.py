"""
FastAPI application setup for the galgame project.
"""
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from pathlib import Path

from app.routers import api, game
from app.database import init_db
from app.security import CSRFMiddleware, limiter


# Create FastAPI application
app = FastAPI(
    title="Galgame API",
    description="A 2D shooter game with leaderboard functionality",
    version="1.0.0"
)

# Attach rate limiter to app state
app.state.limiter = limiter


# Get paths
BASE_DIR = Path(__file__).parent.parent
STATIC_DIR = BASE_DIR / "static"


# Initialize database on startup
@app.on_event("startup")
async def startup_event():
    """Initialize database on application startup."""
    init_db()


# Mount static files directory
if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")
else:
    STATIC_DIR.mkdir(parents=True, exist_ok=True)
    app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


# Include routers (templates are now managed via dependency injection in game.py)
app.include_router(api.router)
app.include_router(game.router)

# Add CSRF middleware (must be added after routes but before the app runs)
app.add_middleware(CSRFMiddleware)


@app.get("/health")
async def root_health():
    """Root health check endpoint."""
    return {"status": "ok", "service": "galgame"}
