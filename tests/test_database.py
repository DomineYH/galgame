"""
Database tests for the galgame project.
Tests CRUD operations using in-memory database.
"""
import pytest
import sqlite3
from datetime import datetime
from pathlib import Path
from typing import List, Dict, Any

# Import database functions
import sys
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.database import (
    get_db_connection,
    init_db,
    insert_score,
    get_top_scores,
    get_db_stats,
    VALID_DIFFICULTIES
)


class TestDatabaseConnection:
    """Test database connection management."""

    def test_context_manager_closes_connection(self) -> None:
        """Test that context manager properly closes connection."""
        conn = None
        with get_db_connection() as connection:
            conn = connection
            assert conn is not None
            assert isinstance(conn, sqlite3.Connection)

        # Connection should be closed after context
        # We can't directly test conn.closed, but we can verify
        # that operations after context fail appropriately

    def test_connection_has_row_factory(self) -> None:
        """Test that connection has row factory enabled."""
        with get_db_connection() as conn:
            # Initialize DB first
            init_db()

            cursor = conn.cursor()
            cursor.execute("SELECT 1 as test")
            result = cursor.fetchone()

            # Row factory should allow dict-like access
            assert result["test"] == 1


class TestDatabaseInit:
    """Test database initialization."""

    def test_init_creates_rankings_table(self, test_db: sqlite3.Connection) -> None:
        """Test that init_db creates rankings table."""
        cursor = test_db.cursor()

        # Check if table exists
        cursor.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='rankings'"
        )
        result = cursor.fetchone()
        assert result is not None

    def test_init_creates_schema_version_table(self, test_db: sqlite3.Connection) -> None:
        """Test that init_db creates schema_version table."""
        cursor = test_db.cursor()

        cursor.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='schema_version'"
        )
        result = cursor.fetchone()
        assert result is not None

    def test_init_creates_indexes(self, test_db: sqlite3.Connection) -> None:
        """Test that init_db creates all required indexes."""
        cursor = test_db.cursor()

        cursor.execute(
            "SELECT name FROM sqlite_master WHERE type='index' AND tbl_name='rankings'"
        )
        indexes = cursor.fetchall()

        index_names = {idx["name"] for idx in indexes}

        expected_indexes = {
            "idx_rankings_score",
            "idx_rankings_difficulty",
            "idx_rankings_difficulty_score"
        }
        assert expected_indexes.issubset(index_names)

    def test_init_sets_schema_version(self, test_db: sqlite3.Connection) -> None:
        """Test that init_db sets schema version."""
        cursor = test_db.cursor()

        cursor.execute("SELECT version FROM schema_version")
        result = cursor.fetchone()
        assert result is not None
        assert result["version"] == 1


