/**
 * Stage Management System for Galgame
 * Handles 5 stages with different backgrounds, enemy patterns, and boss encounters
 */

// Stage configuration
export const STAGE_CONFIG = {
    1: {
        name: 'Space Frontier',
        backgroundColor: '#0a0a2e',
        starColor: '#FFFFFF',
        enemySpawnRate: 2000,
        enemyTypes: ['basic', 'fast'],
        midBossHp: 300,
        backgroundEffect: 'stars'
    },
    2: {
        name: 'Nebula Zone',
        backgroundColor: '#1a0a2e',
        starColor: '#FFB6C1',
        enemySpawnRate: 1800,
        enemyTypes: ['basic', 'fast', 'tank'],
        midBossHp: 400,
        backgroundEffect: 'nebula'
    },
    3: {
        name: 'Asteroid Field',
        backgroundColor: '#2e1a0a',
        starColor: '#FFD700',
        enemySpawnRate: 1500,
        enemyTypes: ['fast', 'tank', 'shooter'],
        midBossHp: 500,
        backgroundEffect: 'asteroids'
    },
    4: {
        name: 'Dark Sector',
        backgroundColor: '#0a1a2e',
        starColor: '#87CEEB',
        enemySpawnRate: 1300,
        enemyTypes: ['basic', 'fast', 'tank', 'shooter', 'suicide'],
        midBossHp: 600,
        backgroundEffect: 'darkness'
    },
    5: {
        name: 'Throne Room',
        backgroundColor: '#2e0a0a',
        starColor: '#FF4500',
        enemySpawnRate: 1000,
        enemyTypes: ['all'],
        finalBossHp: 1500,
        backgroundEffect: 'fire'
    }
};

// Enemy type configurations
const ENEMY_TYPES = {
    basic: { hp: 1, speed: 2, points: 100, color: '#FF6B6B', width: 30, height: 30 },
    fast: { hp: 1, speed: 4, points: 150, color: '#4ECDC4', width: 25, height: 25 },
    tank: { hp: 3, speed: 1, points: 300, color: '#95E1D3', width: 45, height: 45 },
    shooter: { hp: 2, speed: 1.5, points: 250, color: '#FFE66D', width: 35, height: 35 },
    suicide: { hp: 1, speed: 5, points: 200, color: '#FF8B94', width: 28, height: 28 }
};

/**
 * Stage class managing a single stage
 */
export class Stage {
    constructor(game, stageNumber) {
        this.game = game;
        this.number = stageNumber;
        this.config = STAGE_CONFIG[stageNumber];

        // Stage state
        this.active = false;
        this.paused = false;
        this.completed = false;
        this.time = 0;

        // Enemies
        this.enemies = [];
        this.spawnTimer = 0;
        this.enemiesKilled = 0;
        this.enemiesToSpawn = this.calculateEnemiesToSpawn();
        this.enemiesSpawned = 0;

        // Boss
        this.boss = null;
        this.bossActive = false;

        // Background
        this.stars = [];
        this.particles = [];
        this.initBackground();

        // Transition
        this.transitioning = false;
        this.transitionProgress = 0;
    }

    /**
     * Calculate total enemies for this stage
     * @returns {number}
     */
    calculateEnemiesToSpawn() {
        const baseEnemies = 15 + (this.number * 5);
        const difficulty = this.game.difficulty || 'normal';
        const multiplier = { easy: 0.7, normal: 1, hard: 1.5 };
        return Math.floor(baseEnemies * multiplier[difficulty]);
    }

    /**
     * Initialize background elements
     */
    initBackground() {
        this.stars = [];

        // Create stars
        for (let i = 0; i < 100; i++) {
            this.stars.push({
                x: Math.random() * this.game.width,
                y: Math.random() * this.game.height,
                size: Math.random() * 2 + 1,
                speed: Math.random() * 2 + 0.5,
                brightness: Math.random()
            });
        }

        // Create effect particles
        this.createEffectParticles();
    }

