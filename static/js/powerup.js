/**
 * Power-up System for Galgame
 * Handles power-up types, spawning, collection, and effects
 */

// Power-up types enumeration
export const PowerUpType = {
    DOUBLE: 'DOUBLE',        // Double shot
    LASER: 'LASER',          // Laser beam
    SPREAD: 'SPREAD',        // Spread shot
    SPEED: 'SPEED',          // Movement speed boost
    SHIELD: 'SHIELD',        - Temporary shield
    EXTRA_LIFE: 'EXTRA_LIFE' // Extra life
};

// Power-up configuration
const POWERUP_CONFIG = {
    [PowerUpType.DOUBLE]: {
        color: '#FF6B6B',
        icon: '⚡',
        duration: null, // Permanent until death
        points: 100,
        spawnChance: 0.25
    },
    [PowerUpType.LASER]: {
        color: '#4ECDC4',
        icon: '🔫',
        duration: null,
        points: 150,
        spawnChance: 0.20
    },
    [PowerUpType.SPREAD]: {
        color: '#FFE66D',
        icon: '✴',
        duration: null,
        points: 200,
        spawnChance: 0.20
    },
    [PowerUpType.SPEED]: {
        color: '#95E1D3',
        icon: '💨',
        duration: 10000, // 10 seconds
        points: 50,
        spawnChance: 0.15
    },
    [PowerUpType.SHIELD]: {
        color: '#A8E6CF',
        icon: '🛡',
        duration: 8000, // 8 seconds
        points: 75,
        spawnChance: 0.12
    },
    [PowerUpType.EXTRA_LIFE]: {
        color: '#FF8B94',
        icon: '❤',
        duration: null,
        points: 500,
        spawnChance: 0.08
    }
};

/**
 * PowerUp class representing a collectible power-up
 */
export class PowerUp {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.width = 24;
        this.height = 24;
        this.speed = 1.5;
        this.angle = 0;
        this.wobbleOffset = Math.random() * Math.PI * 2;
        this.collected = false;
        this.config = POWERUP_CONFIG[type];

        // Animation properties
        this.pulsePhase = Math.random() * Math.PI * 2;
        this.rotationSpeed = 0.05;
    }

    /**
     * Update power-up position and animation
     * @param {number} deltaTime - Time since last update in ms
     */
    update(deltaTime) {
        // Move downward with slight wobble
        this.y += this.speed;
        this.x += Math.sin(this.y * 0.02 + this.wobbleOffset) * 0.5;

        // Update animation
        this.pulsePhase += 0.1;
        this.angle += this.rotationSpeed;
    }

    /**
     * Check if power-up is off screen
     * @param {number} screenHeight - Height of the game screen
     * @returns {boolean}
     */
    isOffScreen(screenHeight) {
        return this.y > screenHeight + this.height;
    }

    /**
     * Check collision with player
     * @param {Object} player - Player object with x, y, width, height
     * @returns {boolean}
     */
    collidesWith(player) {
        return this.x < player.x + player.width &&
               this.x + this.width > player.x &&
               this.y < player.y + player.height &&
               this.y + this.height > player.y;
    }

    /**
     * Get current scale for pulse animation
     * @returns {number}
     */
    getPulseScale() {
        return 1 + Math.sin(this.pulsePhase) * 0.15;
    }

    /**
     * Render the power-up
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    render(ctx) {
        const scale = this.getPulseScale();
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height / 2;

        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(this.angle);
        ctx.scale(scale, scale);

        // Glow effect
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, this.width / 2);
        gradient.addColorStop(0, this.config.color);
        gradient.addColorStop(0.5, this.config.color + '80');
        gradient.addColorStop(1, 'transparent');

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(0, 0, this.width / 2, 0, Math.PI * 2);
        ctx.fill();

        // Inner circle
        ctx.fillStyle = this.config.color;
        ctx.beginPath();
        ctx.arc(0, 0, this.width / 3, 0, Math.PI * 2);
        ctx.fill();

        // Icon
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.config.icon, 0, 0);

        ctx.restore();
    }
}

/**
 * Collection effect class for visual feedback
 */
export class PowerUpCollectionEffect {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.config = POWERUP_CONFIG[type];
        this.particles = [];
        this.lifetime = 500;
        this.age = 0;

        // Create particles
        for (let i = 0; i < 12; i++) {
            const angle = (Math.PI * 2 / 12) * i;
            this.particles.push({
                x: 0,
                y: 0,
                vx: Math.cos(angle) * 3,
                vy: Math.sin(angle) * 3,
                size: 4 + Math.random() * 4,
                alpha: 1
            });
        }
    }

    /**
     * Update effect animation
     * @param {number} deltaTime - Time since last update in ms
     * @returns {boolean} - False when effect is complete
     */
    update(deltaTime) {
        this.age += deltaTime;

        this.particles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.95;
            p.vy *= 0.95;
            p.alpha = 1 - (this.age / this.lifetime);
        });

        return this.age < this.lifetime;
    }

    /**
     * Render the collection effect
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    render(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);

        this.particles.forEach(p => {
            ctx.fillStyle = this.config.color + Math.floor(p.alpha * 255).toString(16).padStart(2, '0');
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * p.alpha, 0, Math.PI * 2);
            ctx.fill();
        });

        // Text popup
        if (this.age < 200) {
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 14px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const alpha = 1 - (this.age / 200);
            ctx.globalAlpha = alpha;
            ctx.fillText(this.config.icon, 0, -30);
        }

        ctx.restore();
    }
}

/**
 * PowerUpManager class for managing all power-ups in the game
 */
