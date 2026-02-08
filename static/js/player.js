/**
 * Player Controller Module
 * Handles player movement, input, and shooting
 */

class PlayerController {
    constructor(game) {
        this.game = game;
        this.player = null;
    }

    /**
     * Initialize player
     */
    initPlayer() {
        this.player = {
            x: this.game.canvas.width / 2,
            y: this.game.canvas.height - 100,
            speed: 300,
            weaponLevel: 1,
            lives: 3,
            invincibleTime: 0,
            width: 30,
            height: 30,
            shootCooldown: 0,
            shootDelay: 0.15,
            maxWeaponLevel: 3
        };

        return this.player;
    }

    /**
     * Handle keyboard input for player movement
     * @param {Object} keys - Object tracking key states
     * @param {number} dt - Delta time in seconds
     */
    handleInput(keys, dt) {
        if (!this.player || !this.player.lives) return null;

        let dx = 0;
        let dy = 0;

        // Movement input (Arrow keys or WASD)
        if (keys['ArrowLeft'] || keys['KeyA']) dx -= 1;
        if (keys['ArrowRight'] || keys['KeyD']) dx += 1;
        if (keys['ArrowUp'] || keys['KeyW']) dy -= 1;
        if (keys['ArrowDown'] || keys['KeyS']) dy += 1;

        // Normalize diagonal movement
        if (dx !== 0 && dy !== 0) {
            dx *= 0.707;
            dy *= 0.707;
        }

        return { dx, dy };
    }

    /**
     * Update player position with boundary checking
     * @param {Object} keys - Key states
     * @param {number} dt - Delta time
     */
    updatePosition(keys, dt) {
        const input = this.handleInput(keys, dt);
        if (!input) return;

        const { dx, dy } = input;

        // Apply movement
        this.player.x += dx * this.player.speed * dt;
        this.player.y += dy * this.player.speed * dt;

        // Boundary checking
        this.constrainToBounds();
    }

    /**
     * Constrain player to canvas bounds
     */
    constrainToBounds() {
        const halfWidth = this.player.width / 2;
        const halfHeight = this.player.height / 2;
        const canvas = this.game.canvas;

        this.player.x = Math.max(
            halfWidth,
            Math.min(canvas.width - halfWidth, this.player.x)
        );
        this.player.y = Math.max(
            halfHeight,
            Math.min(canvas.height - halfHeight, this.player.y)
        );
    }

    /**
     * Update invincibility timer
     * @param {number} dt - Delta time
     */
    updateInvincibility(dt) {
        if (this.player && this.player.invincibleTime > 0) {
            this.player.invincibleTime = Math.max(0, this.player.invincibleTime - dt);
        }
    }

    /**
     * Check if player can shoot
     * @param {Object} keys - Key states
     * @param {number} dt - Delta time
     * @returns {boolean} - Whether player shot this frame
     */
    checkShootInput(keys, dt) {
        if (!this.player) return false;

        // Update shoot cooldown
        if (this.player.shootCooldown > 0) {
            this.player.shootCooldown = Math.max(0, this.player.shootCooldown - dt);
        }

        // Check shoot input (Space or Z key)
        const shootPressed = (keys['Space'] || keys['KeyZ']) && this.player.shootCooldown <= 0;

        if (shootPressed) {
            this.player.shootCooldown = this.player.shootDelay;
            return true;
        }

        return false;
    }

    /**
     * Generate bullets based on weapon level
     * @returns {Array} - Array of bullet objects
     */
    shoot() {
        if (!this.player) return [];

        const bullets = [];
        const bulletSpeed = 600;
        const bulletWidth = 4;
        const bulletHeight = 12;

        switch (this.player.weaponLevel) {
            case 1:
                // Single shot
                bullets.push(this.createBullet(
                    this.player.x,
                    this.player.y - 20,
                    bulletWidth,
                    bulletHeight,
                    0,
                    -bulletSpeed
                ));
                break;

            case 2:
                // Double shot
                bullets.push(this.createBullet(
                    this.player.x - 10,
                    this.player.y - 20,
                    bulletWidth,
                    bulletHeight,
                    0,
                    -bulletSpeed
                ));
                bullets.push(this.createBullet(
                    this.player.x + 10,
                    this.player.y - 20,
                    bulletWidth,
                    bulletHeight,
                    0,
                    -bulletSpeed
                ));
                break;

            case 3:
            default:
                // 3-way spread shot
                bullets.push(this.createBullet(
                    this.player.x,
                    this.player.y - 20,
                    bulletWidth,
                    bulletHeight,
                    0,
                    -bulletSpeed
                ));
                bullets.push(this.createBullet(
                    this.player.x - 10,
                    this.player.y - 20,
                    bulletWidth,
                    bulletHeight,
                    -bulletSpeed * 0.3,
                    -bulletSpeed * 0.9
                ));
                bullets.push(this.createBullet(
                    this.player.x + 10,
                    this.player.y - 20,
                    bulletWidth,
                    bulletHeight,
                    bulletSpeed * 0.3,
                    -bulletSpeed * 0.9
                ));
                break;
        }

        return bullets;
    }

