/**
 * Main Game Engine
 * Core game loop and state management
 */

// Game states enumeration
const GameState = {
    MENU: 'menu',
    PLAYING: 'playing',
    PAUSED: 'paused',
    GAME_OVER: 'game_over'
};

// Stage background color pairs
const STAGE_GRADIENTS = [
    { top: '#0a0a1a', bottom: '#0d1b2a' },  // Stage 1: Deep space blue
    { top: '#0a0a1a', bottom: '#1a0d2e' },  // Stage 2: Nebula purple
    { top: '#0a0a1a', bottom: '#1a2e0d' },  // Stage 3: Alien green
    { top: '#0a0a1a', bottom: '#2e1a0d' },  // Stage 4: Inferno orange
    { top: '#0a0a1a', bottom: '#2e0d0d' },  // Stage 5: Final red
];

class Game {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) {
            throw new Error(`Canvas with id "${canvasId}" not found`);
        }

        this.ctx = this.canvas.getContext('2d');

        // Set canvas size
        this.canvas.width = 800;
        this.canvas.height = 600;

        // Game state
        this.state = GameState.MENU;
        this.lastTime = 0;
        this.deltaTime = 0;

        // Game data
        this.score = 0;
        this.highScore = parseInt(localStorage.getItem('galgameHighScore')) || 0;
        this.stage = 1;
        this.maxStages = 5;

        // Input tracking
        this.keys = {};

        // Game objects
        this.player = null;
        this.bullets = [];
        this.enemyBullets = [];
        this.enemies = [];
        this.powerups = [];
        this.particles = [];
        this.stars = [];

        // Score popup system
        this.scorePopups = [];

        // Screen shake
        this.screenShake = { intensity: 0, duration: 0 };

        // Hit-stop / freeze frame
        this.hitStopTimer = 0;

        // Combo system
        this.combo = 0;
        this.comboTimer = 0;
        this.comboDecayTime = 2.0;

        // Event system
        this._eventListeners = {};

        // Object pools
        this._bulletPool = [];
        this._particlePool = [];

        // Stage management
        this.stageTimer = 0;
        this.enemiesSpawned = 0;
        this.enemiesToSpawn = 0;

        // Initialize
        this.initInput();
        this.initStars();
    }

    /**
     * Register an event listener
     */
    on(event, callback) {
        if (!this._eventListeners[event]) this._eventListeners[event] = [];
        this._eventListeners[event].push(callback);
    }

    /**
     * Remove an event listener
     */
    off(event, callback) {
        if (!this._eventListeners[event]) return;
        this._eventListeners[event] = this._eventListeners[event].filter(cb => cb !== callback);
    }

    /**
     * Emit an event
     */
    emit(event, data) {
        if (!this._eventListeners[event]) return;
        this._eventListeners[event].forEach(cb => cb(data));
    }

    /**
     * Initialize keyboard input handling
     */
    initInput() {
        this._onKeyDown = (e) => {
            this.keys[e.code] = true;

            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
                e.preventDefault();
            }

            if (e.code === 'Enter' || e.code === 'Space') {
                if (this.state === GameState.MENU) {
                    this.startGame();
                } else if (this.state === GameState.GAME_OVER) {
                    this.startGame();
                }
            }

            if (e.code === 'Escape' && this.state === GameState.PLAYING) {
                this.pauseGame();
            } else if (e.code === 'Escape' && this.state === GameState.PAUSED) {
                this.resumeGame();
            }
        };

        this._onKeyUp = (e) => {
            this.keys[e.code] = false;
        };

        window.addEventListener('keydown', this._onKeyDown);
        window.addEventListener('keyup', this._onKeyUp);
    }

    /**
     * Initialize 3-layer parallax stars
     */
    initStars() {
        this.stars = [];
        // Far layer: 60 tiny, dim, slow
        for (let i = 0; i < 60; i++) {
            this.stars.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                size: Math.random() * 1 + 0.5,
                speed: Math.random() * 0.5 + 0.3,
                brightness: Math.random() * 0.3 + 0.2,
                layer: 0
            });
        }
        // Mid layer: 30
        for (let i = 0; i < 30; i++) {
            this.stars.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                size: Math.random() * 1.5 + 0.8,
                speed: Math.random() * 1.2 + 0.8,
                brightness: Math.random() * 0.3 + 0.4,
                layer: 1
            });
        }
        // Near layer: 15 bright, fast
        for (let i = 0; i < 15; i++) {
            this.stars.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                size: Math.random() * 2 + 1.2,
                speed: Math.random() * 2 + 1.5,
                brightness: Math.random() * 0.3 + 0.7,
                layer: 2
            });
        }
    }

    /**
     * Start a new game
     */
    startGame() {
        this.state = GameState.PLAYING;
        this.score = 0;
        this.stage = 1;
        this.bullets = [];
        this.enemyBullets = [];
        this.enemies = [];
        this.powerups = [];
        this.particles = [];
        this.scorePopups = [];
        this.combo = 0;
        this.comboTimer = 0;
        this.hitStopTimer = 0;
        this.screenShake = { intensity: 0, duration: 0 };

        // Hide HTML start screen
        const startScreen = document.getElementById('start-screen');
        const gameScreen = document.getElementById('game-screen');
        if (startScreen) startScreen.classList.remove('active');
        if (gameScreen) gameScreen.classList.add('active');

        // Initialize player
        this.player = {
            x: this.canvas.width / 2,
            y: this.canvas.height - 100,
            speed: 300,
            weaponLevel: 1,
            lives: 3,
            invincibleTime: 0,
            width: 30,
            height: 30,
            shootCooldown: 0,
            shootDelay: 0.15
        };

        this.initStage();
        this.lastTime = performance.now();

        if (!this.gameLoopRunning) {
            this.gameLoopRunning = true;
            requestAnimationFrame((time) => this.gameLoop(time));
        }
    }

    /**
     * Initialize current stage
     */
    initStage() {
        this.stageTimer = 0;
        this.enemiesSpawned = 0;
        this.enemiesToSpawn = 10 + this.stage * 5;
    }

    /**
     * Pause the game
     */
    pauseGame() {
        this.state = GameState.PAUSED;
        // Add blur to canvas
        this.canvas.classList.add('canvas-blurred');
    }

    /**
     * Resume the game
     */
    resumeGame() {
        this.state = GameState.PLAYING;
        this.lastTime = performance.now();
        // Remove blur from canvas
        this.canvas.classList.remove('canvas-blurred');
    }

    start() { this.startGame(); }
    pause() { this.pauseGame(); }
    resume() { this.resumeGame(); }

    /**
     * Game over
     */
    gameOver() {
        this.state = GameState.GAME_OVER;
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('galgameHighScore', this.highScore.toString());
        }
    }

    /**
     * Score popup system
     */
    addScorePopup(x, y, score, color = '#ffe500') {
        this.scorePopups.push({
            x: x,
            y: y,
            score: score,
            color: color,
            life: 1.0,
            maxLife: 1.0,
            vy: -60
        });
    }

    updateScorePopups(dt) {
        for (let i = this.scorePopups.length - 1; i >= 0; i--) {
            const popup = this.scorePopups[i];
            popup.y += popup.vy * dt;
            popup.life -= dt;
            if (popup.life <= 0) {
                this.scorePopups.splice(i, 1);
            }
        }
    }

    renderScorePopups() {
        for (const popup of this.scorePopups) {
            const alpha = Math.max(0, popup.life / popup.maxLife);
            const scale = 0.8 + (1 - popup.life / popup.maxLife) * 0.4;
            this.ctx.save();
            this.ctx.globalAlpha = alpha;
            this.ctx.font = `bold ${Math.floor(18 * scale)}px 'VT323', monospace`;
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.shadowColor = popup.color;
            this.ctx.shadowBlur = 8;
            this.ctx.fillStyle = popup.color;
            this.ctx.fillText(`+${popup.score}`, popup.x, popup.y);
            this.ctx.shadowBlur = 0;
            this.ctx.restore();
        }
    }

    /**
     * Screen shake system
     */
    triggerScreenShake(intensity, duration) {
        this.screenShake.intensity = intensity;
        this.screenShake.duration = duration;
    }

    /**
     * Hit-stop system
     */
    triggerHitStop(duration) {
        this.hitStopTimer = duration;
    }

    /**
     * Main game loop
     */
    gameLoop(currentTime) {
        this.gameLoopRunning = true;

        this.deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;

        if (this.deltaTime > 0.1) {
            this.deltaTime = 0.1;
        }

        switch (this.state) {
            case GameState.PLAYING:
                // Hit-stop: skip update but still render
                if (this.hitStopTimer > 0) {
                    this.hitStopTimer -= this.deltaTime;
                } else {
                    this.update(this.deltaTime);
                }
                break;
            case GameState.MENU:
            case GameState.PAUSED:
            case GameState.GAME_OVER:
                break;
        }

        this.render();

        this._animFrameId = requestAnimationFrame((time) => this.gameLoop(time));
    }

    /**
     * Update game logic
     */
    update(dt) {
        this.updateStars(dt);
        this.updatePlayer(dt);
        this.updateBullets(dt);
        this.updateEnemyBullets(dt);
        this.updateEnemies(dt);
        this.updatePowerups(dt);
        this.updateParticles(dt);
        this.updateScorePopups(dt);
        this.spawnEnemies(dt);
        this.checkCollisions();
        this.updateStage(dt);

        // Update screen shake
        if (this.screenShake.duration > 0) {
            this.screenShake.duration -= dt;
            if (this.screenShake.duration <= 0) {
                this.screenShake.intensity = 0;
            }
        }

        // Update combo timer
        if (this.combo > 0) {
            this.comboTimer -= dt;
            if (this.comboTimer <= 0) {
                this.combo = 0;
                this.comboTimer = 0;
            }
        }
    }

    /**
     * Update background stars
     */
    updateStars(dt) {
        for (const star of this.stars) {
            star.y += star.speed * 60 * dt;
            if (star.y > this.canvas.height) {
                star.y = 0;
                star.x = Math.random() * this.canvas.width;
            }
        }
    }

    /**
     * Update player
     */
    updatePlayer(dt) {
        if (!this.player) return;

        let dx = 0;
        let dy = 0;

        if (this.keys['ArrowLeft'] || this.keys['KeyA']) dx -= 1;
        if (this.keys['ArrowRight'] || this.keys['KeyD']) dx += 1;
        if (this.keys['ArrowUp'] || this.keys['KeyW']) dy -= 1;
        if (this.keys['ArrowDown'] || this.keys['KeyS']) dy += 1;

        if (dx !== 0 && dy !== 0) {
            dx *= 0.707;
            dy *= 0.707;
        }

        this.player.x += dx * this.player.speed * dt;
        this.player.y += dy * this.player.speed * dt;

        const halfWidth = this.player.width / 2;
        const halfHeight = this.player.height / 2;

        this.player.x = Math.max(halfWidth, Math.min(this.canvas.width - halfWidth, this.player.x));
        this.player.y = Math.max(halfHeight, Math.min(this.canvas.height - halfHeight, this.player.y));

        if (this.player.invincibleTime > 0) {
            this.player.invincibleTime -= dt;
        }

        if (this.player.shootCooldown > 0) {
            this.player.shootCooldown -= dt;
        }

        if ((this.keys['Space'] || this.keys['KeyZ']) && this.player.shootCooldown <= 0) {
            this.shoot();
            this.player.shootCooldown = this.player.shootDelay;
        }
    }

    /**
     * Player shoot
     */
    shoot() {
        if (!this.player) return;

        const bulletSpeed = 600;
        const bulletWidth = 4;
        const bulletHeight = 12;

        switch (this.player.weaponLevel) {
            case 1:
                this.bullets.push(this._getBullet({
                    x: this.player.x,
                    y: this.player.y - 20,
                    width: bulletWidth,
                    height: bulletHeight,
                    vx: 0,
                    vy: -bulletSpeed,
                    damage: 1
                }));
                break;

            case 2:
                this.bullets.push(this._getBullet({
                    x: this.player.x - 10,
                    y: this.player.y - 20,
                    width: bulletWidth,
                    height: bulletHeight,
                    vx: 0,
                    vy: -bulletSpeed,
                    damage: 1
                }));
                this.bullets.push(this._getBullet({
                    x: this.player.x + 10,
                    y: this.player.y - 20,
                    width: bulletWidth,
                    height: bulletHeight,
                    vx: 0,
                    vy: -bulletSpeed,
                    damage: 1
                }));
                break;

            case 3:
            default:
                this.bullets.push(this._getBullet({
                    x: this.player.x,
                    y: this.player.y - 20,
                    width: bulletWidth,
                    height: bulletHeight,
                    vx: 0,
                    vy: -bulletSpeed,
                    damage: 1
                }));
                this.bullets.push(this._getBullet({
                    x: this.player.x - 10,
                    y: this.player.y - 20,
                    width: bulletWidth,
                    height: bulletHeight,
                    vx: -bulletSpeed * 0.3,
                    vy: -bulletSpeed * 0.9,
                    damage: 1
                }));
                this.bullets.push(this._getBullet({
                    x: this.player.x + 10,
                    y: this.player.y - 20,
                    width: bulletWidth,
                    height: bulletHeight,
                    vx: bulletSpeed * 0.3,
                    vy: -bulletSpeed * 0.9,
                    damage: 1
                }));
                break;
        }
    }

    /**
     * Update player bullets
     */
    updateBullets(dt) {
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            bullet.x += bullet.vx * dt;
            bullet.y += bullet.vy * dt;

            if (bullet.y < -50 || bullet.y > this.canvas.height + 50 ||
                bullet.x < -50 || bullet.x > this.canvas.width + 50) {
                this._recycleBullet(this.bullets.splice(i, 1)[0]);
            }
        }
    }

    /**
     * Update enemy bullets
     */
    updateEnemyBullets(dt) {
        for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
            const bullet = this.enemyBullets[i];
            bullet.x += bullet.vx * dt;
            bullet.y += bullet.vy * dt;

            if (bullet.y < -50 || bullet.y > this.canvas.height + 50 ||
                bullet.x < -50 || bullet.x > this.canvas.width + 50) {
                this._recycleBullet(this.enemyBullets.splice(i, 1)[0]);
            }
        }
    }

    /**
     * Update enemies
     */
    updateEnemies(dt) {
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];

            switch (enemy.pattern) {
                case 'straight':
                    enemy.y += enemy.speed * dt;
                    break;
                case 'zigzag':
                    enemy.y += enemy.speed * dt;
                    enemy.x += Math.sin(enemy.y * 0.05) * 100 * dt;
                    break;
                case 'tracking':
                    if (this.player) {
                        const dx = this.player.x - enemy.x;
                        const dy = this.player.y - enemy.y;
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        if (dist > 0) {
                            enemy.x += (dx / dist) * enemy.speed * dt * 0.5;
                            enemy.y += (dy / dist) * enemy.speed * dt * 0.5;
                        }
                    }
                    break;
            }

            if (enemy.type === 'SHOOTER' || enemy.type === 'CHARGER') {
                enemy.shootTimer -= dt;
                if (enemy.shootTimer <= 0) {
                    this.enemyShoot(enemy);
                    enemy.shootTimer = enemy.shootInterval;
                }
            }

            if (enemy.y > this.canvas.height + 50) {
                this.enemies.splice(i, 1);
            }
        }
    }

    /**
     * Enemy shoot
     */
    enemyShoot(enemy) {
        if (!this.player) return;

        const dx = this.player.x - enemy.x;
        const dy = this.player.y - enemy.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        const bulletSpeed = 200;
        const vx = (dx / dist) * bulletSpeed;
        const vy = (dy / dist) * bulletSpeed;

        this.enemyBullets.push(this._getBullet({
            x: enemy.x,
            y: enemy.y + enemy.height / 2,
            width: 6,
            height: 6,
            vx: vx,
            vy: vy,
            damage: 1
        }));
    }

    /**
     * Update powerups
     */
    updatePowerups(dt) {
        for (let i = this.powerups.length - 1; i >= 0; i--) {
            const powerup = this.powerups[i];
            powerup.y += 100 * dt;

            if (powerup.y > this.canvas.height + 50) {
                this.powerups.splice(i, 1);
            }
        }
    }

    /**
     * Update particles
     */
    updateParticles(dt) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            particle.x += particle.vx * dt;
            particle.y += particle.vy * dt;
            particle.life -= dt;

            if (particle.life <= 0) {
                this._recycleParticle(this.particles.splice(i, 1)[0]);
            }
        }
    }

    /**
     * Spawn enemies
     */
    spawnEnemies(dt) {
        if (this.enemiesSpawned >= this.enemiesToSpawn) {
            if (this.enemies.length === 0) {
                this.nextStage();
            }
            return;
        }

        this.stageTimer += dt;
        const spawnInterval = Math.max(0.5, 2 - this.stage * 0.2);

        if (this.stageTimer >= spawnInterval) {
            this.stageTimer = 0;
            this.spawnEnemy();
            this.enemiesSpawned++;
        }
    }

    /**
     * Spawn a single enemy
     */
    spawnEnemy() {
        const types = ['BASIC', 'BASIC', 'SHOOTER'];
        if (this.stage >= 2) {
            types.push('CHARGER');
        }

        const type = types[Math.floor(Math.random() * types.length)];
        const x = Math.random() * (this.canvas.width - 60) + 30;

        let enemy = {
            x: x,
            y: -30,
            type: type,
            width: 30,
            height: 30,
            health: 1,
            speed: 100,
            pattern: 'straight',
            shootTimer: 0,
            shootInterval: 2,
            scoreValue: 100
        };

        switch (type) {
            case 'SHOOTER':
                enemy.health = 2;
                enemy.speed = 80;
                enemy.scoreValue = 200;
                break;
            case 'CHARGER':
                enemy.health = 3;
                enemy.speed = 120;
                enemy.pattern = 'tracking';
                enemy.shootInterval = 1.5;
                enemy.scoreValue = 300;
                break;
        }

        this.enemies.push(enemy);
    }

    /**
     * Check collisions
     */
    checkCollisions() {
        if (!this.player) return;

        if (this.player.invincibleTime > 0) {
            this.checkBulletEnemyCollisions();
            return;
        }

        this.checkBulletEnemyCollisions();
        this.checkEnemyBulletPlayerCollisions();
        this.checkPlayerEnemyCollisions();
        this.checkPlayerPowerupCollisions();
    }

    /**
     * Check bullet-enemy collisions
     */
    checkBulletEnemyCollisions() {
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];

            for (let j = this.enemies.length - 1; j >= 0; j--) {
                const enemy = this.enemies[j];

                if (this.rectCollision(bullet, enemy)) {
                    enemy.health -= bullet.damage;
                    this._recycleBullet(this.bullets.splice(i, 1)[0]);

                    this.createParticles(enemy.x, enemy.y, '#ff0', 3);

                    if (enemy.health <= 0) {
                        // Enemy destroyed
                        const scoreValue = enemy.scoreValue;

                        // Combo system
                        this.combo++;
                        this.comboTimer = this.comboDecayTime;
                        const comboBonus = Math.floor(scoreValue * 0.1 * this.combo);
                        const totalScore = scoreValue + comboBonus;

                        this.score += totalScore;

                        // Score popup
                        this.addScorePopup(enemy.x, enemy.y, totalScore);

                        // Combo popup in magenta
                        if (this.combo > 1) {
                            this.addScorePopup(enemy.x, enemy.y - 20, this.combo + 'x COMBO', '#e500ff');
                        }

                        // Screen shake on kill
                        this.triggerScreenShake(3, 0.1);

                        // Hit-stop on kill
                        this.triggerHitStop(0.05);

                        this.createParticles(enemy.x, enemy.y, '#f80', 10);

                        if (Math.random() < 0.2) {
                            this.spawnPowerup(enemy.x, enemy.y);
                        }

                        this.enemies.splice(j, 1);
                    }
                    break;
                }
            }
        }
    }

    /**
     * Check enemy bullet-player collisions
     */
    checkEnemyBulletPlayerCollisions() {
        for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
            const bullet = this.enemyBullets[i];

            if (this.rectCollision(bullet, this.player)) {
                this._recycleBullet(this.enemyBullets.splice(i, 1)[0]);
                this.playerHit();
            }
        }
    }

    /**
     * Check player-enemy collisions
     */
    checkPlayerEnemyCollisions() {
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];

            if (this.rectCollision(this.player, enemy)) {
                this.createParticles(enemy.x, enemy.y, '#f80', 10);
                this.enemies.splice(i, 1);
                this.playerHit();
            }
        }
    }

    /**
     * Check player-powerup collisions
     */
    checkPlayerPowerupCollisions() {
        for (let i = this.powerups.length - 1; i >= 0; i--) {
            const powerup = this.powerups[i];

            if (this.rectCollision(this.player, powerup)) {
                this.applyPowerup(powerup);
                this.powerups.splice(i, 1);
            }
        }
    }

    /**
     * Rectangle collision detection
     */
    rectCollision(a, b) {
        const aLeft = a.x - (a.width || 0) / 2;
        const aRight = a.x + (a.width || 0) / 2;
        const aTop = a.y - (a.height || 0) / 2;
        const aBottom = a.y + (a.height || 0) / 2;

        const bLeft = b.x - (b.width || 0) / 2;
        const bRight = b.x + (b.width || 0) / 2;
        const bTop = b.y - (b.height || 0) / 2;
        const bBottom = b.y + (b.height || 0) / 2;

        return aLeft < bRight && aRight > bLeft && aTop < bBottom && aBottom > bTop;
    }

    /**
     * Player hit
     */
    playerHit() {
        this.player.lives--;
        this.player.invincibleTime = 2;
        this.player.weaponLevel = Math.max(1, this.player.weaponLevel - 1);

        // Screen shake on player hit
        this.triggerScreenShake(8, 0.3);

        // Hit-stop on player hit
        this.triggerHitStop(0.08);

        this.createParticles(this.player.x, this.player.y, '#f00', 15);

        if (this.player.lives <= 0) {
            this.gameOver();
        }
    }

    /**
     * Clean up game resources
     */
    destroy() {
        if (this._animFrameId) {
            cancelAnimationFrame(this._animFrameId);
            this._animFrameId = null;
        }
        this.gameLoopRunning = false;

        if (this._onKeyDown) window.removeEventListener('keydown', this._onKeyDown);
        if (this._onKeyUp) window.removeEventListener('keyup', this._onKeyUp);

        this._eventListeners = {};
        this._bulletPool = [];
        this._particlePool = [];
    }

    /**
     * Spawn powerup
     */
    spawnPowerup(x, y) {
        const types = ['weapon', 'life'];
        const type = types[Math.floor(Math.random() * types.length)];

        this.powerups.push({
            x: x,
            y: y,
            type: type,
            width: 20,
            height: 20
        });
    }

    /**
     * Apply powerup
     */
    applyPowerup(powerup) {
        switch (powerup.type) {
            case 'weapon':
                this.player.weaponLevel = Math.min(3, this.player.weaponLevel + 1);
                break;
            case 'life':
                this.player.lives++;
                break;
        }

        this.createParticles(this.player.x, this.player.y, '#0ff', 5);
    }

    _getBullet(props) {
        const bullet = this._bulletPool.pop() || {};
        Object.assign(bullet, props);
        return bullet;
    }

    _recycleBullet(bullet) {
        this._bulletPool.push(bullet);
    }

    _getParticle(props) {
        const particle = this._particlePool.pop() || {};
        Object.assign(particle, props);
        return particle;
    }

    _recycleParticle(particle) {
        this._particlePool.push(particle);
    }

    /**
     * Create particles
     */
    createParticles(x, y, color, count) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 100 + 50;

            this.particles.push(this._getParticle({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                color: color,
                life: 0.5,
                size: Math.random() * 3 + 2
            }));
        }
    }

    updateStage(dt) {
        // Stage progression handled in spawnEnemies
    }

    /**
     * Advance to next stage
     */
    nextStage() {
        this.stage++;
        if (this.stage > this.maxStages) {
            this.gameOver();
            return;
        }

        this.initStage();

        if (this.player) {
            this.player.invincibleTime = 1;
        }
    }

    /**
     * Render the game
     */
    render() {
        const ctx = this.ctx;

        // Apply screen shake
        ctx.save();
        if (this.screenShake.duration > 0) {
            const shakeX = (Math.random() - 0.5) * 2 * this.screenShake.intensity;
            const shakeY = (Math.random() - 0.5) * 2 * this.screenShake.intensity;
            ctx.translate(shakeX, shakeY);
        }

        // Stage-themed gradient background
        const stageIdx = Math.min(this.stage - 1, STAGE_GRADIENTS.length - 1);
        const grad = ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        grad.addColorStop(0, STAGE_GRADIENTS[stageIdx].top);
        grad.addColorStop(1, STAGE_GRADIENTS[stageIdx].bottom);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw stars
        this.renderStars();

        switch (this.state) {
            case GameState.MENU:
                this.renderMenu();
                break;
            case GameState.PLAYING:
            case GameState.PAUSED:
                this.renderGame();
                if (this.state === GameState.PAUSED) {
                    this.renderPaused();
                }
                break;
            case GameState.GAME_OVER:
                this.renderGame();
                this.renderGameOver();
                break;
        }

        ctx.restore(); // End screen shake
    }

    /**
     * Render background stars
     */
    renderStars() {
        for (const star of this.stars) {
            this.ctx.fillStyle = `rgba(255, 255, 255, ${star.brightness})`;
            this.ctx.beginPath();
            this.ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }

    /**
     * Render menu
     */
    renderMenu() {
        this.ctx.fillStyle = '#fff';
        this.ctx.font = "bold 48px 'Orbitron', sans-serif";
        this.ctx.textAlign = 'center';
        this.ctx.shadowColor = '#00e5ff';
        this.ctx.shadowBlur = 20;
        this.ctx.fillText('GALGAME', this.canvas.width / 2, 200);
        this.ctx.shadowBlur = 0;

        this.ctx.font = "24px 'Share Tech Mono', monospace";
        this.ctx.fillText('Press ENTER or SPACE to Start', this.canvas.width / 2, 300);

        this.ctx.font = "18px 'Share Tech Mono', monospace";
        this.ctx.fillText('Arrow Keys / WASD - Move', this.canvas.width / 2, 380);
        this.ctx.fillText('Space / Z - Shoot', this.canvas.width / 2, 410);
        this.ctx.fillText('ESC - Pause', this.canvas.width / 2, 440);

        this.ctx.fillStyle = '#ffe500';
        this.ctx.font = "18px 'Share Tech Mono', monospace";
        this.ctx.fillText(`High Score: ${this.highScore}`, this.canvas.width / 2, 500);
    }

    /**
     * Render game elements
     */
    renderGame() {
        this.renderPowerups();
        this.renderBullets();
        this.renderEnemyBullets();
        this.renderEnemies();

        if (this.player && this.player.lives > 0) {
            this.renderPlayer();
        }

        this.renderParticles();
        this.renderScorePopups();
        this.renderCombo();
        this.renderHUD();
    }

    /**
     * Render player with glow
     */
    renderPlayer() {
        const { x, y, width, height, invincibleTime } = this.player;

        if (invincibleTime > 0 && Math.floor(invincibleTime * 10) % 2 === 0) {
            return;
        }

        this.ctx.save();
        this.ctx.translate(x, y);

        // Glow effect
        this.ctx.shadowColor = '#00e5ff';
        this.ctx.shadowBlur = 15;

        // Ship body
        this.ctx.fillStyle = '#0af';
        this.ctx.beginPath();
        this.ctx.moveTo(0, -height / 2);
        this.ctx.lineTo(-width / 2, height / 2);
        this.ctx.lineTo(0, height / 3);
        this.ctx.lineTo(width / 2, height / 2);
        this.ctx.closePath();
        this.ctx.fill();

        this.ctx.shadowBlur = 0;

        // Cockpit
        this.ctx.fillStyle = '#0ff';
        this.ctx.beginPath();
        this.ctx.arc(0, 0, 4, 0, Math.PI * 2);
        this.ctx.fill();

        // Engine glow
        this.ctx.shadowColor = '#ff0';
        this.ctx.shadowBlur = 10;
        this.ctx.fillStyle = '#ff0';
        this.ctx.beginPath();
        this.ctx.moveTo(-5, height / 2);
        this.ctx.lineTo(0, height / 2 + 8 + Math.random() * 4);
        this.ctx.lineTo(5, height / 2);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.shadowBlur = 0;

        this.ctx.restore();
    }

    /**
     * Render enemies with glow
     */
    renderEnemies() {
        for (const enemy of this.enemies) {
            this.ctx.save();
            this.ctx.translate(enemy.x, enemy.y);

            switch (enemy.type) {
                case 'BASIC':
                    this.ctx.shadowColor = '#ff4444';
                    this.ctx.shadowBlur = 8;
                    this.ctx.fillStyle = '#f44';
                    this.ctx.beginPath();
                    this.ctx.moveTo(0, enemy.height / 2);
                    this.ctx.lineTo(-enemy.width / 2, -enemy.height / 2);
                    this.ctx.lineTo(enemy.width / 2, -enemy.height / 2);
                    this.ctx.closePath();
                    this.ctx.fill();
                    this.ctx.shadowBlur = 0;
                    break;

                case 'SHOOTER':
                    this.ctx.shadowColor = '#aa44ff';
                    this.ctx.shadowBlur = 10;
                    this.ctx.fillStyle = '#a4f';
                    this.ctx.fillRect(-enemy.width / 2, -enemy.height / 2, enemy.width, enemy.height);
                    this.ctx.shadowBlur = 0;
                    this.ctx.fillStyle = '#f4f';
                    this.ctx.fillRect(-3, enemy.height / 2, 6, 8);
                    break;

                case 'CHARGER':
                    this.ctx.shadowColor = '#ffaa44';
                    this.ctx.shadowBlur = 12;
                    this.ctx.fillStyle = '#fa4';
                    this.ctx.beginPath();
                    this.ctx.arc(0, 0, enemy.width / 2, 0, Math.PI * 2);
                    this.ctx.fill();
                    this.ctx.shadowBlur = 0;
                    for (let i = 0; i < 4; i++) {
                        this.ctx.save();
                        this.ctx.rotate(i * Math.PI / 2);
                        this.ctx.fillStyle = '#ff4';
                        this.ctx.beginPath();
                        this.ctx.moveTo(-3, enemy.width / 2);
                        this.ctx.lineTo(0, enemy.width / 2 + 6);
                        this.ctx.lineTo(3, enemy.width / 2);
                        this.ctx.closePath();
                        this.ctx.fill();
                        this.ctx.restore();
                    }
                    break;
            }

            this.ctx.restore();
        }
    }

    /**
     * Render player bullets with glow
     */
    renderBullets() {
        for (const bullet of this.bullets) {
            this.ctx.save();
            this.ctx.shadowColor = '#00e5ff';
            this.ctx.shadowBlur = 10;
            this.ctx.fillStyle = '#0ff';
            this.ctx.fillRect(
                bullet.x - bullet.width / 2,
                bullet.y - bullet.height / 2,
                bullet.width,
                bullet.height
            );
            this.ctx.shadowBlur = 0;
            this.ctx.restore();
        }
    }

    /**
     * Render enemy bullets with glow
     */
    renderEnemyBullets() {
        for (const bullet of this.enemyBullets) {
            this.ctx.save();
            this.ctx.shadowColor = '#ff2244';
            this.ctx.shadowBlur = 8;
            this.ctx.fillStyle = '#f00';
            this.ctx.beginPath();
            this.ctx.arc(bullet.x, bullet.y, bullet.width / 2, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.shadowBlur = 0;
            this.ctx.restore();
        }
    }

    /**
     * Render powerups with glow
     */
    renderPowerups() {
        for (const powerup of this.powerups) {
            this.ctx.save();
            this.ctx.translate(powerup.x, powerup.y);

            const glowColor = powerup.type === 'weapon' ? '#00e5ff' : '#ff2244';
            this.ctx.shadowColor = glowColor;
            this.ctx.shadowBlur = 10;

            if (powerup.type === 'weapon') {
                this.ctx.fillStyle = '#0ff';
                this.ctx.font = "bold 16px 'Share Tech Mono', monospace";
                this.ctx.textAlign = 'center';
                this.ctx.textBaseline = 'middle';
                this.ctx.fillText('W', 0, 0);
            } else if (powerup.type === 'life') {
                this.ctx.fillStyle = '#f00';
                this.ctx.font = "bold 16px 'Share Tech Mono', monospace";
                this.ctx.textAlign = 'center';
                this.ctx.textBaseline = 'middle';
                this.ctx.fillText('+', 0, 0);
            }

            this.ctx.shadowBlur = 0;

            this.ctx.strokeStyle = powerup.type === 'weapon' ? '#0ff' : '#f00';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(-10, -10, 20, 20);

            this.ctx.restore();
        }
    }

    /**
     * Render particles
     */
    renderParticles() {
        for (const particle of this.particles) {
            this.ctx.fillStyle = particle.color;
            this.ctx.globalAlpha = particle.life * 2;
            this.ctx.fillRect(
                particle.x - particle.size / 2,
                particle.y - particle.size / 2,
                particle.size,
                particle.size
            );
        }
        this.ctx.globalAlpha = 1;
    }

    /**
     * Render combo display
     */
    renderCombo() {
        if (this.combo <= 1) return;

        const size = Math.min(48, 24 + this.combo * 2);
        this.ctx.save();
        this.ctx.font = `bold ${size}px 'Orbitron', sans-serif`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.shadowColor = '#e500ff';
        this.ctx.shadowBlur = 20;
        this.ctx.fillStyle = '#e500ff';
        this.ctx.globalAlpha = Math.min(1, this.comboTimer / 0.5);
        this.ctx.fillText(`${this.combo}x COMBO`, this.canvas.width / 2, 80);
        this.ctx.shadowBlur = 0;
        this.ctx.globalAlpha = 1;
        this.ctx.restore();
    }

    /**
     * Render HUD (suppressed for HTML overlay)
     */
    renderHUD() {
        // Canvas HUD is suppressed — HTML overlay handles display
    }

    /**
     * Render paused overlay
     */
    renderPaused() {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.fillStyle = '#fff';
        this.ctx.font = "bold 48px 'Orbitron', sans-serif";
        this.ctx.textAlign = 'center';
        this.ctx.shadowColor = '#ffe500';
        this.ctx.shadowBlur = 20;
        this.ctx.fillText('PAUSED', this.canvas.width / 2, this.canvas.height / 2);
        this.ctx.shadowBlur = 0;

        this.ctx.font = "24px 'Share Tech Mono', monospace";
        this.ctx.fillText('Press ESC to Resume', this.canvas.width / 2, this.canvas.height / 2 + 50);
    }

    /**
     * Render game over screen
     */
    renderGameOver() {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.fillStyle = this.stage > this.maxStages ? '#0f0' : '#f00';
        this.ctx.font = "bold 48px 'Orbitron', sans-serif";
        this.ctx.textAlign = 'center';
        this.ctx.shadowColor = this.stage > this.maxStages ? '#00ff00' : '#ff0000';
        this.ctx.shadowBlur = 20;
        this.ctx.fillText(this.stage > this.maxStages ? 'VICTORY!' : 'GAME OVER', this.canvas.width / 2, 200);
        this.ctx.shadowBlur = 0;

        this.ctx.fillStyle = '#fff';
        this.ctx.font = "32px 'Share Tech Mono', monospace";
        this.ctx.fillText(`Final Score: ${this.score}`, this.canvas.width / 2, 280);

        this.ctx.font = "24px 'Share Tech Mono', monospace";
        this.ctx.fillText(`Stage Reached: ${this.stage}`, this.canvas.width / 2, 330);

        if (this.score >= this.highScore && this.score > 0) {
            this.ctx.fillStyle = '#ff0';
            this.ctx.font = "24px 'Orbitron', sans-serif";
            this.ctx.shadowColor = '#ffff00';
            this.ctx.shadowBlur = 15;
            this.ctx.fillText('NEW HIGH SCORE!', this.canvas.width / 2, 380);
            this.ctx.shadowBlur = 0;
        }

        this.ctx.fillStyle = '#fff';
        this.ctx.font = "24px 'Share Tech Mono', monospace";
        this.ctx.fillText('Press ENTER or SPACE to Play Again', this.canvas.width / 2, 450);
    }

    /**
     * Fetch high scores from server
     */
    async fetchHighScores() {
        return [];
    }

    /**
     * Submit score to server
     */
    async submitScore(name) {
        try {
            const csrfToken = getCsrfToken();
            const headers = { 'Content-Type': 'application/json' };
            if (csrfToken) {
                headers['X-CSRF-Token'] = csrfToken;
            }

            const response = await fetch('/api/score', {
                method: 'POST',
                headers: headers,
                body: JSON.stringify({
                    player_name: name,
                    score: this.score,
                    stage: this.stage,
                    difficulty: this.difficulty || 'normal'
                })
            });

            return response.ok;
        } catch (error) {
            console.error('Failed to submit score:', error);
            return false;
        }
    }
}

/**
 * Get CSRF token from cookie
 */
function getCsrfToken() {
    const cookies = document.cookie.split(';');
    for (let cookie of cookies) {
        const [name, value] = cookie.trim().split('=');
        if (name === 'csrf_token') {
            return decodeURIComponent(value);
        }
    }
    return null;
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Game, GameState };
}

