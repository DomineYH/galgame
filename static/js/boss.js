/**
 * Boss System for Galgame
 * Handles boss enemies with multiple phases, attack patterns, and HP bars
 */

// Boss phases
export const BossPhase = {
    PHASE_1: 1,  // Spread shot
    PHASE_2: 2,  // Laser beams
    PHASE_3: 3   // Desperate pattern
};

// Attack patterns
export const AttackPattern = {
    SPREAD_SHOT: 'SPREAD_SHOT',
    LASER_BEAM: 'LASER_BEAM',
    SPIRAL: 'SPIRAL',
    RAIN: 'RAIN',
    DESPERATE: 'DESPERATE'
};

/**
 * Boss class representing a boss enemy
 */
export class Boss {
    constructor(game, config) {
        this.game = game;

        // Position and dimensions
        this.x = config.x || game.width / 2 - 50;
        this.y = config.y || -150;
        this.targetY = config.targetY || 50;
        this.width = config.width || 100;
        this.height = config.height || 80;

        // HP
        this.maxHp = config.maxHp || 500;
        this.hp = this.maxHp;
        this.phase = BossPhase.PHASE_1;

        // Movement
        this.speed = config.speed || 1.5;
        this.movePattern = config.movePattern || 'horizontal';
        this.moveTimer = 0;
        this.moveDirection = 1;

        // Attack
        this.attackPattern = config.attackPattern || AttackPattern.SPREAD_SHOT;
        this.attackTimer = 0;
        this.attackInterval = config.attackInterval || 1500;
        this.attackCooldown = 0;

        // Appearance
        this.color = config.color || '#FF4757';
        this.secondaryColor = config.secondaryColor || '#FF6B81';
        this.name = config.name || 'Boss';
        this.sprite = config.sprite || null;

        // State
        this.active = false;
        this.entering = true;
        this.dying = false;
        this.deathTimer = 0;
        this.flashTimer = 0;

        // Parts (for multi-part bosses)
        this.parts = config.parts || [];

        // Initialize
        this.setupPhase();
    }

    /**
     * Setup current phase behavior
     */
    setupPhase() {
        const hpPercent = this.hp / this.maxHp;

        if (hpPercent > 0.6) {
            this.phase = BossPhase.PHASE_1;
            this.attackInterval = 1500;
            this.speed = 1.5;
        } else if (hpPercent > 0.3) {
            this.phase = BossPhase.PHASE_2;
            this.attackInterval = 1000;
            this.speed = 2;
        } else {
            this.phase = BossPhase.PHASE_3;
            this.attackInterval = 600;
            this.speed = 2.5;
        }

        // Emit phase change event
        this.game.emit('bossPhaseChange', { phase: this.phase, boss: this });
    }

    /**
     * Update boss state
     * @param {number} deltaTime - Time since last update in ms
     */
    update(deltaTime) {
        if (this.dying) {
            this.updateDeath(deltaTime);
            return;
        }

        if (this.entering) {
            this.updateEntrance();
            return;
        }

        if (!this.active) return;

        // Update movement
        this.updateMovement(deltaTime);

        // Update attack
        this.updateAttack(deltaTime);

        // Update flash timer
        if (this.flashTimer > 0) {
            this.flashTimer -= deltaTime;
        }

        // Check phase transition
        const currentHpPercent = this.hp / this.maxHp;
        const phase1Threshold = this.phase === BossPhase.PHASE_1 && currentHpPercent <= 0.6;
        const phase2Threshold = this.phase === BossPhase.PHASE_2 && currentHpPercent <= 0.3;

        if (phase1Threshold || phase2Threshold) {
            this.phase++;
            this.setupPhase();
        }

        // Update parts
        this.parts.forEach(part => part.update(deltaTime));
    }

    /**
     * Update entrance animation
     */
    updateEntrance() {
        this.y += 2;

        if (this.y >= this.targetY) {
            this.y = this.targetY;
            this.entering = false;
            this.active = true;
            this.game.emit('bossActivated', { boss: this });
        }
    }

    /**
     * Update movement pattern
     * @param {number} deltaTime - Time since last update in ms
     */
    updateMovement(deltaTime) {
        this.moveTimer += deltaTime;

        switch (this.movePattern) {
            case 'horizontal':
                this.x += this.speed * this.moveDirection;

                if (this.x <= 20 || this.x + this.width >= this.game.width - 20) {
                    this.moveDirection *= -1;
                }
                break;

            case 'vertical':
                this.y += Math.sin(this.moveTimer * 0.002) * this.speed;
                this.x += this.speed * this.moveDirection * 0.5;

                if (this.x <= 20 || this.x + this.width >= this.game.width - 20) {
                    this.moveDirection *= -1;
                }
                break;

            case 'figure8':
                this.x += Math.sin(this.moveTimer * 0.001) * this.speed * 2;
                this.y = this.targetY + Math.sin(this.moveTimer * 0.002) * 30;
                break;

            case 'chase':
                const player = this.game.player;
                if (player) {
                    const dx = player.x - this.x;
                    const dy = player.y - this.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);

                    if (dist > 100) {
                        this.x += (dx / dist) * this.speed;
                        this.y += (dy / dist) * this.speed;
                    }
                }
                break;
        }