    /**
     * Create a bullet object
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {number} width - Bullet width
     * @param {number} height - Bullet height
     * @param {number} vx - X velocity
     * @param {number} vy - Y velocity
     * @returns {Object} - Bullet object
     */
    createBullet(x, y, width, height, vx, vy) {
        return {
            x: x,
            y: y,
            width: width,
            height: height,
            vx: vx,
            vy: vy,
            damage: 1
        };
    }

    /**
     * Apply damage to player
     * @param {number} damage - Damage amount
     */
    takeDamage(damage = 1) {
        if (!this.player) return false;

        // Check invincibility
        if (this.player.invincibleTime > 0) return false;

        this.player.lives = Math.max(0, this.player.lives - damage);
        this.player.invincibleTime = 2.0; // 2 seconds of invincibility

        // Reduce weapon level on hit
        this.player.weaponLevel = Math.max(1, this.player.weaponLevel - 1);

        return true;
    }

    /**
     * Power up weapon level
     */
    powerUpWeapon() {
        if (this.player) {
            this.player.weaponLevel = Math.min(
                this.player.maxWeaponLevel,
                this.player.weaponLevel + 1
            );
        }
    }

    /**
     * Add extra life
     */
    addLife() {
        if (this.player) {
            this.player.lives++;
        }
    }

    /**
     * Check if player is alive
     * @returns {boolean}
     */
    isAlive() {
        return this.player && this.player.lives > 0;
    }

    /**
     * Check if player is invincible
     * @returns {boolean}
     */
    isInvincible() {
        return this.player && this.player.invincibleTime > 0;
    }

    /**
     * Get player hitbox for collision detection
     * @returns {Object} - Hitbox rectangle
     */
    getHitbox() {
        if (!this.player) return null;

        return {
            left: this.player.x - this.player.width / 2,
            right: this.player.x + this.player.width / 2,
            top: this.player.y - this.player.height / 2,
            bottom: this.player.y + this.player.height / 2
        };
    }

    /**
     * Get player center position
     * @returns {Object} - {x, y} position
     */
    getPosition() {
        if (!this.player) return { x: 0, y: 0 };
        return { x: this.player.x, y: this.player.y };
    }

    /**
     * Get player stats for HUD display
     * @returns {Object} - Player stats
     */
    getStats() {
        if (!this.player) {
            return { lives: 0, weaponLevel: 1 };
        }

        return {
            lives: this.player.lives,
            weaponLevel: this.player.weaponLevel,
            invincibleTime: this.player.invincibleTime
        };
    }

    /**
     * Reset player to initial state
     */
    reset() {
        this.player = null;
        this.initPlayer();
    }

    /**
     * Get the player object
     * @returns {Object} - Player object
     */
    getPlayer() {
        return this.player;
    }

    /**
     * Set player position (for testing or special cases)
     * @param {number} x - X position
     * @param {number} y - Y position
     */
    setPosition(x, y) {
        if (this.player) {
            this.player.x = x;
            this.player.y = y;
        }
    }

    /**
     * Set player weapon level
     * @param {number} level - Weapon level (1-3)
     */
    setWeaponLevel(level) {
        if (this.player) {
            this.player.weaponLevel = Math.max(1, Math.min(this.player.maxWeaponLevel, level));
        }
    }

    /**
     * Set player lives
     * @param {number} lives - Number of lives
     */
    setLives(lives) {
        if (this.player) {
            this.player.lives = Math.max(0, lives);
        }
    }
}

// Enemy type constants for reference
const EnemyType = {
    BASIC: 'BASIC',
    SHOOTER: 'SHOOTER',
    CHARGER: 'CHARGER'
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { PlayerController, EnemyType };
}
