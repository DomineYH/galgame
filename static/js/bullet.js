/**
 * Bullet System Module
 * Handles player and enemy bullets, movement, and lifecycle
 */

// Bullet type enumeration
const BulletType = {
    PLAYER: 'player',
    ENEMY: 'enemy'
};

class BulletSystem {
    constructor(game) {
        this.game = game;
        this.playerBullets = [];
        this.enemyBullets = [];
    }

    /**
     * Create a player bullet
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {number} vx - X velocity
     * @param {number} vy - Y velocity
     * @param {number} damage - Damage value
     * @returns {Object} - Bullet object
     */
    createPlayerBullet(x, y, vx, vy, damage = 1) {
        return {
            x: x,
            y: y,
            width: 4,
            height: 12,
            vx: vx,
            vy: vy,
            damage: damage,
            type: BulletType.PLAYER,
            color: '#0ff',
            active: true
        };
    }

    /**
     * Create an enemy bullet
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {number} vx - X velocity
     * @param {number} vy - Y velocity
     * @param {number} damage - Damage value
     * @param {string} color - Bullet color
     * @returns {Object} - Bullet object
     */
    createEnemyBullet(x, y, vx, vy, damage = 1, color = '#f44') {
        return {
            x: x,
            y: y,
            width: 6,
            height: 6,
            vx: vx,
            vy: vy,
            damage: damage,
            type: BulletType.ENEMY,
            color: color,
            active: true
        };
    }

    /**
     * Add a player bullet
     * @param {Object} bullet - Bullet object or params
     * @returns {Object} - Added bullet
     */
    addPlayerBullet(bullet) {
        if (typeof bullet === 'object' && bullet.x !== undefined) {
            this.playerBullets.push(bullet);
            return bullet;
        }

        // If parameters passed separately
        const newBullet = this.createPlayerBullet(...arguments);
        this.playerBullets.push(newBullet);
        return newBullet;
    }

    /**
     * Add an enemy bullet
     * @param {Object} bullet - Bullet object or params
     * @returns {Object} - Added bullet
     */
    addEnemyBullet(bullet) {
        if (typeof bullet === 'object' && bullet.x !== undefined) {
            this.enemyBullets.push(bullet);
            return bullet;
        }

        // If parameters passed separately
        const newBullet = this.createEnemyBullet(...arguments);
        this.enemyBullets.push(newBullet);
        return newBullet;
    }

    /**
     * Update all bullets
     * @param {number} dt - Delta time in seconds
     */
    update(dt) {
        this.updatePlayerBullets(dt);
        this.updateEnemyBullets(dt);
    }

    /**
     * Update player bullets
     * @param {number} dt - Delta time
     */
    updatePlayerBullets(dt) {
        const canvas = this.game.canvas;
        const margin = 50;

        for (let i = this.playerBullets.length - 1; i >= 0; i--) {
            const bullet = this.playerBullets[i];

            // Update position
            bullet.x += bullet.vx * dt;
            bullet.y += bullet.vy * dt;

            // Check if off screen
            if (bullet.y < -margin || bullet.y > canvas.height + margin ||
                bullet.x < -margin || bullet.x > canvas.width + margin) {
                this.playerBullets.splice(i, 1);
            }
        }
    }