export class PowerUpManager {
    constructor(game) {
        this.game = game;
        this.powerUps = [];
        this.effects = [];
        this.spawnTimer = 0;
        this.baseSpawnInterval = 15000; // Base spawn interval in ms
    }

    /**
     * Update all power-ups and effects
     * @param {number} deltaTime - Time since last update in ms
     */
    update(deltaTime) {
        // Update power-ups
        this.powerUps = this.powerUps.filter(p => {
            p.update(deltaTime);
            return !p.isOffScreen(this.game.height) && !p.collected;
        });

        // Update effects
        this.effects = this.effects.filter(e => e.update(deltaTime));

        // Spawn new power-ups
        this.spawnTimer += deltaTime;
        if (this.spawnTimer >= this.getCurrentSpawnInterval()) {
            this.spawnTimer = 0;
            this.trySpawn();
        }
    }

    /**
     * Get current spawn interval based on difficulty
     * @returns {number}
     */
    getCurrentSpawnInterval() {
        const difficulty = this.game.difficulty || 'normal';
        const modifiers = { easy: 0.7, normal: 1, hard: 1.5 };
        return this.baseSpawnInterval * modifiers[difficulty];
    }

    /**
     * Try to spawn a new power-up
     */
    trySpawn() {
        if (Math.random() > 0.4) return; // 60% chance to spawn

        const type = this.getRandomType();
        const x = Math.random() * (this.game.width - 40) + 20;
        const y = -30;

        this.powerUps.push(new PowerUp(x, y, type));
    }

    /**
     * Get a random power-up type based on spawn chances
     * @returns {string}
     */
    getRandomType() {
        const rand = Math.random();
        let cumulative = 0;

        const types = Object.values(PowerUpType);
        for (const type of types) {
            cumulative += POWERUP_CONFIG[type].spawnChance;
            if (rand <= cumulative) return type;
        }

        return PowerUpType.DOUBLE;
    }

    /**
     * Spawn a power-up at specific location (e.g., from enemy death)
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {number} chance - Spawn chance (0-1)
     */
    spawnAt(x, y, chance = 0.15) {
        if (Math.random() > chance) return;

        const type = this.getRandomType();
        this.powerUps.push(new PowerUp(x, y, type));
    }

    /**
     * Check and handle player collisions
     * @param {Object} player - Player object
     */
    checkPlayerCollision(player) {
        this.powerUps.forEach(p => {
            if (!p.collected && p.collidesWith(player)) {
                p.collected = true;
                this.collect(player, p);
            }
        });
    }

    /**
     * Handle power-up collection
     * @param {Object} player - Player object
     * @param {PowerUp} powerUp - Collected power-up
     */
    collect(player, powerUp) {
        const type = powerUp.type;
        const config = POWERUP_CONFIG[type];

        // Add score
        this.game.addScore(config.points);

        // Create visual effect
        this.effects.push(new PowerUpCollectionEffect(
            player.x + player.width / 2,
            player.y + player.height / 2,
            type
        ));

        // Apply power-up effect
        switch (type) {
            case PowerUpType.DOUBLE:
                player.weaponType = 'double';
                player.weaponPower = Math.min(player.weaponPower + 1, 3);
                break;

            case PowerUpType.LASER:
                player.weaponType = 'laser';
                player.weaponPower = Math.min(player.weaponPower + 1, 3);
                break;

            case PowerUpType.SPREAD:
                player.weaponType = 'spread';
                player.weaponPower = Math.min(player.weaponPower + 1, 5);
                break;

            case PowerUpType.SPEED:
                player.speedBoost = true;
                player.speedBoostEndTime = Date.now() + config.duration;
                setTimeout(() => { player.speedBoost = false; }, config.duration);
                break;

            case PowerUpType.SHIELD:
                player.shield = true;
                player.shieldEndTime = Date.now() + config.duration;
                setTimeout(() => { player.shield = false; }, config.duration);
                break;

            case PowerUpType.EXTRA_LIFE:
                player.lives++;
                break;
        }

        // Emit event for UI updates
        this.game.emit('powerupCollected', { type, player });
    }

    /**
     * Render all power-ups and effects
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    render(ctx) {
        // Render power-ups
        this.powerUps.forEach(p => p.render(ctx));

        // Render effects
        this.effects.forEach(e => e.render(ctx));
    }

    /**
     * Clear all power-ups
     */
    clear() {
        this.powerUps = [];
        this.effects = [];
        this.spawnTimer = 0;
    }

    /**
     * Get count of active power-ups
     * @returns {number}
     */
    getActiveCount() {
        return this.powerUps.filter(p => !p.collected).length;
    }
}
