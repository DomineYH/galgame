"""
Pytest configuration and fixtures for the galgame project.
"""
import pytest
import sqlite3
import tempfile
from pathlib import Path
from typing import Generator
from datetime import datetime

from fastapi.testclient import TestClient
from fastapi import FastAPI

# Import app and database functions
import sys
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.routers import api, game
from app.database import get_db_connection, init_db, DB_PATH


# Test database path - use in-memory database for isolation
TEST_DB_PATH = ":memory:"


# Create test app without CSRF middleware for testing
def create_test_app() -> FastAPI:
    """
    Create a test FastAPI app without CSRF middleware.

    Returns:
        FastAPI: Test application instance.
    """
    test_app = FastAPI(
        title="Galgame API - Test",
        description="Test version of the Galgame API",
        version="1.0.0"
    )

    # Include routers
    test_app.include_router(api.router)
    test_app.include_router(game.router)

    # Add health check
    @test_app.get("/health")
    async def root_health():
        """Root health check endpoint."""
        return {"status": "ok", "service": "galgame"}

    return test_app


# Create test app instance
test_app = create_test_app()


@pytest.fixture
def test_db() -> Generator[sqlite3.Connection, None, None]:
    """
    Create a test database in memory and initialize schema.

    Yields:
        sqlite3.Connection: Test database connection.
    """
    # Create in-memory database
    conn = sqlite3.connect(TEST_DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row

    # Initialize database schema
    cursor = conn.cursor()

    # Create schema version table
    cursor.execute("""
        CREATE TABLE schema_version (
            version INTEGER PRIMARY KEY,
            applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Create rankings table
    cursor.execute("""
        CREATE TABLE rankings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            player_name TEXT NOT NULL,
            score INTEGER NOT NULL CHECK(score >= 0),
            stage INTEGER NOT NULL CHECK(stage >= 1),
            difficulty TEXT NOT NULL CHECK(difficulty IN ('easy', 'normal', 'hard')),
            played_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Create indexes
    cursor.execute("""
        CREATE INDEX idx_rankings_score ON rankings (score DESC)
    """)

    cursor.execute("""
        CREATE INDEX idx_rankings_difficulty ON rankings (difficulty)
    """)

    cursor.execute("""
        CREATE INDEX idx_rankings_difficulty_score ON rankings (difficulty, score DESC)
    """)

    # Insert schema version
    cursor.execute("INSERT INTO schema_version (version) VALUES (1)")

    conn.commit()

    yield conn

    conn.close()


@pytest.fixture
def sample_scores(test_db: sqlite3.Connection) -> None:
    """
    Populate test database with sample scores.

    Args:
        test_db: Test database connection.
    """
    cursor = test_db.cursor()
    sample_data = [
        ("Player1", 15000, 5, "normal", datetime.utcnow()),
        ("Player2", 20000, 7, "hard", datetime.utcnow()),
        ("Player3", 10000, 3, "easy", datetime.utcnow()),
        ("Player4", 18000, 6, "normal", datetime.utcnow()),
        ("Player5", 12000, 4, "easy", datetime.utcnow()),
        ("Player6", 25000, 10, "hard", datetime.utcnow()),
    ]

    for player_name, score, stage, difficulty, played_at in sample_data:
        cursor.execute(
            """
            INSERT INTO rankings (player_name, score, stage, difficulty, played_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (player_name, score, stage, difficulty, played_at)
        )

    test_db.commit()


@pytest.fixture
def client(test_db: sqlite3.Connection) -> TestClient:
    """
    Create a test client with mocked database.

    Args:
        test_db: Test database connection.

    Returns:
        TestClient: FastAPI test client.
    """
    # Import here to avoid circular dependency
    from app import database

    # Store original DB_PATH
    original_db_path = database.DB_PATH

    # Mock the database connection to use our test database
    def mock_get_connection():
        return test_db

    # Patch the get_db_connection function
    database.get_db_connection = mock_get_connection

    # Create test client with test app (no CSRF middleware)
    with TestClient(test_app) as test_client:
        yield test_client

    # Restore original DB_PATH
    database.DB_PATH = original_db_path
    database.get_db_connection = get_db_connection


@pytest.fixture
def clean_db(test_db: sqlite3.Connection) -> sqlite3.Connection:
    """
    Return a clean test database (no sample data).

    Args:
        test_db: Test database connection.

    Returns:
        sqlite3.Connection: Empty test database.
    """
    # Clear all data from rankings table
    cursor = test_db.cursor()
    cursor.execute("DELETE FROM rankings")
    test_db.commit()

    return test_db