    /**
     * Create background effect particles
     */
    createEffectParticles() {
        this.particles = [];

        switch (this.config.backgroundEffect) {
            case 'nebula':
                for (let i = 0; i < 20; i++) {
                    this.particles.push({
                        x: Math.random() * this.game.width,
                        y: Math.random() * this.game.height,
                        size: Math.random() * 100 + 50,
                        color: `hsla(${280 + Math.random() * 40}, 70%, 50%, 0.1)`,
                        vx: (Math.random() - 0.5) * 0.2,
                        vy: Math.random() * 0.5
                    });
                }
                break;

            case 'asteroids':
                for (let i = 0; i < 10; i++) {
                    this.particles.push({
                        x: Math.random() * this.game.width,
                        y: Math.random() * this.game.height,
                        size: Math.random() * 40 + 20,
                        color: '#8B4513',
                        vx: (Math.random() - 0.5) * 0.5,
                        vy: Math.random() * 1 + 0.5,
                        rotation: Math.random() * Math.PI * 2,
                        rotationSpeed: (Math.random() - 0.5) * 0.02
                    });
                }
                break;

            case 'fire':
                for (let i = 0; i < 30; i++) {
                    this.particles.push({
                        x: Math.random() * this.game.width,
                        y: this.game.height + Math.random() * 100,
                        size: Math.random() * 30 + 10,
                        color: `hsla(${Math.random() * 60}, 100%, 50%, 0.3)`,
                        vx: (Math.random() - 0.5) * 2,
                        vy: -Math.random() * 2 - 1,
                        life: Math.random() * 200 + 100
                    });
                }
                break;
        }
    }

    /**
     * Start the stage
     */
    start() {
        this.active = true;
        this.paused = false;
        this.completed = false;
        this.time = 0;

        // Emit stage start event
        this.game.emit('stageStart', { stage: this });

        // Show stage announcement
        this.showStageAnnouncement();
    }

    /**
     * Show stage announcement
     */
    showStageAnnouncement() {
        this.transitioning = true;
        this.transitionProgress = 0;

        setTimeout(() => {
            this.transitioning = false;
        }, 2000);
    }

    /**
     * Update stage logic
     * @param {number} deltaTime - Time since last update in ms
     */
    update(deltaTime) {
        if (!this.active || this.paused || this.completed) return;

        this.time += deltaTime;

        // Update background
        this.updateBackground(deltaTime);

        // Update transition
        if (this.transitioning) {
            this.transitionProgress += deltaTime / 2000;
            return;
        }

        // Update boss if active
        if (this.bossActive && this.boss) {
            this.boss.update(deltaTime);

            if (!this.boss.active && this.boss.dying) {
                this.completeStage();
            }
            return;
        }

        // Spawn enemies
        this.spawnTimer += deltaTime;
        if (this.spawnTimer >= this.getCurrentSpawnRate() &&
            this.enemiesSpawned < this.enemiesToSpawn) {
            this.spawnTimer = 0;
            this.spawnEnemy();
        }

        // Check if boss should appear
        if (this.enemiesSpawned >= this.enemiesToSpawn && this.enemies.length === 0) {
            this.spawnBoss();
        }

        // Update enemies
        this.enemies.forEach(enemy => enemy.update(deltaTime));

        // Remove dead enemies
        this.enemies = this.enemies.filter(e => !e.dead);

        // Check for stage completion
        if (this.bossActive && !this.boss.active) {
            this.completeStage();
        }
    }