    /**
     * Update enemy bullets
     * @param {number} dt - Delta time
     */
    updateEnemyBullets(dt) {
        const canvas = this.game.canvas;
        const margin = 50;

        for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
            const bullet = this.enemyBullets[i];

            // Update position
            bullet.x += bullet.vx * dt;
            bullet.y += bullet.vy * dt;

            // Check if off screen
            if (bullet.y < -margin || bullet.y > canvas.height + margin ||
                bullet.x < -margin || bullet.x > canvas.width + margin) {
                this.enemyBullets.splice(i, 1);
            }
        }
    }

    /**
     * Remove a player bullet at index
     * @param {number} index - Bullet index
     * @returns {Object|null} - Removed bullet or null
     */
    removePlayerBullet(index) {
        if (index >= 0 && index < this.playerBullets.length) {
            return this.playerBullets.splice(index, 1)[0];
        }
        return null;
    }

    /**
     * Remove an enemy bullet at index
     * @param {number} index - Bullet index
     * @returns {Object|null} - Removed bullet or null
     */
    removeEnemyBullet(index) {
        if (index >= 0 && index < this.enemyBullets.length) {
            return this.enemyBullets.splice(index, 1)[0];
        }
        return null;
    }

    /**
     * Clear all bullets
     */
    clearAll() {
        this.playerBullets = [];
        this.enemyBullets = [];
    }

    /**
     * Clear player bullets only
     */
    clearPlayerBullets() {
        this.playerBullets = [];
    }

    /**
     * Clear enemy bullets only
     */
    clearEnemyBullets() {
        this.enemyBullets = [];
    }

    /**
     * Get all player bullets
     * @returns {Array} - Array of player bullets
     */
    getPlayerBullets() {
        return this.playerBullets;
    }

    /**
     * Get all enemy bullets
     * @returns {Array} - Array of enemy bullets
     */
    getEnemyBullets() {
        return this.enemyBullets;
    }

    /**
     * Get total bullet count
     * @returns {Object} - Object with counts for each type
     */
    getCounts() {
        return {
            player: this.playerBullets.length,
            enemy: this.enemyBullets.length,
            total: this.playerBullets.length + this.enemyBullets.length
        };
    }

    /**
     * Get bullet hitbox
     * @param {Object} bullet - Bullet object
     * @returns {Object} - Hitbox rectangle
     */
    getBulletHitbox(bullet) {
        return {
            left: bullet.x - bullet.width / 2,
            right: bullet.x + bullet.width / 2,
            top: bullet.y - bullet.height / 2,
            bottom: bullet.y + bullet.height / 2
        };
    }

    /**
     * Draw player bullets
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    drawPlayerBullets(ctx) {
        ctx.fillStyle = '#0ff';

        for (const bullet of this.playerBullets) {
            ctx.fillRect(
                bullet.x - bullet.width / 2,
                bullet.y - bullet.height / 2,
                bullet.width,
                bullet.height
            );

            // Glow effect
            ctx.shadowColor = '#0ff';
            ctx.shadowBlur = 5;
            ctx.fillRect(
                bullet.x - bullet.width / 2,
                bullet.y - bullet.height / 2,
                bullet.width,
                bullet.height
            );
            ctx.shadowBlur = 0;
        }
    }

    /**
     * Draw enemy bullets
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    drawEnemyBullets(ctx) {
        for (const bullet of this.enemyBullets) {
            ctx.fillStyle = bullet.color;
            ctx.beginPath();
            ctx.arc(bullet.x, bullet.y, bullet.width / 2, 0, Math.PI * 2);
            ctx.fill();

            // Glow effect
            ctx.shadowColor = bullet.color;
            ctx.shadowBlur = 3;
            ctx.beginPath();
            ctx.arc(bullet.x, bullet.y, bullet.width / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        }
    }

    /**
     * Draw all bullets
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    draw(ctx) {
        this.drawPlayerBullets(ctx);
        this.drawEnemyBullets(ctx);
    }

    /**
     * Create spread shot pattern
     * @param {number} x - Origin X
     * @param {number} y - Origin Y
     * @param {number} baseSpeed - Base bullet speed
     * @param {number} count - Number of bullets
     * @param {number} spreadAngle - Spread angle in radians
     * @param {number} baseAngle - Base angle (default: -PI/2 for upward)
     * @returns {Array} - Array of created bullets
     */
    createSpreadShot(x, y, baseSpeed, count, spreadAngle, baseAngle = -Math.PI / 2) {
        const bullets = [];
        const angleStep = spreadAngle / (count - 1 || 1);
        const startAngle = baseAngle - spreadAngle / 2;

        for (let i = 0; i < count; i++) {
            const angle = startAngle + angleStep * i;
            const vx = Math.cos(angle) * baseSpeed;
            const vy = Math.sin(angle) * baseSpeed;

            bullets.push(this.createPlayerBullet(x, y, vx, vy));
        }

        return bullets;
    }

    /**
     * Create circular bullet pattern
     * @param {number} x - Origin X
     * @param {number} y - Origin Y
     * @param {number} speed - Bullet speed
     * @param {number} count - Number of bullets
     * @param {boolean} isPlayer - Whether these are player bullets
     * @returns {Array} - Array of created bullets
     */
    createCirclePattern(x, y, speed, count, isPlayer = false) {
        const bullets = [];
        const angleStep = (Math.PI * 2) / count;

        for (let i = 0; i < count; i++) {
            const angle = angleStep * i;
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;

            if (isPlayer) {
                bullets.push(this.createPlayerBullet(x, y, vx, vy));
            } else {
                bullets.push(this.createEnemyBullet(x, y, vx, vy));
            }
        }

        return bullets;
    }

    /**
     * Create spiral bullet pattern
     * @param {number} x - Origin X
     * @param {number} y - Origin Y
     * @param {number} speed - Bullet speed
     * @param {number} count - Number of bullets
     * @param {number} rotation - Rotation offset
     * @param {boolean} isPlayer - Whether these are player bullets
     * @returns {Array} - Array of created bullets
     */
    createSpiralPattern(x, y, speed, count, rotation, isPlayer = false) {
        const bullets = [];
        const angleStep = (Math.PI * 2) / count;

        for (let i = 0; i < count; i++) {
            const angle = rotation + angleStep * i;
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;

            if (isPlayer) {
                bullets.push(this.createPlayerBullet(x, y, vx, vy));
            } else {
                bullets.push(this.createEnemyBullet(x, y, vx, vy));
            }
        }

        return bullets;
    }

    /**
     * Find bullets in area
     * @param {number} x - X coordinate
     * @param {number} y - Y coordinate
     * @param {number} radius - Search radius
     * @param {string} type - Bullet type filter (optional)
     * @returns {Array} - Array of bullets in range
     */
    findBulletsInArea(x, y, radius, type = null) {
        const bullets = type === BulletType.PLAYER ? this.playerBullets :
                       type === BulletType.ENEMY ? this.enemyBullets :
                       [...this.playerBullets, ...this.enemyBullets];

        return bullets.filter(bullet => {
            const dx = bullet.x - x;
            const dy = bullet.y - y;
            return Math.sqrt(dx * dx + dy * dy) <= radius;
        });
    }

    /**
     * Get bullet statistics
     * @returns {Object} - Bullet statistics
     */
    getStats() {
        return {
            playerBulletCount: this.playerBullets.length,
            enemyBulletCount: this.enemyBullets.length,
            totalBulletCount: this.playerBullets.length + this.enemyBullets.length
        };
    }

    /**
     * Serialize bullets for network/transmission
     * @returns {Object} - Serialized bullet data
     */
    serialize() {
        return {
            player: this.playerBullets.map(b => ({
                x: b.x, y: b.y, vx: b.vx, vy: b.vy, damage: b.damage
            })),
            enemy: this.enemyBullets.map(b => ({
                x: b.x, y: b.y, vx: b.vx, vy: b.vy, damage: b.damage
            }))
        };
    }

    /**
     * Deserialize and load bullets
     * @param {Object} data - Serialized bullet data
     */
    deserialize(data) {
        this.playerBullets = (data.player || []).map(b => ({
            ...this.createPlayerBullet(b.x, b.y, b.vx, b.vy, b.damage),
            ...b
        }));

        this.enemyBullets = (data.enemy || []).map(b => ({
            ...this.createEnemyBullet(b.x, b.y, b.vx, b.vy, b.damage),
            ...b
        }));
    }

    /**
     * Debug draw showing bullet info
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    debugDraw(ctx) {
        ctx.save();
        ctx.font = '10px monospace';
        ctx.fillStyle = '#fff';

        // Draw player bullet count
        ctx.fillText(`P: ${this.playerBullets.length}`, 10, this.game.canvas.height - 30);

        // Draw enemy bullet count
        ctx.fillText(`E: ${this.enemyBullets.length}`, 10, this.game.canvas.height - 15);

        ctx.restore();
    }

    /**
     * Create bullet with custom properties
     * @param {Object} config - Bullet configuration
     * @returns {Object} - Custom bullet object
     */
    createCustomBullet(config) {
        const defaults = {
            x: 0,
            y: 0,
            vx: 0,
            vy: 0,
            width: 4,
            height: 4,
            damage: 1,
            type: BulletType.PLAYER,
            color: '#fff',
            active: true,
            pierce: false,
            homing: false,
            lifetime: 0
        };

        return { ...defaults, ...config };
    }

    /**
     * Add custom bullet
     * @param {Object} bullet - Custom bullet object
     * @param {string} targetArray - 'player' or 'enemy'
     */
    addCustomBullet(bullet, targetArray = 'player') {
        if (targetArray === 'enemy') {
            this.enemyBullets.push(bullet);
        } else {
            this.playerBullets.push(bullet);
        }
    }

    /**
     * Update custom bullet properties (for pierce, homing, lifetime)
     * @param {number} dt - Delta time
     * @param {Object} target - Target for homing bullets (optional)
     */
    updateCustomBullets(dt, target = null) {
        // Update player bullets with custom properties
        for (let i = this.playerBullets.length - 1; i >= 0; i--) {
            const bullet = this.playerBullets[i];

            // Handle lifetime
            if (bullet.lifetime > 0) {
                bullet.lifetime -= dt;
                if (bullet.lifetime <= 0) {
                    this.playerBullets.splice(i, 1);
                    continue;
                }
            }

            // Handle homing
            if (bullet.homing && target) {
                const dx = target.x - bullet.x;
                const dy = target.y - bullet.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist > 0) {
                    const homeStrength = 3; // Degrees per frame
                    const currentAngle = Math.atan2(bullet.vy, bullet.vx);
                    const targetAngle = Math.atan2(dy, dx);
                    // Simple homing - adjust angle towards target
                    const newAngle = currentAngle + (targetAngle - currentAngle) * 0.05;
                    const speed = Math.sqrt(bullet.vx * bullet.vx + bullet.vy * bullet.vy);
                    bullet.vx = Math.cos(newAngle) * speed;
                    bullet.vy = Math.sin(newAngle) * speed;
                }
            }
        }

        // Update enemy bullets with custom properties
        for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
            const bullet = this.enemyBullets[i];

            // Handle lifetime
            if (bullet.lifetime > 0) {
                bullet.lifetime -= dt;
                if (bullet.lifetime <= 0) {
                    this.enemyBullets.splice(i, 1);
                    continue;
                }
            }

            // Handle homing
            if (bullet.homing && target) {
                const dx = target.x - bullet.x;
                const dy = target.y - bullet.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist > 0) {
                    const currentAngle = Math.atan2(bullet.vy, bullet.vx);
                    const targetAngle = Math.atan2(dy, dx);
                    const newAngle = currentAngle + (targetAngle - currentAngle) * 0.03;
                    const speed = Math.sqrt(bullet.vx * bullet.vx + bullet.vy * bullet.vy);
                    bullet.vx = Math.cos(newAngle) * speed;
                    bullet.vy = Math.sin(newAngle) * speed;
                }
            }
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        BulletSystem,
        BulletType
    };
}