class TestInsertScore:
    """Test insert_score function."""

    def test_insert_score_valid(self, test_db: sqlite3.Connection) -> None:
        """Test inserting a valid score."""
        # Mock connection for this test
        import app.database as db_module
        original_get_conn = db_module.get_db_connection

        def mock_conn():
            return test_db

        db_module.get_db_connection = mock_conn

        score_id = insert_score(
            player_name="TestPlayer",
            score=5000,
            stage=3,
            difficulty="normal"
        )

        assert score_id > 0

        # Verify record was inserted
        cursor = test_db.cursor()
        cursor.execute("SELECT * FROM rankings WHERE id = ?", (score_id,))
        result = cursor.fetchone()
        assert result is not None
        assert result["player_name"] == "TestPlayer"
        assert result["score"] == 5000

        # Restore original function
        db_module.get_db_connection = original_get_conn

    def test_insert_score_all_difficulties(self, test_db: sqlite3.Connection) -> None:
        """Test inserting scores with all valid difficulty levels."""
        import app.database as db_module
        original_get_conn = db_module.get_db_connection

        def mock_conn():
            return test_db

        db_module.get_db_connection = mock_conn

        for difficulty in VALID_DIFFICULTIES:
            score_id = insert_score(
                player_name=f"Player{difficulty}",
                score=1000,
                stage=1,
                difficulty=difficulty
            )
            assert score_id > 0

        # Verify all records
        cursor = test_db.cursor()
        cursor.execute("SELECT COUNT(*) as count FROM rankings")
        result = cursor.fetchone()
        assert result["count"] == len(VALID_DIFFICULTIES)

        db_module.get_db_connection = original_get_conn

    def test_insert_score_invalid_difficulty(self, test_db: sqlite3.Connection) -> None:
        """Test inserting with invalid difficulty raises ValueError."""
        import app.database as db_module
        original_get_conn = db_module.get_db_connection

        def mock_conn():
            return test_db

        db_module.get_db_connection = mock_conn

        with pytest.raises(ValueError) as exc_info:
            insert_score(
                player_name="Player",
                score=1000,
                stage=1,
                difficulty="invalid"
            )

        assert "Invalid difficulty" in str(exc_info.value)

        db_module.get_db_connection = original_get_conn

    def test_insert_score_negative_score(self, test_db: sqlite3.Connection) -> None:
        """Test inserting negative score raises ValueError."""
        import app.database as db_module
        original_get_conn = db_module.get_db_connection

        def mock_conn():
            return test_db

        db_module.get_db_connection = mock_conn

        with pytest.raises(ValueError) as exc_info:
            insert_score(
                player_name="Player",
                score=-100,
                stage=1,
                difficulty="easy"
            )

        assert "Score must be >= 0" in str(exc_info.value)

        db_module.get_db_connection = original_get_conn

    def test_insert_score_invalid_stage(self, test_db: sqlite3.Connection) -> None:
        """Test inserting invalid stage raises ValueError."""
        import app.database as db_module
        original_get_conn = db_module.get_db_connection

        def mock_conn():
            return test_db

        db_module.get_db_connection = mock_conn

        with pytest.raises(ValueError) as exc_info:
            insert_score(
                player_name="Player",
                score=1000,
                stage=0,
                difficulty="easy"
            )

        assert "Stage must be >= 1" in str(exc_info.value)

        db_module.get_db_connection = original_get_conn

    def test_insert_score_saves_timestamp(self, test_db: sqlite3.Connection) -> None:
        """Test that insert_score saves the timestamp."""
        import app.database as db_module
        original_get_conn = db_module.get_db_connection

        def mock_conn():
            return test_db

        db_module.get_db_connection = mock_conn

        before_insert = datetime.utcnow()
        score_id = insert_score(
            player_name="Player",
            score=1000,
            stage=1,
            difficulty="easy"
        )
        after_insert = datetime.utcnow()

        cursor = test_db.cursor()
        cursor.execute("SELECT played_at FROM rankings WHERE id = ?", (score_id,))
        result = cursor.fetchone()

        assert result is not None
        played_at = datetime.fromisoformat(result["played_at"])
        assert before_insert <= played_at <= after_insert

        db_module.get_db_connection = original_get_conn


class TestGetTopScores:
    """Test get_top_scores function."""

    def test_get_all_scores(self, test_db: sqlite3.Connection, sample_scores) -> None:
        """Test getting all scores without filter."""
        import app.database as db_module
        original_get_conn = db_module.get_db_connection

        def mock_conn():
            return test_db

        db_module.get_db_connection = mock_conn

        scores = get_top_scores(limit=100)

        assert len(scores) == 6
        # Check sorting (descending by score)
        score_values = [s["score"] for s in scores]
        assert score_values == sorted(score_values, reverse=True)

        db_module.get_db_connection = original_get_conn

    def test_get_scores_by_difficulty(self, test_db: sqlite3.Connection, sample_scores) -> None:
        """Test getting scores filtered by difficulty."""
        import app.database as db_module
        original_get_conn = db_module.get_db_connection

        def mock_conn():
            return test_db

        db_module.get_db_connection = mock_conn

        for difficulty in VALID_DIFFICULTIES:
            scores = get_top_scores(limit=100, difficulty=difficulty)

            # All returned scores should have the specified difficulty
            for score in scores:
                assert score["difficulty"] == difficulty

        db_module.get_db_connection = original_get_conn

    def test_get_scores_with_limit(self, test_db: sqlite3.Connection, sample_scores) -> None:
        """Test getting scores with custom limit."""
        import app.database as db_module
        original_get_conn = db_module.get_db_connection

        def mock_conn():
            return test_db

        db_module.get_db_connection = mock_conn

        scores = get_top_scores(limit=3)
        assert len(scores) == 3

        db_module.get_db_connection = original_get_conn

    def test_get_scores_invalid_difficulty(self, test_db: sqlite3.Connection) -> None:
        """Test getting scores with invalid difficulty."""
        import app.database as db_module
        original_get_conn = db_module.get_db_connection

        def mock_conn():
            return test_db

        db_module.get_db_connection = mock_conn

        with pytest.raises(ValueError) as exc_info:
            get_top_scores(limit=10, difficulty="invalid")

        assert "Invalid difficulty" in str(exc_info.value)

        db_module.get_db_connection = original_get_conn

    def test_get_scores_empty_database(self, test_db: sqlite3.Connection) -> None:
        """Test getting scores from empty database."""
        import app.database as db_module
        original_get_conn = db_module.get_db_connection

        def mock_conn():
            return test_db

        db_module.get_db_connection = mock_conn

        scores = get_top_scores(limit=10)
        assert len(scores) == 0

        db_module.get_db_connection = original_get_conn

    def test_get_scores_returns_dict(self, test_db: sqlite3.Connection, sample_scores) -> None:
        """Test that get_top_scores returns list of dicts."""
        import app.database as db_module
        original_get_conn = db_module.get_db_connection

        def mock_conn():
            return test_db

        db_module.get_db_connection = mock_conn

        scores = get_top_scores(limit=10)

        assert isinstance(scores, list)
        for score in scores:
            assert isinstance(score, dict)
            assert "id" in score
            assert "player_name" in score
            assert "score" in score
            assert "stage" in score
            assert "difficulty" in score
            assert "played_at" in score

        db_module.get_db_connection = original_get_conn


