"""
API endpoint tests for the galgame project.
"""
import pytest
from datetime import datetime
from fastapi.testclient import TestClient


class TestHealthEndpoint:
    """Test health check endpoints."""

    def test_root_health(self, client: TestClient) -> None:
        """Test root health check endpoint."""
        response = client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "ok"
        assert data["service"] == "galgame"

    def test_api_health(self, client: TestClient) -> None:
        """Test API health check endpoint."""
        response = client.get("/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert data["service"] == "galgame-api"


class TestSubmitScore:
    """Test POST /api/scores endpoint."""

    def test_submit_score_valid(self, client: TestClient) -> None:
        """Test submitting a valid score."""
        payload = {
            "player_name": "TestPlayer",
            "score": 5000,
            "stage": 3,
            "difficulty": "normal"
        }
        response = client.post("/api/scores", json=payload)
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert "score_id" in data
        assert data["message"] == "Score submitted successfully"

    def test_submit_score_easy_difficulty(self, client: TestClient) -> None:
        """Test submitting score with easy difficulty."""
        payload = {
            "player_name": "EasyPlayer",
            "score": 3000,
            "stage": 2,
            "difficulty": "easy"
        }
        response = client.post("/api/scores", json=payload)
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True

    def test_submit_score_hard_difficulty(self, client: TestClient) -> None:
        """Test submitting score with hard difficulty."""
        payload = {
            "player_name": "HardPlayer",
            "score": 15000,
            "stage": 5,
            "difficulty": "hard"
        }
        response = client.post("/api/scores", json=payload)
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True

    def test_submit_score_negative_score(self, client: TestClient) -> None:
        """Test submitting a negative score (should fail)."""
        payload = {
            "player_name": "Cheater",
            "score": -100,
            "stage": 1,
            "difficulty": "easy"
        }
        response = client.post("/api/scores", json=payload)
        # Pydantic validation returns 422 for invalid values
        assert response.status_code == 422
        data = response.json()
        assert "detail" in data

    def test_submit_score_exceeds_max(self, client: TestClient) -> None:
        """Test submitting a score that exceeds maximum possible."""
        # Max for stage 1, easy: 1 * 100 * 100 * 1.0 = 10000
        payload = {
            "player_name": "Hacker",
            "score": 50000,
            "stage": 1,
            "difficulty": "easy"
        }
        response = client.post("/api/scores", json=payload)
        assert response.status_code == 400
        data = response.json()
        assert "detail" in data
        assert "exceeds maximum possible" in data["detail"]

    def test_submit_score_invalid_difficulty(self, client: TestClient) -> None:
        """Test submitting with invalid difficulty."""
        payload = {
            "player_name": "Player",
            "score": 1000,
            "stage": 1,
            "difficulty": "impossible"
        }
        response = client.post("/api/scores", json=payload)
        assert response.status_code == 422  # Pydantic validation error

    def test_submit_score_invalid_stage(self, client: TestClient) -> None:
        """Test submitting with invalid stage (> 10)."""
        payload = {
            "player_name": "Player",
            "score": 1000,
            "stage": 15,
            "difficulty": "easy"
        }
        response = client.post("/api/scores", json=payload)
        assert response.status_code == 422  # Pydantic validation error

    def test_submit_score_empty_player_name(self, client: TestClient) -> None:
        """Test submitting with empty player name."""
        payload = {
            "player_name": "",
            "score": 1000,
            "stage": 1,
            "difficulty": "easy"
        }
        response = client.post("/api/scores", json=payload)
        assert response.status_code == 422  # Pydantic validation error

    def test_submit_score_sanitizes_name(self, client: TestClient) -> None:
        """Test that player name is sanitized."""
        payload = {
            "player_name": "Player<script>alert('xss')</script>",
            "score": 1000,
            "stage": 1,
            "difficulty": "easy"
        }
        response = client.post("/api/scores", json=payload)
        assert response.status_code == 200

    def test_submit_score_case_insensitive_difficulty(self, client: TestClient) -> None:
        """Test that difficulty is case-insensitive."""
        payload = {
            "player_name": "Player",
            "score": 1000,
            "stage": 1,
            "difficulty": "EASY"  # Uppercase
        }
        response = client.post("/api/scores", json=payload)
        assert response.status_code == 200


class TestGetRanking:
    """Test GET /api/ranking endpoint."""

    def test_get_all_rankings(self, client: TestClient, sample_scores) -> None:
        """Test getting all rankings without difficulty filter."""
        response = client.get("/api/ranking")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) == 6  # Sample scores count

        # Check sorting (should be descending by score)
        scores = [item["score"] for item in data]
        assert scores == sorted(scores, reverse=True)

    def test_get_rankings_by_difficulty_easy(self, client: TestClient, sample_scores) -> None:
        """Test getting rankings filtered by easy difficulty."""
        response = client.get("/api/ranking?difficulty=easy")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) == 2
        for item in data:
            assert item["difficulty"] == "easy"

    def test_get_rankings_by_difficulty_normal(self, client: TestClient, sample_scores) -> None:
        """Test getting rankings filtered by normal difficulty."""
        response = client.get("/api/ranking?difficulty=normal")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) == 2
        for item in data:
            assert item["difficulty"] == "normal"

    def test_get_rankings_by_difficulty_hard(self, client: TestClient, sample_scores) -> None:
        """Test getting rankings filtered by hard difficulty."""
        response = client.get("/api/ranking?difficulty=hard")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) == 2
        for item in data:
            assert item["difficulty"] == "hard"

    def test_get_rankings_with_limit(self, client: TestClient, sample_scores) -> None:
        """Test getting rankings with custom limit."""
        response = client.get("/api/ranking?limit=3")
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 3

    def test_get_rankings_invalid_difficulty(self, client: TestClient) -> None:
        """Test getting rankings with invalid difficulty."""
        response = client.get("/api/ranking?difficulty=invalid")
        assert response.status_code == 400
        data = response.json()
        assert "Invalid difficulty" in data["detail"]

    def test_get_rankings_invalid_limit_below(self, client: TestClient) -> None:
        """Test getting rankings with limit below 1."""
        response = client.get("/api/ranking?limit=0")
        assert response.status_code == 422  # Pydantic validation error

    def test_get_rankings_invalid_limit_above(self, client: TestClient) -> None:
        """Test getting rankings with limit above 100."""
        response = client.get("/api/ranking?limit=101")
        assert response.status_code == 422  # Pydantic validation error

    def test_get_rankings_case_insensitive_difficulty(self, client: TestClient, sample_scores) -> None:
        """Test that difficulty filter is case-insensitive."""
        response = client.get("/api/ranking?difficulty=EASY")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        for item in data:
            assert item["difficulty"] == "easy"

    def test_get_rankings_empty_db(self, client: TestClient, clean_db) -> None:
        """Test getting rankings from empty database."""
        response = client.get("/api/ranking")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) == 0

    def test_ranking_response_structure(self, client: TestClient, sample_scores) -> None:
        """Test that ranking response has correct structure."""
        response = client.get("/api/ranking?limit=1")
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 1

        item = data[0]
        assert "player_name" in item
        assert "score" in item
        assert "stage" in item
        assert "difficulty" in item
        assert "played_at" in item

        # Verify types
        assert isinstance(item["player_name"], str)
        assert isinstance(item["score"], int)
        assert isinstance(item["stage"], int)
        assert isinstance(item["difficulty"], str)
        assert isinstance(item["played_at"], str)