        // Keep on screen
        this.x = Math.max(20, Math.min(this.game.width - this.width - 20, this.x));
        this.y = Math.max(20, Math.min(this.game.height / 2, this.y));
    }

    /**
     * Update attack pattern
     * @param {number} deltaTime - Time since last update in ms
     */
    updateAttack(deltaTime) {
        this.attackTimer += deltaTime;
        this.attackCooldown = Math.max(0, this.attackCooldown - deltaTime);

        if (this.attackTimer >= this.attackInterval && this.attackCooldown <= 0) {
            this.attackTimer = 0;
            this.performAttack();
        }
    }

    /**
     * Perform current attack pattern
     */
    performAttack() {
        switch (this.phase) {
            case BossPhase.PHASE_1:
                this.spreadShotAttack();
                break;
            case BossPhase.PHASE_2:
                this.laserBeamAttack();
                break;
            case BossPhase.PHASE_3:
                this.desperateAttack();
                break;
        }

        // Update parts
        this.parts.forEach(part => part.attack());
    }

    /**
     * Phase 1: Spread shot attack
     */
    spreadShotAttack() {
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height;

        // Create spread of bullets
        for (let i = -3; i <= 3; i++) {
            const angle = Math.PI / 2 + (i * Math.PI / 12);
            this.game.bullets.push({
                x: centerX,
                y: centerY,
                vx: Math.cos(angle) * 3,
                vy: Math.sin(angle) * 3,
                width: 8,
                height: 8,
                isEnemy: true,
                color: '#FF6B6B'
            });
        }
    }

    /**
     * Phase 2: Laser beam attack
     */
    laserBeamAttack() {
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height;

        // Warning indicator
        this.game.emit('bossLaserWarning', { x: centerX, y: centerY });

        // Create laser beams after delay
        setTimeout(() => {
            if (!this.active || this.dying) return;

            const patterns = [
                { angle: Math.PI / 2, count: 1 },
                { angle: Math.PI / 3, count: 2 },
                { angle: Math.PI / 4, count: 3 }
            ];

            const pattern = patterns[Math.floor(Math.random() * patterns.length)];

            for (let i = 0; i < pattern.count; i++) {
                const offset = (i - (pattern.count - 1) / 2) * 0.3;
                const angle = pattern.angle + offset;

                this.game.bullets.push({
                    x: centerX,
                    y: centerY,
                    vx: Math.cos(angle) * 5,
                    vy: Math.sin(angle) * 5,
                    width: 15,
                    height: 30,
                    isEnemy: true,
                    color: '#4ECDC4',
                    isLaser: true
                });
            }
        }, 500);
    }

    /**
     * Phase 3: Desperate pattern attack
     */
    desperateAttack() {
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height;

        // Multiple attack patterns combined
        const patterns = ['spiral', 'rain', 'spread'];
        const pattern = patterns[Math.floor(Math.random() * patterns.length)];

        switch (pattern) {
            case 'spiral':
                for (let i = 0; i < 12; i++) {
                    const angle = (Math.PI * 2 / 12) * i + Date.now() * 0.002;
                    this.game.bullets.push({
                        x: centerX,
                        y: centerY,
                        vx: Math.cos(angle) * 2.5,
                        vy: Math.sin(angle) * 2.5,
                        width: 10,
                        height: 10,
                        isEnemy: true,
                        color: '#FFE66D'
                    });
                }
                break;

            case 'rain':
                for (let i = 0; i < 5; i++) {
                    const bx = this.x + (this.width / 5) * i;
                    this.game.bullets.push({
                        x: bx,
                        y: this.y + this.height,
                        vx: (Math.random() - 0.5) * 2,
                        vy: 4,
                        width: 12,
                        height: 12,
                        isEnemy: true,
                        color: '#FF8B94'
                    });
                }
                break;

            case 'spread':
                for (let i = -5; i <= 5; i++) {
                    const angle = Math.PI / 2 + (i * Math.PI / 15);
                    this.game.bullets.push({
                        x: centerX,
                        y: centerY,
                        vx: Math.cos(angle) * 4,
                        vy: Math.sin(angle) * 4,
                        width: 8,
                        height: 8,
                        isEnemy: true,
                        color: '#FF6B6B'
                    });
                }
                break;
        }
    }

    /**
     * Take damage
     * @param {number} damage - Damage amount
     */
    takeDamage(damage) {
        if (this.entering || this.dying) return;

        this.hp -= damage;
        this.flashTimer = 100;

        if (this.hp <= 0) {
            this.hp = 0;
            this.die();
        }

        this.game.emit('bossDamaged', { hp: this.hp, maxHp: this.maxHp, boss: this });
    }

    /**
     * Handle boss death
     */
    die() {
        this.dying = true;
        this.deathTimer = 0;
        this.game.emit('bossDeath', { boss: this });
    }

    /**
     * Update death animation
     * @param {number} deltaTime - Time since last update in ms
     */
    updateDeath(deltaTime) {
        this.deathTimer += deltaTime;

        // Create explosion particles
        if (this.deathTimer < 2000) {
            for (let i = 0; i < 3; i++) {
                this.game.particles.push({
                    x: this.x + Math.random() * this.width,
                    y: this.y + Math.random() * this.height,
                    vx: (Math.random() - 0.5) * 8,
                    vy: (Math.random() - 0.5) * 8,
                    life: 1000,
                    color: this.color,
                    size: 5 + Math.random() * 10
                });
            }
        }

        if (this.deathTimer >= 2500) {
            this.active = false;
        }
    }

    /**
     * Check collision with bullet
     * @param {Object} bullet - Bullet object
     * @returns {boolean}
     */
    collidesWithBullet(bullet) {
        if (this.entering || this.dying || !this.active) return false;

        return bullet.x < this.x + this.width &&
               bullet.x + bullet.width > this.x &&
               bullet.y < this.y + this.height &&
               bullet.y + bullet.height > this.y;
    }

    /**
     * Check collision with player
     * @param {Object} player - Player object
     * @returns {boolean}
     */
    collidesWithPlayer(player) {
        if (this.entering || this.dying || !this.active) return false;

        return this.x < player.x + player.width &&
               this.x + this.width > player.x &&
               this.y < player.y + player.height &&
               this.y + this.height > player.y;
    }

    /**
     * Render the boss
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    render(ctx) {
        if (!this.active && !this.entering) return;

        ctx.save();

        // Flash when hit
        if (this.flashTimer > 0) {
            ctx.globalAlpha = 0.7;
        }

        // Main body
        this.renderBody(ctx);

        // Render parts
        this.parts.forEach(part => part.render(ctx));

        ctx.restore();

        // Render HP bar
        if (this.active && !this.dying) {
            this.renderHPBar(ctx);
        }
    }

    /**
     * Render boss body
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    renderBody(ctx) {
        const gradient = ctx.createLinearGradient(this.x, this.y, this.x, this.y + this.height);
        gradient.addColorStop(0, this.color);
        gradient.addColorStop(1, this.secondaryColor);

        // Shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.beginPath();
        ctx.ellipse(this.x + this.width / 2, this.y + this.height + 10, this.width / 2, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        // Main body
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.moveTo(this.x + this.width / 2, this.y);
        ctx.lineTo(this.x + this.width, this.y + this.height * 0.3);
        ctx.lineTo(this.x + this.width * 0.8, this.y + this.height);
        ctx.lineTo(this.x + this.width * 0.2, this.y + this.height);
        ctx.lineTo(this.x, this.y + this.height * 0.3);
        ctx.closePath();
        ctx.fill();

        // Inner details
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.beginPath();
        ctx.moveTo(this.x + this.width / 2, this.y + 10);
        ctx.lineTo(this.x + this.width - 15, this.y + this.height * 0.35);
        ctx.lineTo(this.x + this.width * 0.75, this.y + this.height - 15);
        ctx.lineTo(this.x + this.width * 0.25, this.y + this.height - 15);
        ctx.lineTo(this.x + 15, this.y + this.height * 0.35);
        ctx.closePath();
        ctx.fill();

        // Core
        ctx.fillStyle = this.phase === BossPhase.PHASE_3 ? '#FF0000' : '#FFFFFF';
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2, this.y + this.height / 2, 15, 0, Math.PI * 2);
        ctx.fill();

        // Eyes
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(this.x + this.width * 0.35, this.y + this.height * 0.4, 5, 0, Math.PI * 2);
        ctx.arc(this.x + this.width * 0.65, this.y + this.height * 0.4, 5, 0, Math.PI * 2);
        ctx.fill();
    }

    /**
     * Render HP bar
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    renderHPBar(ctx) {
        const barWidth = 300;
        const barHeight = 20;
        const x = (this.game.width - barWidth) / 2;
        const y = 20;

        // Background
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(x - 5, y - 5, barWidth + 10, barHeight + 10);

        // HP bar background
        ctx.fillStyle = '#333333';
        ctx.fillRect(x, y, barWidth, barHeight);

        // HP bar fill
        const hpPercent = this.hp / this.maxHp;
        let hpColor = '#4CAF50';
        if (hpPercent < 0.3) hpColor = '#F44336';
        else if (hpPercent < 0.6) hpColor = '#FF9800';

        ctx.fillStyle = hpColor;
        ctx.fillRect(x, y, barWidth * hpPercent, barHeight);

        // Border
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, barWidth, barHeight);

        // Boss name
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(`${this.name} - Phase ${this.phase}`, this.game.width / 2, y - 10);

        // HP text
        ctx.font = '12px Arial';
        ctx.fillText(`${this.hp}/${this.maxHp}`, this.game.width / 2, y + barHeight / 2 + 4);
    }

    /**
     * Reset boss state
     */
    reset() {
        this.hp = this.maxHp;
        this.phase = BossPhase.PHASE_1;
        this.active = false;
        this.entering = true;
        this.dying = false;
        this.deathTimer = 0;
        this.flashTimer = 0;
        this.attackTimer = 0;
        this.moveTimer = 0;
        this.y = -150;
        this.setupPhase();
    }
}

