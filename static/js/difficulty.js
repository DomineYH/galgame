/**
 * Difficulty System for Galgame
 * Handles game difficulty settings including lives, enemy speed, and spawn rates
 */

// Difficulty levels
export const DifficultyLevel = {
    EASY: 'easy',
    NORMAL: 'normal',
    HARD: 'hard'
};

// Difficulty configuration
export const DIFFICULTY_CONFIG = {
    [DifficultyLevel.EASY]: {
        name: 'Easy',
        lives: 3,
        enemySpeedMultiplier: 0.7,
        enemySpawnRateMultiplier: 1.3,
        enemyDamageMultiplier: 0.7,
        powerUpSpawnRateMultiplier: 1.5,
        bossHpMultiplier: 0.7,
        playerSpeedBonus: 1.2,
        scoreMultiplier: 0.8,
        description: '3 lives, slower enemies, more power-ups'
    },
    [DifficultyLevel.NORMAL]: {
        name: 'Normal',
        lives: 2,
        enemySpeedMultiplier: 1.0,
        enemySpawnRateMultiplier: 1.0,
        enemyDamageMultiplier: 1.0,
        powerUpSpawnRateMultiplier: 1.0,
        bossHpMultiplier: 1.0,
        playerSpeedBonus: 1.0,
        scoreMultiplier: 1.0,
        description: '2 lives, normal speed, standard spawn rate'
    },
    [DifficultyLevel.HARD]: {
        name: 'Hard',
        lives: 1,
        enemySpeedMultiplier: 1.4,
        enemySpawnRateMultiplier: 0.7,
        enemyDamageMultiplier: 1.3,
        powerUpSpawnRateMultiplier: 0.7,
        bossHpMultiplier: 1.5,
        playerSpeedBonus: 0.9,
        scoreMultiplier: 1.5,
        description: '1 life, fast enemies, more enemies spawn'
    }
};

/**
 * DifficultyManager class for managing difficulty settings
 */
export class DifficultyManager {
    constructor(game) {
        this.game = game;
        this.currentDifficulty = DifficultyLevel.NORMAL;
        this.config = DIFFICULTY_CONFIG[this.currentDifficulty];
    }

    /**
     * Set the difficulty level
     * @param {string} difficulty - Difficulty level (easy, normal, hard)
     */
    setDifficulty(difficulty) {
        if (!Object.values(DifficultyLevel).includes(difficulty)) {
            console.warn(`Invalid difficulty level: ${difficulty}`);
            return;
        }

        this.currentDifficulty = difficulty;
        this.config = DIFFICULTY_CONFIG[difficulty];

        // Emit difficulty change event
        this.game.emit('difficultyChanged', {
            difficulty: this.currentDifficulty,
            config: this.config
        });
    }

    /**
     * Get current difficulty level
     * @returns {string}
     */
    getDifficulty() {
        return this.currentDifficulty;
    }

    /**
     * Get current difficulty config
     * @returns {Object}
     */
    getConfig() {
        return this.config;
    }

    /**
     * Get starting lives for current difficulty
     * @returns {number}
     */
    getStartingLives() {
        return this.config.lives;
    }

    /**
     * Get enemy speed multiplier for current difficulty
     * @returns {number}
     */
    getEnemySpeedMultiplier() {
        return this.config.enemySpeedMultiplier;
    }

    /**
     * Get enemy spawn rate multiplier for current difficulty
     * @returns {number}
     */
    getEnemySpawnRateMultiplier() {
        return this.config.enemySpawnRateMultiplier;
    }

    /**
     * Get enemy damage multiplier for current difficulty
     * @returns {number}
     */
    getEnemyDamageMultiplier() {
        return this.config.enemyDamageMultiplier;
    }

    /**
     * Get power-up spawn rate multiplier for current difficulty
     * @returns {number}
     */
    getPowerUpSpawnRateMultiplier() {
        return this.config.powerUpSpawnRateMultiplier;
    }

    /**
     * Get boss HP multiplier for current difficulty
     * @returns {number}
     */
    getBossHpMultiplier() {
        return this.config.bossHpMultiplier;
    }

    /**
     * Get player speed bonus for current difficulty
     * @returns {number}
     */
    getPlayerSpeedBonus() {
        return this.config.playerSpeedBonus;
    }

    /**
     * Get score multiplier for current difficulty
     * @returns {number}
     */
    getScoreMultiplier() {
        return this.config.scoreMultiplier;
    }

    /**
     * Calculate enemy HP based on difficulty
     * @param {number} baseHp - Base HP value
     * @returns {number}
     */
    calculateEnemyHp(baseHp) {
        const stage = this.game.stageManager?.currentStageNumber || 1;
        const stageMultiplier = 1 + (stage - 1) * 0.2;

        // Hard mode adds more HP to enemies
        const difficultyHpBonus = this.currentDifficulty === DifficultyLevel.HARD ? 0.3 : 0;

        return Math.ceil(baseHp * stageMultiplier * (1 + difficultyHpBonus));
    }

    /**
     * Calculate enemy speed based on difficulty
     * @param {number} baseSpeed - Base speed value
     * @returns {number}
     */
    calculateEnemySpeed(baseSpeed) {
        return baseSpeed * this.config.enemySpeedMultiplier;
    }

    /**
     * Calculate spawn rate (lower is faster spawning)
     * @param {number} baseRate - Base spawn rate in ms
     * @returns {number}
     */
    calculateSpawnRate(baseRate) {
        return baseRate * this.config.enemySpawnRateMultiplier;
    }

