/**
 * Enemy Manager Module
 * Handles enemy spawning, patterns, and behavior
 */

// Enemy type enumeration
const EnemyType = {
    BASIC: 'BASIC',
    SHOOTER: 'SHOOTER',
    CHARGER: 'CHARGER'
};

// Movement pattern enumeration
const MovementPattern = {
    STRAIGHT: 'straight',
    ZIGZAG: 'zigzag',
    TRACKING: 'tracking',
    WAVE: 'wave',
    SPIRAL: 'spiral'
};

class EnemyManager {
    constructor(game) {
        this.game = game;
        this.enemies = [];
        this.spawnTimer = 0;
        this.waveTimer = 0;
    }

    /**
     * Create an enemy based on type
     * @param {string} type - Enemy type
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {string} pattern - Movement pattern
     * @returns {Object} - Enemy object
     */
    createEnemy(type, x, y, pattern = MovementPattern.STRAIGHT) {
        const baseEnemy = {
            x: x,
            y: y,
            type: type,
            pattern: pattern,
            width: 30,
            height: 30,
            timeAlive: 0,
            initialX: x,
            initialY: y
        };

        switch (type) {
            case EnemyType.BASIC:
                return {
                    ...baseEnemy,
                    health: 1,
                    speed: 100,
                    scoreValue: 100,
                    color: '#f44',
                    shootTimer: 0,
                    shootInterval: Infinity
                };

            case EnemyType.SHOOTER:
                return {
                    ...baseEnemy,
                    health: 2,
                    speed: 80,
                    scoreValue: 200,
                    color: '#a4f',
                    shootTimer: 0,
                    shootInterval: 2.0,
                    width: 35,
                    height: 35
                };

            case EnemyType.CHARGER:
                return {
                    ...baseEnemy,
                    health: 3,
                    speed: 120,
                    scoreValue: 300,
                    color: '#fa4',
                    shootTimer: 0,
                    shootInterval: 1.5,
                    width: 32,
                    height: 32
                };

            default:
                return baseEnemy;
        }
    }

    /**
     * Spawn an enemy at random X position
     * @param {number} stage - Current stage number
     * @returns {Object|null} - Spawned enemy or null
     */
    spawnEnemy(stage) {
        const canvas = this.game.canvas;
        const x = Math.random() * (canvas.width - 60) + 30;
        const y = -40;

        // Determine enemy type based on stage
        const type = this.selectEnemyType(stage);
        const pattern = this.selectMovementPattern(stage);

        const enemy = this.createEnemy(type, x, y, pattern);
        this.enemies.push(enemy);

        return enemy;
 }

    /**
     * Select enemy type based on stage
     * @param {number} stage - Current stage
     * @returns {string} - Enemy type
     */
    selectEnemyType(stage) {
        const types = [EnemyType.BASIC];

        if (stage >= 2) {
            types.push(EnemyType.SHOOTER);
        }
        if (stage >= 3) {
            types.push(EnemyType.CHARGER);
        }

        // Weight towards basic enemies
        if (Math.random() < 0.5) {
            return EnemyType.BASIC;
        }

        return types[Math.floor(Math.random() * types.length)];
    }

    /**
     * Select movement pattern based on stage
     * @param {number} stage - Current stage
     * @returns {string} - Movement pattern
     */
    selectMovementPattern(stage) {
        const patterns = [MovementPattern.STRAIGHT];

        if (stage >= 2) {
            patterns.push(MovementPattern.ZIGZAG);
        }
        if (stage >= 4) {
            patterns.push(MovementPattern.WAVE);
        }

        return patterns[Math.floor(Math.random() * patterns.length)];
    }

    /**
     * Spawn a wave of enemies
     * @param {number} stage - Current stage
     * @param {string} pattern - Wave pattern
     */
    spawnWave(stage, pattern = 'line') {
        const canvas = this.game.canvas;
        const count = 3 + Math.floor(stage / 2);

        switch (pattern) {
            case 'line':
                for (let i = 0; i < count; i++) {
                    setTimeout(() => {
                        this.spawnEnemy(stage);
                    }, i * 200);
                }
                break;

            case 'v-formation':
                for (let i = 0; i < count; i++) {
                    setTimeout(() => {
                        const xOffset = (i - count / 2) * 60;
                        const x = canvas.width / 2 + xOffset;
                        const type = this.selectEnemyType(stage);
                        const enemy = this.createEnemy(type, x, -40, MovementPattern.STRAIGHT);
                        this.enemies.push(enemy);
                    }, i * 100);
                }
                break;

            case 'spread':
                for (let i = 0; i < count; i++) {
                    setTimeout(() => {
                        const x = (canvas.width / (count + 1)) * (i + 1);
                        const type = this.selectEnemyType(stage);
                        const enemy = this.createEnemy(type, x, -40, MovementPattern.STRAIGHT);
                        this.enemies.push(enemy);
                    }, i * 150);
                }
                break;

            case 'circle':
                const centerX = canvas.width / 2;
                const radius = 80;
                for (let i = 0; i < count; i++) {
                    setTimeout(() => {
                        const angle = (i / count) * Math.PI * 2;
                        const x = centerX + Math.cos(angle) * radius;
                        const y = -40 + Math.abs(Math.sin(angle)) * 50;
                        const type = this.selectEnemyType(stage);
                        const enemy = this.createEnemy(type, x, y, MovementPattern.WAVE);
                        this.enemies.push(enemy);
                    }, i * 100);
                }
                break;
        }
    }