/**
 * BossPart class for multi-part bosses
 */
export class BossPart {
    constructor(parent, config) {
        this.parent = parent;
        this.x = config.x;
        this.y = config.y;
        this.width = config.width || 30;
        this.height = config.height || 30;
        this.hp = config.hp || 50;
        this.maxHp = this.hp;
        this.attackPattern = config.attackPattern || null;
        this.attackTimer = 0;
        this.attackInterval = config.attackInterval || 2000;
        this.active = true;
        this.color = config.color || parent.secondaryColor;
    }

    update(deltaTime) {
        if (!this.active) return;

        this.attackTimer += deltaTime;

        if (this.attackPattern && this.attackTimer >= this.attackInterval) {
            this.attackTimer = 0;
            this.attack();
        }
    }

    attack() {
        if (!this.parent.game || !this.active) return;

        const centerX = this.parent.x + this.x + this.width / 2;
        const centerY = this.parent.y + this.y + this.height / 2;

        this.parent.game.bullets.push({
            x: centerX,
            y: centerY,
            vx: 0,
            vy: 3,
            width: 6,
            height: 6,
            isEnemy: true,
            color: '#FF6B6B'
        });
    }

    render(ctx) {
        if (!this.active) return;

        ctx.save();
        ctx.translate(this.parent.x + this.x, this.parent.y + this.y);

        ctx.fillStyle = this.color;
        ctx.fillRect(0, 0, this.width, this.height);

        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, this.width, this.height);