// Initialize game with HTML UI integration, wrapped in font loading
document.addEventListener('DOMContentLoaded', () => {
    if (!window.gameConfig) return;

    // Wait for fonts to be ready before initializing
    const initGame = () => {
        const canvasId = window.gameConfig.canvasId || 'gameCanvas';
        const game = new Game(canvasId);

        // Override game start to use server config
        const originalStart = game.startGame.bind(game);
        game.startGame = function() {
            this.playerName = window.gameConfig.playerName || 'PLAYER';
            this.difficulty = window.gameConfig.difficulty || 'normal';

            switch (this.difficulty) {
                case 'easy':
                    this.initialLives = 3;
                    this.enemySpeedMod = 0.7;
                    this.scoreMultiplier = 1;
                    break;
                case 'hard':
                    this.initialLives = 1;
                    this.enemySpeedMod = 1.3;
                    this.scoreMultiplier = 2;
                    break;
                default:
                    this.initialLives = 2;
                    this.enemySpeedMod = 1.0;
                    this.scoreMultiplier = 1.5;
            }

            const startScreen = document.getElementById('startScreen');
            if (startScreen) startScreen.classList.add('hidden');

            // Remove canvas blur if it was set
            this.canvas.classList.remove('canvas-blurred');

            originalStart();

            if (this.player) {
                this.player.lives = this.initialLives;
            }
        };

        // Override gameOver to show HTML overlay and submit score
        const originalGameOver = game.gameOver.bind(game);
        game.gameOver = async function() {
            originalGameOver();

            const gameOverScreen = document.getElementById('gameOverScreen');
            const finalScoreEl = document.getElementById('finalScore');

            if (gameOverScreen) gameOverScreen.classList.remove('hidden');
            if (finalScoreEl) {
                // Animated score count-up
                const targetScore = this.score;
                const duration = 1500;
                const startTime = performance.now();

                const animateScore = (now) => {
                    const elapsed = now - startTime;
                    const progress = Math.min(elapsed / duration, 1);
                    // Ease-out curve
                    const eased = 1 - Math.pow(1 - progress, 3);
                    const currentScore = Math.floor(targetScore * eased);
                    finalScoreEl.textContent = currentScore.toLocaleString();
                    if (progress < 1) {
                        requestAnimationFrame(animateScore);
                    }
                };
                requestAnimationFrame(animateScore);
            }

            // Submit score
            try {
                const csrfToken = document.cookie
                    .split(';')
                    .find(cookie => cookie.trim().startsWith('csrf_token='))
                    ?.split('=')[1];

                const headers = { 'Content-Type': 'application/json' };
                if (csrfToken) {
                    headers['X-CSRF-Token'] = decodeURIComponent(csrfToken);
                }

                const response = await fetch('/api/score', {
                    method: 'POST',
                    headers: headers,
                    body: JSON.stringify({
                        player_name: this.playerName || 'PLAYER',
                        score: this.score,
                        stage: this.stage,
                        difficulty: this.difficulty || 'normal'
                    })
                });
                if (response.ok) {
                    console.log('Score submitted successfully');
                } else {
                    console.error('Score submission failed:', response.status, response.statusText);
                }
            } catch (e) {
                console.error('Failed to submit score:', e);
            }
        };

        // Override pauseGame and resumeGame for HTML overlay integration
        const originalPause = game.pauseGame.bind(game);
        game.pauseGame = function() {
            originalPause();
            const pauseScreen = document.getElementById('pauseScreen');
            if (pauseScreen) pauseScreen.classList.remove('hidden');
        };

        const originalResume = game.resumeGame.bind(game);
        game.resumeGame = function() {
            originalResume();
            const pauseScreen = document.getElementById('pauseScreen');
            if (pauseScreen) pauseScreen.classList.add('hidden');
        };

        // Update HTML HUD elements
        let prevLives = -1;
        game.renderHUD = function() {
            const scoreDisplay = document.getElementById('scoreDisplay');
            const livesDisplay = document.getElementById('livesDisplay');
            const stageDisplay = document.getElementById('stageDisplay');
            const weaponDisplay = document.getElementById('weaponDisplay');

            if (scoreDisplay) scoreDisplay.textContent = this.score.toLocaleString().padStart(6, ' ').replace(/ /g, '0');

            // Update lives as ship icons with empty slots
            if (livesDisplay) {
                const lives = this.player ? this.player.lives : this.initialLives;
                const maxLives = this.initialLives || 3;
                // Only rebuild DOM when lives count changes
                if (lives !== prevLives) {
                    let iconsHtml = '';
                    for (let i = 0; i < maxLives; i++) {
                        if (i < lives) {
                            iconsHtml += '<span class="life-icon"></span>';
                        } else {
                            iconsHtml += '<span class="life-icon-lost"></span>';
                        }
                    }
                    livesDisplay.innerHTML = iconsHtml;
                    prevLives = lives;
                }
            }

            if (stageDisplay) stageDisplay.textContent = this.stage;

            // Update weapon gauge and pips
            if (weaponDisplay) {
                const level = this.player ? this.player.weaponLevel : 1;
                const pct = (level / 3) * 100;
                const gaugeEl = weaponDisplay.querySelector('.weapon-gauge-fill');
                if (gaugeEl) gaugeEl.style.width = pct + '%';
                const pips = weaponDisplay.querySelectorAll('.weapon-pip');
                pips.forEach((pip, i) => {
                    pip.classList.toggle('active', i < level);
                });
            }
        };

        // Suppress canvas-drawn overlays — HTML overlays handle these
        game.renderMenu = function() {
            // Suppressed: HTML start screen overlay is displayed instead
        };

        game.renderPaused = function() {
            // Suppressed: HTML pause overlay is displayed instead
        };

        game.renderGameOver = function() {
            // Suppressed: HTML game-over overlay is displayed instead
        };

        // Setup pause button
        const resumeBtn = document.getElementById('resumeBtn');
        if (resumeBtn) {
            resumeBtn.addEventListener('click', () => {
                game.resumeGame();
            });
        }

        // Setup start button
        const startBtn = document.getElementById('startBtn');
        if (startBtn) {
            startBtn.addEventListener('click', () => game.startGame());
        }

        // Start render loop
        game.gameLoopRunning = true;
        requestAnimationFrame((time) => game.gameLoop(time));
    };

    // Font loading safety
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(initGame);
    } else {
        initGame();
    }
});