class TestScoreValidation:
    """Test score validation logic."""

    def test_max_score_per_stage(self, client: TestClient) -> None:
        """Test maximum score calculation per stage and difficulty."""
        # Stage 1, Easy: max = 1 * 100 * 100 * 1.0 = 10000
        payload = {
            "player_name": "Player1",
            "score": 10000,
            "stage": 1,
            "difficulty": "easy"
        }
        response = client.post("/api/scores", json=payload)
        assert response.status_code == 200

        # Stage 1, Hard: max = 1 * 100 * 100 * 2.0 = 20000
        payload = {
            "player_name": "Player2",
            "score": 20000,
            "stage": 1,
            "difficulty": "hard"
        }
        response = client.post("/api/scores", json=payload)
        assert response.status_code == 200

    def test_stage_5_hard_max(self, client: TestClient) -> None:
        """Test maximum score for stage 5 hard mode."""
        # Stage 5, Hard: max = 5 * 100 * 100 * 2.0 = 100000
        payload = {
            "player_name": "ProPlayer",
            "score": 100000,
            "stage": 5,
            "difficulty": "hard"
        }
        response = client.post("/api/scores", json=payload)
        assert response.status_code == 200

    def test_zero_score_allowed(self, client: TestClient) -> None:
        """Test that zero score is allowed."""
        payload = {
            "player_name": "NewPlayer",
            "score": 0,
            "stage": 1,
            "difficulty": "easy"
        }
        response = client.post("/api/scores", json=payload)
        assert response.status_code == 200


class TestErrorCases:
    """Test various error cases."""

    def test_post_to_nonexistent_endpoint(self, client: TestClient) -> None:
        """Test posting to non-existent endpoint."""
        response = client.post("/api/nonexistent", json={})
        assert response.status_code == 404

    def test_get_nonexistent_endpoint(self, client: TestClient) -> None:
        """Test getting non-existent endpoint."""
        response = client.get("/api/nonexistent")
        assert response.status_code == 404

    def test_malformed_json(self, client: TestClient) -> None:
        """Test submitting malformed JSON."""
        response = client.post(
            "/api/scores",
            data="{invalid json}",
            headers={"Content-Type": "application/json"}
        )
        assert response.status_code == 422

    def test_missing_required_fields(self, client: TestClient) -> None:
        """Test submitting with missing required fields."""
        payload = {
            "player_name": "Player"
            # Missing score, stage, difficulty
        }
        response = client.post("/api/scores", json=payload)
        assert response.status_code == 422