        ctx.restore();
    }

    takeDamage(damage) {
        if (!this.active) return;

        this.hp -= damage;
        if (this.hp <= 0) {
            this.active = false;
        }
    }
}

/**
 * BossFactory for creating different boss types
 */
export class BossFactory {
    static createMidBoss(game, stage) {
        const configs = {
            1: { name: 'Guardian', color: '#9B59B6', secondaryColor: '#8E44AD', maxHp: 300 },
            2: { name: 'Sentinel', color: '#E74C3C', secondaryColor: '#C0392B', maxHp: 400 },
            3: { name: 'Warden', color: '#3498DB', secondaryColor: '#2980B9', maxHp: 500 },
            4: { name: 'Overlord', color: '#F39C12', secondaryColor: '#E67E22', maxHp: 600 }
        };

        const config = configs[stage] || configs[1];
        return new Boss(game, {
            ...config,
            width: 80,
            height: 60,
            attackInterval: 1800,
            movePattern: 'horizontal'
        });
    }

    static createFinalBoss(game) {
        const boss = new Boss(game, {
            name: 'Galactic Emperor',
            color: '#C0392B',
            secondaryColor: '#8B0000',
            maxHp: 1500,
            width: 150,
            height: 120,
            attackInterval: 1200,
            movePattern: 'figure8'
        });

        // Add parts
        boss.parts.push(new BossPart(boss, {
            x: -20, y: 80, width: 25, height: 40,
            hp: 100, color: '#E74C3C', attackPattern: 'single'
        }));
        boss.parts.push(new BossPart(boss, {
            x: boss.width - 5, y: 80, width: 25, height: 40,
            hp: 100, color: '#E74C3C', attackPattern: 'single'
        }));

        return boss;
    }

    static createMiniBoss(game, x, y) {
        return new Boss(game, {
            name: 'Mini Boss',
            color: '#95A5A6',
            secondaryColor: '#7F8C8D',
            maxHp: 150,
            width: 50,
            height: 40,
            x: x,
            y: y,
            targetY: y,
            attackInterval: 2000,
            movePattern: 'vertical'
        });
    }
}
