"""
Pydantic models for the galgame project.
"""
from pydantic import BaseModel, Field, validator
from datetime import datetime
from typing import Optional


# Maximum possible score per stage (used for validation)
MAX_STAGE_SCORE = 10000

# Difficulty multipliers for score validation
DIFFICULTY_MULTIPLIERS = {
    'easy': 1.0,
    'normal': 1.5,
    'hard': 2.0
}

# Base score per enemy kill
BASE_POINTS_PER_ENEMY = 100


class RankingResponse(BaseModel):
    """Model for ranking data returned to clients."""

    player_name: str = Field(..., description="Name of the player")
    score: int = Field(..., ge=0, description="Score achieved by the player")
    stage: int = Field(..., ge=1, description="Stage reached by the player")
    difficulty: str = Field(..., description="Difficulty level: easy, normal, or hard")
    played_at: datetime = Field(..., description="Timestamp when the score was achieved")

    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }


class ScoreSubmit(BaseModel):
    """Model for score submission requests."""

    player_name: str = Field(..., min_length=1, max_length=50, description="Player name")
    score: int = Field(..., ge=0, description="Score achieved")
    stage: int = Field(..., ge=1, le=10, description="Stage reached")
    difficulty: str = Field(..., description="Difficulty level: easy, normal, or hard")

    @validator('difficulty')
    def validate_difficulty(cls, v):
        """Validate that difficulty is one of the allowed values."""
        allowed = {'easy', 'normal', 'hard'}
        if v.lower() not in allowed:
            raise ValueError(f"difficulty must be one of {allowed}")
        return v.lower()

    @validator('player_name')
    def sanitize_player_name(cls, v):
        """Sanitize player name to prevent injection."""
        # Remove any special characters that could be problematic
        return ''.join(c for c in v if c.isalnum() or c in (' ', '-', '_')).strip()


class ScoreValidation(BaseModel):
    """Model for validating score submissions."""

    max_score: int = Field(..., ge=0, description="Maximum possible score for the stage")
    stage: int = Field(..., ge=1, description="Stage number")

    @validator('max_score')
    def validate_max_score(cls, v, values):
        """Validate that max_score is within reasonable bounds."""
        if 'stage' in values:
            stage = values['stage']
            calculated_max = stage * MAX_STAGE_SCORE
            if v > calculated_max:
                raise ValueError(f"max_score cannot exceed {calculated_max} for stage {stage}")
        return v


def validate_score(score: int, stage: int, difficulty: str) -> tuple[bool, Optional[str]]:
    """
    Validate a score submission for game logic constraints.

    Args:
        score: The submitted score.
        stage: The stage reached (1-10).
        difficulty: The difficulty level (easy, normal, hard).

    Returns:
        Tuple of (is_valid, error_message).
    """
    # Basic score validation: must be non-negative
    if score < 0:
        return False, "Score cannot be negative"

    # Validate difficulty
    if difficulty not in DIFFICULTY_MULTIPLIERS:
        return False, f"Invalid difficulty: {difficulty}"

    # Calculate maximum possible score for the given stage and difficulty
    # Max score = stage * enemies_per_stage * base_points * difficulty_multiplier
    enemies_per_stage = 100  # Assuming max 100 enemies per stage
    max_possible_score = (
        stage * enemies_per_stage * BASE_POINTS_PER_ENEMY * DIFFICULTY_MULTIPLIERS[difficulty]
    )

    # Round to integer since scores are whole numbers
    max_possible_score = int(max_possible_score)

    if score > max_possible_score:
        return False, (
            f"Score {score} exceeds maximum possible score {max_possible_score} "
            f"for stage {stage} on {difficulty} difficulty"
        )

    # Validate stage-specific score ranges
    # Each stage should have a minimum expected score range
    min_expected_score = stage * 50  # Minimum reasonable score for the stage

    # Allow for edge cases (0 score is possible if player doesn't kill anything)
    if score > 0 and score < min_expected_score:
        # This is a warning, not a hard rejection - scores below minimum
        # are technically possible (few kills), just unusual
        pass

    return True, None