    /**
     * Update all enemies
     * @param {number} dt - Delta time
     * @param {Object} player - Player object for tracking
     * @returns {Array} - Enemy bullets fired
     */
    update(dt, player) {
        const bullets = [];
        const toRemove = [];

        for (let i = 0; i < this.enemies.length; i++) {
            const enemy = this.enemies[i];
            enemy.timeAlive += dt;

            // Update position based on movement pattern
            this.updateEnemyMovement(enemy, dt, player);

            // Update shooting
            const enemyBullets = this.updateEnemyShooting(enemy, dt, player);
            bullets.push(...enemyBullets);

            // Mark for removal if off screen
            if (enemy.y > this.game.canvas.height + 50) {
                toRemove.push(i);
            }
        }

        // Remove off-screen enemies (reverse order to maintain indices)
        for (let i = toRemove.length - 1; i >= 0; i--) {
            this.enemies.splice(toRemove[i], 1);
        }

        return bullets;
    }

    /**
     * Update enemy position based on movement pattern
     * @param {Object} enemy - Enemy object
     * @param {number} dt - Delta time
     * @param {Object} player - Player object
     */
    updateEnemyMovement(enemy, dt, player) {
        switch (enemy.pattern) {
            case MovementPattern.STRAIGHT:
                enemy.y += enemy.speed * dt;
                break;

            case MovementPattern.ZIGZAG:
                enemy.y += enemy.speed * dt;
                enemy.x = enemy.initialX + Math.sin(enemy.timeAlive * 4) * 60;
                break;

            case MovementPattern.TRACKING:
                if (player) {
                    const dx = player.x - enemy.x;
                    const dy = player.y - enemy.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist > 0) {
                        enemy.x += (dx / dist) * enemy.speed * dt * 0.7;
                        enemy.y += (dy / dist) * enemy.speed * dt * 0.7;
                    }
                } else {
                    enemy.y += enemy.speed * dt;
                }
                break;

            case MovementPattern.WAVE:
                enemy.y += enemy.speed * dt;
                enemy.x = enemy.initialX + Math.sin(enemy.timeAlive * 3) * 80;
                break;

            case MovementPattern.SPIRAL:
                enemy.y += enemy.speed * dt * 0.7;
                const radius = 40 + enemy.timeAlive * 10;
                enemy.x = enemy.initialX + Math.cos(enemy.timeAlive * 2) * radius;
                break;
        }