    /**
     * Update background effects
     * @param {number} deltaTime - Time since last update in ms
     */
    updateBackground(deltaTime) {
        // Update stars
        this.stars.forEach(star => {
            star.y += star.speed;
            if (star.y > this.game.height) {
                star.y = 0;
                star.x = Math.random() * this.game.width;
            }
        });

        // Update particles
        this.particles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;

            if (p.rotation !== undefined) {
                p.rotation += p.rotationSpeed;
            }

            // Wrap around
            if (p.y > this.game.height + 100) {
                p.y = -100;
                p.x = Math.random() * this.game.width;
            }
            if (p.y < -100) {
                p.y = this.game.height + 100;
                p.x = Math.random() * this.game.width;
            }
        });
    }

    /**
     * Get current enemy spawn rate
     * @returns {number}
     */
    getCurrentSpawnRate() {
        const difficulty = this.game.difficulty || 'normal';
        const modifiers = { easy: 1.3, normal: 1, hard: 0.7 };
        return this.config.enemySpawnRate * modifiers[difficulty];
    }

    /**
     * Spawn a new enemy
     */
    spawnEnemy() {
        if (this.enemiesSpawned >= this.enemiesToSpawn) return;

        const types = this.config.enemyTypes;
        const typeKey = types[Math.floor(Math.random() * types.length)];
        const type = typeKey === 'all' ?
            Object.keys(ENEMY_TYPES)[Math.floor(Math.random() * Object.keys(ENEMY_TYPES).length)] :
            typeKey;

        const config = ENEMY_TYPES[type];
        const enemy = {
            x: Math.random() * (this.game.width - config.width),
            y: -config.height,
            width: config.width,
            height: config.height,
            speed: config.speed * this.getDifficultySpeedMultiplier(),
            hp: config.hp,
            maxHp: config.hp,
            points: config.points,
            color: config.color,
            type: type,
            dead: false,

            update: function(deltaTime) {
                this.y += this.speed;
                if (this.type === 'fast') {
                    this.x += Math.sin(this.y * 0.02) * 2;
                }
                if (this.y > game.height) this.dead = true;
            },

            shoot: function() {
                if (this.type === 'shooter') {
                    game.bullets.push({
                        x: this.x + this.width / 2,
                        y: this.y + this.height,
                        vx: 0,
                        vy: 4,
                        width: 6,
                        height: 10,
                        isEnemy: true,
                        color: '#FFFF00'
                    });
                }
            }
        };

        this.enemies.push(enemy);
        this.enemiesSpawned++;
    }

    /**
     * Get difficulty speed multiplier
     * @returns {number}
     */
    getDifficultySpeedMultiplier() {
        const difficulty = this.game.difficulty || 'normal';
        const multipliers = { easy: 0.7, normal: 1, hard: 1.4 };
        return multipliers[difficulty];
    }

    /**
     * Spawn boss
     */
    spawnBoss() {
        this.bossActive = true;

        if (this.number === 5) {
            // Final boss
            const { BossFactory } = require('./boss.js');
            this.boss = BossFactory.createFinalBoss(this.game);
        } else {
            // Mid boss
            const { BossFactory } = require('./boss.js');
            this.boss = BossFactory.createMidBoss(this.game, this.number);
        }

        this.game.emit('bossSpawn', { boss: this.boss });
    }

    /**
     * Handle enemy killed
     * @param {Object} enemy - Killed enemy
     */
    onEnemyKilled(enemy) {
        this.enemiesKilled++;
        enemy.dead = true;

        // Add score
        this.game.addScore(enemy.points);

        // Spawn power-up
        this.game.powerUpManager.spawnAt(
            enemy.x + enemy.width / 2,
            enemy.y + enemy.height / 2,
            0.15
        );

        // Emit event
        this.game.emit('enemyKilled', { enemy });
    }

    /**
     * Complete the stage
     */
    completeStage() {
        this.completed = true;
        this.active = false;

        // Award bonus points
        const timeBonus = Math.max(0, 10000 - this.time);
        this.game.addScore(Math.floor(timeBonus));

        // Emit completion event
        this.game.emit('stageComplete', { stage: this, bonus: timeBonus });
    }

    /**
     * Render the stage
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    render(ctx) {
        // Render background
        this.renderBackground(ctx);

        // Render enemies
        this.enemies.forEach(e => {
            ctx.fillStyle = e.color;
            ctx.fillRect(e.x, e.y, e.width, e.height);

            // Enemy details
            ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
            ctx.beginPath();
            ctx.arc(e.x + e.width * 0.3, e.y + e.height * 0.4, e.width * 0.15, 0, Math.PI * 2);
            ctx.arc(e.x + e.width * 0.7, e.y + e.height * 0.4, e.width * 0.15, 0, Math.PI * 2);
            ctx.fill();
        });

        // Render boss
        if (this.boss) {
            this.boss.render(ctx);
        }

        // Render transition
        if (this.transitioning) {
            this.renderTransition(ctx);
        }
    }

    /**
     * Render background
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    renderBackground(ctx) {
        // Clear with background color
        ctx.fillStyle = this.config.backgroundColor;
        ctx.fillRect(0, 0, this.game.width, this.game.height);

        // Render stars
        ctx.fillStyle = this.config.starColor;
        this.stars.forEach(star => {
            ctx.globalAlpha = 0.5 + star.brightness * 0.5;
            ctx.beginPath();
            ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.globalAlpha = 1;

        // Render effect particles
        this.particles.forEach(p => {
            ctx.save();
            ctx.translate(p.x, p.y);
            if (p.rotation !== undefined) {
                ctx.rotate(p.rotation);
            }

            if (p.color.startsWith('hsla')) {
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(0, 0, p.size, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.fillStyle = p.color;
                ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
            }

            ctx.restore();
        });
    }

    /**
     * Render stage transition
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    renderTransition(ctx) {
        const alpha = Math.sin(this.transitionProgress * Math.PI);

        ctx.save();
        ctx.fillStyle = `rgba(0, 0, 0, ${alpha * 0.5})`;
        ctx.fillRect(0, 0, this.game.width, this.game.height);

        // Stage number
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 48px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const scale = 1 + Math.sin(this.transitionProgress * Math.PI * 2) * 0.1;
        ctx.translate(this.game.width / 2, this.game.height / 2);
        ctx.scale(scale, scale);

        ctx.fillText(`STAGE ${this.number}`, 0, -20);

        // Stage name
        ctx.font = '24px Arial';
        ctx.fillText(this.config.name, 0, 30);

        ctx.restore();
    }

    /**
     * Pause the stage
     */
    pause() {
        this.paused = true;
    }

    /**
     * Resume the stage
     */
    resume() {
        this.paused = false;
    }

    /**
     * Reset the stage
     */
    reset() {
        this.enemies = [];
        this.spawnTimer = 0;
        this.enemiesKilled = 0;
        this.enemiesSpawned = 0;
        this.boss = null;
        this.bossActive = false;
        this.completed = false;
        this.time = 0;
        this.transitioning = false;
    }
}