    /**
     * Calculate boss HP based on difficulty and stage
     * @param {number} baseHp - Base boss HP
     * @param {number} stage - Current stage number
     * @returns {number}
     */
    calculateBossHp(baseHp, stage = 1) {
        const stageMultiplier = stage === 5 ? 1.5 : 1 + (stage - 1) * 0.15;
        return Math.ceil(baseHp * this.config.bossHpMultiplier * stageMultiplier);
    }

    /**
     * Calculate score with difficulty multiplier
     * @param {number} baseScore - Base score value
     * @returns {number}
     */
    calculateScore(baseScore) {
        return Math.floor(baseScore * this.config.scoreMultiplier);
    }

    /**
     * Calculate player damage based on difficulty
     * @param {number} baseDamage - Base damage value
     * @returns {number}
     */
    calculatePlayerDamage(baseDamage) {
        // Easy mode does slightly more damage
        if (this.currentDifficulty === DifficultyLevel.EASY) {
            return baseDamage * 1.1;
        }
        return baseDamage;
    }

    /**
     * Check if player gets extra life on stage complete
     * @param {number} stage - Stage number
     * @returns {boolean}
     */
    grantsExtraLifeOnStageComplete(stage) {
        // Easy mode grants extra life every 2 stages
        if (this.currentDifficulty === DifficultyLevel.EASY) {
            return stage % 2 === 0;
        }
        // Normal mode grants extra life on stage 3
        if (this.currentDifficulty === DifficultyLevel.NORMAL) {
            return stage === 3;
        }
        // Hard mode doesn't grant extra lives
        return false;
    }

    /**
     * Get the number of continues allowed
     * @returns {number}
     */
    getAllowedContinues() {
        switch (this.currentDifficulty) {
            case DifficultyLevel.EASY:
                return -1; // Unlimited continues
            case DifficultyLevel.NORMAL:
                return 3;
            case DifficultyLevel.HARD:
                return 1;
            default:
                return 3;
        }
    }

    /**
     * Get bullet pattern complexity based on difficulty
     * @returns {Object}
     */
    getBulletPatternConfig() {
        return {
            maxBulletsOnScreen: {
                [DifficultyLevel.EASY]: 50,
                [DifficultyLevel.NORMAL]: 100,
                [DifficultyLevel.HARD]: 200
            }[this.currentDifficulty],
            bulletSpeedMultiplier: {
                [DifficultyLevel.EASY]: 0.8,
                [DifficultyLevel.NORMAL]: 1.0,
                [DifficultyLevel.HARD]: 1.3
            }[this.currentDifficulty],
            patternComplexity: {
                [DifficultyLevel.EASY]: 'simple',
                [DifficultyLevel.NORMAL]: 'medium',
                [DifficultyLevel.HARD]: 'complex'
            }[this.currentDifficulty]
        };
    }

    /**
     * Get power-up drop chance
     * @returns {number} - Chance between 0 and 1
     */
    getPowerUpDropChance() {
        const baseChance = 0.15;
        return baseChance * this.config.powerUpSpawnRateMultiplier;
    }

    /**
     * Reset to default difficulty
     */
    reset() {
        this.setDifficulty(DifficultyLevel.NORMAL);
    }

    /**
     * Get difficulty description
     * @returns {string}
     */
    getDescription() {
        return this.config.description;
    }

    /**
     * Create difficulty selection data for UI
     * @returns {Array}
     */
    getDifficultyOptions() {
        return Object.values(DifficultyLevel).map(difficulty => ({
            value: difficulty,
            name: DIFFICULTY_CONFIG[difficulty].name,
            description: DIFFICULTY_CONFIG[difficulty].description,
            selected: difficulty === this.currentDifficulty
        }));
    }

    /**
     * Serialize difficulty state for save/load
     * @returns {Object}
     */
    serialize() {
        return {
            difficulty: this.currentDifficulty
        };
    }

    /**
     * Deserialize difficulty state from save
     * @param {Object} data - Saved data
     */
    deserialize(data) {
        if (data.difficulty) {
            this.setDifficulty(data.difficulty);
        }
    }
}

/**
 * Helper function to apply difficulty settings to enemy
 * @param {Object} enemy - Enemy object
 * @param {DifficultyManager} difficultyManager - Difficulty manager instance
 */
export function applyDifficultyToEnemy(enemy, difficultyManager) {
    enemy.hp = difficultyManager.calculateEnemyHp(enemy.hp || 1);
    enemy.maxHp = enemy.hp;
    enemy.speed = difficultyManager.calculateEnemySpeed(enemy.speed || 2);
    enemy.points = difficultyManager.calculateScore(enemy.points || 100);
}

/**
 * Helper function to apply difficulty settings to boss
 * @param {Object} boss - Boss object
 * @param {DifficultyManager} difficultyManager - Difficulty manager instance
 * @param {number} stage - Current stage number
 */
export function applyDifficultyToBoss(boss, difficultyManager, stage = 1) {
    const baseHp = boss.maxHp || 500;
    boss.maxHp = difficultyManager.calculateBossHp(baseHp, stage);
    boss.hp = boss.maxHp;
    boss.attackInterval = Math.max(
        500,
        boss.attackInterval / difficultyManager.getConfig().enemySpeedMultiplier
    );
}

/**
 * Helper function to get adjusted player speed
 * @param {number} baseSpeed - Base player speed
 * @param {DifficultyManager} difficultyManager - Difficulty manager instance
 * @returns {number}
 */
export function getPlayerSpeed(baseSpeed, difficultyManager) {
    return baseSpeed * difficultyManager.getPlayerSpeedBonus();
}

// Export constants for easy access
export { DifficultyLevel as default, DIFFICULTY_CONFIG };