        // Boundary checking
        enemy.x = Math.max(enemy.width / 2, Math.min(this.game.canvas.width - enemy.width / 2, enemy.x));
    }

    /**
     * Update enemy shooting
     * @param {Object} enemy - Enemy object
     * @param {number} dt - Delta time
     * @param {Object} player - Player object
     * @returns {Array} - Array of bullets fired
     */
    updateEnemyShooting(enemy, dt, player) {
        const bullets = [];

        // Only SHOOTER and CHARGER types shoot
        if (enemy.type === EnemyType.BASIC) {
            return bullets;
        }

        enemy.shootTimer -= dt;

        if (enemy.shootTimer <= 0) {
            enemy.shootTimer = enemy.shootInterval;

            if (player) {
                const bullet = this.createEnemyBullet(enemy, player);
                bullets.push(bullet);
            }
        }

        return bullets;
    }

    /**
     * Create an enemy bullet aimed at player
     * @param {Object} enemy - Enemy object
     * @param {Object} player - Player object
     * @returns {Object} - Bullet object
     */
    createEnemyBullet(enemy, player) {
        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        const bulletSpeed = enemy.type === EnemyType.CHARGER ? 250 : 200;

        return {
            x: enemy.x,
            y: enemy.y + enemy.height / 2,
            width: enemy.type === EnemyType.CHARGER ? 8 : 6,
            height: enemy.type === EnemyType.CHARGER ? 8 : 6,
            vx: (dx / dist) * bulletSpeed,
            vy: (dy / dist) * bulletSpeed,
            damage: 1,
            color: enemy.type === EnemyType.CHARGER ? '#ff4' : '#f44'
        };
    }

    /**
     * Remove enemy at index
     * @param {number} index - Enemy index
     * @returns {Object} - Removed enemy
     */
    removeEnemy(index) {
        if (index >= 0 && index < this.enemies.length) {
            return this.enemies.splice(index, 1)[0];
        }
        return null;
    }

    /**
     * Remove all enemies
     */
    clearAll() {
        this.enemies = [];
    }

    /**
     * Get all enemies
     * @returns {Array} - Array of enemies
     */
    getEnemies() {
        return this.enemies;
    }

    /**
     * Get enemy count
     * @returns {number} - Number of enemies
     */
    getCount() {
        return this.enemies.length;
    }

    /**
     * Get enemy at specific index
     * @param {number} index - Enemy index
     * @returns {Object|null} - Enemy object or null
     */
    getEnemy(index) {
        return this.enemies[index] || null;
    }

    /**
     * Find enemies within a radius
     * @param {number} x - X coordinate
     * @param {number} y - Y coordinate
     * @param {number} radius - Search radius
     * @returns {Array} - Array of enemies in range
     */
    getEnemiesInRange(x, y, radius) {
        return this.enemies.filter(enemy => {
            const dx = enemy.x - x;
            const dy = enemy.y - y;
            return Math.sqrt(dx * dx + dy * dy) <= radius;
        });
    }

    /**
     * Get spawn settings for current stage
     * @param {number} stage - Current stage
     * @returns {Object} - Spawn settings
     */
    getSpawnSettings(stage) {
        return {
            totalEnemies: 10 + stage * 5,
            spawnInterval: Math.max(0.5, 2 - stage * 0.2),
            wavePatterns: ['line', 'spread']
        };
    }

    /**
     * Check if spawn is ready
     * @param {number} dt - Delta time
     * @param {number} stage - Current stage
     * @returns {boolean} - Whether to spawn
     */
    shouldSpawn(dt, stage) {
        this.spawnTimer += dt;
        const settings = this.getSpawnSettings(stage);

        if (this.spawnTimer >= settings.spawnInterval) {
            this.spawnTimer = 0;
            return true;
        }

        return false;
    }

    /**
     * Reset spawn timer
     */
    resetSpawnTimer() {
        this.spawnTimer = 0;
    }

    /**
     * Draw all enemies (for debugging)
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    debugDraw(ctx) {
        ctx.save();
        for (const enemy of this.enemies) {
            ctx.strokeStyle = enemy.color;
            ctx.lineWidth = 2;
            ctx.strokeRect(
                enemy.x - enemy.width / 2,
                enemy.y - enemy.height / 2,
                enemy.width,
                enemy.height
            );

            // Draw type indicator
            ctx.fillStyle = enemy.color;
            ctx.font = '10px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(
                enemy.type[0],
                enemy.x,
                enemy.y + 4
            );
        }
        ctx.restore();
    }

    /**
     * Get enemy configuration for type
     * @param {string} type - Enemy type
     * @returns {Object} - Enemy configuration
     */
    getEnemyConfig(type) {
        const configs = {
            [EnemyType.BASIC]: {
                health: 1,
                speed: 100,
                scoreValue: 100,
                color: '#f44',
                canShoot: false
            },
            [EnemyType.SHOOTER]: {
                health: 2,
                speed: 80,
                scoreValue: 200,
                color: '#a4f',
                canShoot: true,
                shootInterval: 2.0
            },
            [EnemyType.CHARGER]: {
                health: 3,
                speed: 120,
                scoreValue: 300,
                color: '#fa4',
                canShoot: true,
                shootInterval: 1.5
            }
        };

        return configs[type] || configs[EnemyType.BASIC];
    }

    /**
     * Calculate total score value of all enemies
     * @returns {number} - Total potential score
     */
    getTotalScoreValue() {
        return this.enemies.reduce((sum, enemy) => sum + enemy.scoreValue, 0);
    }

    /**
     * Find closest enemy to position
     * @param {number} x - X coordinate
     * @param {number} y - Y coordinate
     * @returns {Object|null} - Closest enemy or null
     */
    findClosest(x, y) {
        let closest = null;
        let closestDist = Infinity;

        for (const enemy of this.enemies) {
            const dx = enemy.x - x;
            const dy = enemy.y - y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < closestDist) {
                closestDist = dist;
                closest = enemy;
            }
        }

        return closest;
    }

    /**
     * Damage enemy at index
     * @param {number} index - Enemy index
     * @param {number} damage - Damage amount
     * @returns {boolean} - Whether enemy was destroyed
     */
    damageEnemy(index, damage = 1) {
        if (index < 0 || index >= this.enemies.length) return false;

        const enemy = this.enemies[index];
        enemy.health -= damage;

        if (enemy.health <= 0) {
            this.removeEnemy(index);
            return true;
        }

        return false;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        EnemyManager,
        EnemyType,
        MovementPattern
    };
}