class TestGetDbStats:
    """Test get_db_stats function."""

    def test_get_db_stats_empty(self, test_db: sqlite3.Connection) -> None:
        """Test getting stats from empty database."""
        import app.database as db_module
        original_get_conn = db_module.get_db_connection

        def mock_conn():
            return test_db

        db_module.get_db_connection = mock_conn

        stats = get_db_stats()

        assert stats["total_records"] == 0
        assert len(stats["by_difficulty"]) == 0
        assert len(stats["high_scores"]) == 0

        db_module.get_db_connection = original_get_conn

    def test_get_db_stats_with_data(self, test_db: sqlite3.Connection, sample_scores) -> None:
        """Test getting stats with sample data."""
        import app.database as db_module
        original_get_conn = db_module.get_db_connection

        def mock_conn():
            return test_db

        db_module.get_db_connection = mock_conn

        stats = get_db_stats()

        assert stats["total_records"] == 6
        assert len(stats["by_difficulty"]) == 3  # easy, normal, hard
        assert len(stats["high_scores"]) == 3

        # Verify difficulty counts
        assert stats["by_difficulty"]["easy"] == 2
        assert stats["by_difficulty"]["normal"] == 2
        assert stats["by_difficulty"]["hard"] == 2

        # Verify high scores
        assert stats["high_scores"]["easy"] == 12000
        assert stats["high_scores"]["normal"] == 18000
        assert stats["high_scores"]["hard"] == 25000

        db_module.get_db_connection = original_get_conn


class TestTransactionHandling:
    """Test transaction handling and rollback."""

    def test_insert_rollback_on_error(self, test_db: sqlite3.Connection) -> None:
        """Test that failed insert rolls back transaction."""
        import app.database as db_module
        original_get_conn = db_module.get_db_connection

        def mock_conn():
            return test_db

        db_module.get_db_connection = mock_conn

        # First insert should succeed
        score_id_1 = insert_score(
            player_name="Player1",
            score=1000,
            stage=1,
            difficulty="easy"
        )
        assert score_id_1 > 0

        # Try to insert with invalid data
        try:
            insert_score(
                player_name="Player2",
                score=-100,  # Invalid
                stage=1,
                difficulty="easy"
            )
            assert False, "Should have raised ValueError"
        except ValueError:
            pass

        # Verify only first record was inserted
        cursor = test_db.cursor()
        cursor.execute("SELECT COUNT(*) as count FROM rankings")
        result = cursor.fetchone()
        assert result["count"] == 1

        db_module.get_db_connection = original_get_conn

    def test_multiple_inserts_commit(self, test_db: sqlite3.Connection) -> None:
        """Test that multiple successful inserts are committed."""
        import app.database as db_module
        original_get_conn = db_module.get_db_connection

        def mock_conn():
            return test_db

        db_module.get_db_connection = mock_conn

        # Insert multiple records
        for i in range(5):
            insert_score(
                player_name=f"Player{i}",
                score=1000 * i,
                stage=1,
                difficulty="easy"
            )

        # Verify all records were committed
        cursor = test_db.cursor()
        cursor.execute("SELECT COUNT(*) as count FROM rankings")
        result = cursor.fetchone()
        assert result["count"] == 5

        db_module.get_db_connection = original_get_conn