/**
 * StageManager class for managing all stages
 */
export class StageManager {
    constructor(game) {
        this.game = game;
        this.stages = [];
        this.currentStage = null;
        this.currentStageNumber = 1;
        this.totalStages = 5;

        // Initialize stages
        for (let i = 1; i <= this.totalStages; i++) {
            this.stages.push(new Stage(game, i));
        }
    }

    /**
     * Start the first stage
     */
    start() {
        this.currentStageNumber = 1;
        this.loadStage(this.currentStageNumber);
    }

    /**
     * Load a specific stage
     * @param {number} stageNumber - Stage number to load
     */
    loadStage(stageNumber) {
        if (stageNumber > this.totalStages) {
            this.gameComplete();
            return;
        }

        this.currentStageNumber = stageNumber;
        this.currentStage = this.stages[stageNumber - 1];
        this.currentStage.reset();
        this.currentStage.start();
    }

    /**
     * Move to next stage
     */
    nextStage() {
        this.loadStage(this.currentStageNumber + 1);
    }

    /**
     * Handle stage completion
     */
    onStageComplete() {
        // Award bonus points
        const stageBonus = 1000 * this.currentStageNumber;
        this.game.addScore(stageBonus);

        // Move to next stage after delay
        setTimeout(() => {
            this.nextStage();
        }, 2000);
    }

    /**
     * Handle game completion
     */
    gameComplete() {
        this.game.emit('gameComplete', { score: this.game.score });

        // Show completion screen
        // This would typically trigger a UI state change
    }

    /**
     * Update current stage
     * @param {number} deltaTime - Time since last update in ms
     */
    update(deltaTime) {
        if (!this.currentStage) return;

        this.currentStage.update(deltaTime);

        // Check if stage is complete
        if (this.currentStage.completed) {
            this.onStageComplete();
        }
    }

    /**
     * Render current stage
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    render(ctx) {
        if (this.currentStage) {
            this.currentStage.render(ctx);
        }
    }

    /**
     * Get current stage info
     * @returns {Object}
     */
    getCurrentStageInfo() {
        if (!this.currentStage) return null;

        return {
            number: this.currentStageNumber,
            name: this.currentStage.config.name,
            enemiesKilled: this.currentStage.enemiesKilled,
            enemiesRemaining: this.currentStage.enemiesToSpawn - this.currentStage.enemiesKilled,
            bossActive: this.currentStage.bossActive
        };
    }

    /**
     * Pause current stage
     */
    pause() {
        if (this.currentStage) {
            this.currentStage.pause();
        }
    }

    /**
     * Resume current stage
     */
    resume() {
        if (this.currentStage) {
            this.currentStage.resume();
        }
    }
}
