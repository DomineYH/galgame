"""
SQLite database connection and table creation for the galgame project.
Improved with context managers, schema constraints, and composite indexes.
"""
import sqlite3
from datetime import datetime
from typing import Optional, List, Dict, Any
from pathlib import Path
from contextlib import contextmanager


# Database file path
DB_PATH = Path(__file__).parent.parent / "galgame.db"

# Schema version for migration tracking
SCHEMA_VERSION = 1
VALID_DIFFICULTIES = ("easy", "normal", "hard")


@contextmanager
def get_db_connection():
    """
    Context manager for database connections.
    Ensures proper cleanup even if exceptions occur.

    Yields:
        sqlite3.Connection: Database connection with row factory enabled.

    Example:
        with get_db_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM rankings")
    """
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()


def _migrate_to_v1(cursor) -> None:
    """
    Migration to version 1: Create rankings table with constraints.
    If table exists, migrate data to new schema with constraints.
    """
    # Check if rankings table exists
    cursor.execute(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='rankings'"
    )
    table_exists = cursor.fetchone() is not None

    if table_exists:
        # Check if it has CHECK constraints (already migrated)
        cursor.execute("SELECT sql FROM sqlite_master WHERE type='table' AND name='rankings'")
        schema = cursor.fetchone()
        if schema and "CHECK" in schema[0]:
            # Already has constraints, just create indexes if needed
            return

        # Table exists without constraints - migrate data
        cursor.execute("SELECT COUNT(*) FROM rankings")
        has_data = cursor.fetchone()[0] > 0

        if has_data:
            # Backup existing data
            cursor.execute("""
                CREATE TABLE rankings_backup AS
                SELECT * FROM rankings
            """)

        # Drop old table
        cursor.execute("DROP TABLE rankings")

        if has_data:
            # Clean up backup after migration
            cursor.execute("DROP TABLE rankings_backup")

    # Create new table with constraints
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


def init_db() -> None:
    """
    Initialize the database and create the rankings table if it doesn't exist.
    Applies schema migrations based on version tracking.
    """
    with get_db_connection() as conn:
        cursor = conn.cursor()

        # Create schema version table if not exists
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS schema_version (
                version INTEGER PRIMARY KEY,
                applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # Get current schema version
        cursor.execute("SELECT MAX(version) as v FROM schema_version")
        result = cursor.fetchone()
        current_version = result["v"] if result["v"] is not None else 0

        # Apply migrations
        if current_version < 1:
            _migrate_to_v1(cursor)

            # Create single column indexes
            cursor.execute("""
                CREATE INDEX IF NOT EXISTS idx_rankings_score
                ON rankings (score DESC)
            """)

            cursor.execute("""
                CREATE INDEX IF NOT EXISTS idx_rankings_difficulty
                ON rankings (difficulty)
            """)

            # Create composite index for optimized queries with difficulty filter
            cursor.execute("""
                CREATE INDEX IF NOT EXISTS idx_rankings_difficulty_score
                ON rankings (difficulty, score DESC)
            """)

            # Mark schema version as applied
            cursor.execute(
                "INSERT INTO schema_version (version) VALUES (?)",
                (SCHEMA_VERSION,)
            )

        conn.commit()


def insert_score(player_name: str, score: int, stage: int, difficulty: str) -> int:
    """
    Insert a new score into the rankings table.

    Args:
        player_name: Name of the player.
        score: Score achieved (must be >= 0).
        stage: Stage reached (must be >= 1).
        difficulty: Difficulty level (easy, normal, hard).

    Returns:
        int: The ID of the inserted record.

    Raises:
        ValueError: If difficulty is not valid or values are out of range.
        sqlite3.Error: If database operation fails.
    """
    if difficulty not in VALID_DIFFICULTIES:
        raise ValueError(f"Invalid difficulty: {difficulty}. Must be one of {VALID_DIFFICULTIES}")
    if score < 0:
        raise ValueError(f"Score must be >= 0, got {score}")
    if stage < 1:
        raise ValueError(f"Stage must be >= 1, got {stage}")

    with get_db_connection() as conn:
        cursor = conn.cursor()

        try:
            cursor.execute(
                """
                INSERT INTO rankings (player_name, score, stage, difficulty, played_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (player_name, score, stage, difficulty, datetime.utcnow())
            )
            conn.commit()
            return cursor.lastrowid
        except sqlite3.Error as e:
            conn.rollback()
            raise e


def get_top_scores(limit: int = 100, difficulty: Optional[str] = None) -> List[Dict[str, Any]]:
    """
    Get top scores from the rankings table.

    Args:
        limit: Maximum number of records to return.
        difficulty: Optional difficulty filter (easy, normal, hard).

    Returns:
        List of dictionaries containing ranking data.

    Raises:
        ValueError: If difficulty is provided but not valid.
    """
    if difficulty is not None and difficulty not in VALID_DIFFICULTIES:
        raise ValueError(f"Invalid difficulty: {difficulty}. Must be one of {VALID_DIFFICULTIES}")

    with get_db_connection() as conn:
        cursor = conn.cursor()

        if difficulty:
            # Uses composite index (difficulty, score DESC)
            cursor.execute(
                """
                SELECT id, player_name, score, stage, difficulty, played_at
                FROM rankings
                WHERE difficulty = ?
                ORDER BY score DESC
                LIMIT ?
                """,
                (difficulty, limit)
            )
        else:
            # Uses idx_rankings_score (score DESC)
            cursor.execute(
                """
                SELECT id, player_name, score, stage, difficulty, played_at
                FROM rankings
                ORDER BY score DESC
                LIMIT ?
                """,
                (limit,)
            )

        rows = cursor.fetchall()
        return [dict(row) for row in rows]


def get_db_stats() -> Dict[str, Any]:
    """
    Get database statistics for monitoring.

    Returns:
        Dictionary containing database statistics.
    """
    with get_db_connection() as conn:
        cursor = conn.cursor()

        stats = {}

        # Total records
        cursor.execute("SELECT COUNT(*) as count FROM rankings")
        stats["total_records"] = cursor.fetchone()["count"]

        # Records by difficulty
        cursor.execute("""
            SELECT difficulty, COUNT(*) as count
            FROM rankings
            GROUP BY difficulty
        """)
        stats["by_difficulty"] = {
            row["difficulty"]: row["count"]
            for row in cursor.fetchall()
        }

        # High scores
        cursor.execute("""
            SELECT difficulty, MAX(score) as high_score
            FROM rankings
            GROUP BY difficulty
        """)
        stats["high_scores"] = {
            row["difficulty"]: row["high_score"]
            for row in cursor.fetchall()
        }

        return stats
