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

        // Game objects (will be initialized)
        this.player = null;
        this.bullets = [];
        this.enemyBullets = [];
        this.enemies = [];
        this.powerups = [];
        this.particles = [];
        this.stars = [];

        // Stage management
        this.stageTimer = 0;
        this.enemiesSpawned = 0;
        this.enemiesToSpawn = 0;

        // Initialize
        this.initInput();
        this.initStars();
    }

    /**
     * Initialize keyboard input handling
     */
    initInput() {
        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;

            // Prevent scrolling with arrow keys and space
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
                e.preventDefault();
            }

            // Handle state-specific inputs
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
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
    }

    /**
     * Initialize background stars for parallax effect
     */
    initStars() {
        this.stars = [];
        for (let i = 0; i < 100; i++) {
            this.stars.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                size: Math.random() * 2 + 0.5,
                speed: Math.random() * 2 + 0.5,
                brightness: Math.random() * 0.5 + 0.5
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

        // Start game loop if not already running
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
    }

    /**
     * Resume the game
     */
    resumeGame() {
        this.state = GameState.PLAYING;
        this.lastTime = performance.now();
    }

    /**
     * Game over
     */
    gameOver() {
        this.state = GameState.GAME_OVER;

        // Update high score
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('galgameHighScore', this.highScore.toString());
        }
    }

    /**
     * Main game loop
     */
    gameLoop(currentTime) {
        this.gameLoopRunning = true;

        // Calculate delta time in seconds
        this.deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;

        // Cap delta time to prevent huge jumps
        if (this.deltaTime > 0.1) {
            this.deltaTime = 0.1;
        }

        // Update based on game state
        switch (this.state) {
            case GameState.PLAYING:
                this.update(this.deltaTime);
                break;
            case GameState.MENU:
            case GameState.PAUSED:
            case GameState.GAME_OVER:
                // Just render, no update
                break;
        }

        // Render
        this.render();

        // Continue loop
        requestAnimationFrame((time) => this.gameLoop(time));
    }

    /**
     * Update game logic
     */
    update(dt) {
        // Update stars
        this.updateStars(dt);

        // Update player
        this.updatePlayer(dt);

        // Update bullets
        this.updateBullets(dt);

        // Update enemy bullets
        this.updateEnemyBullets(dt);

        // Update enemies
        this.updateEnemies(dt);

        // Update powerups
        this.updatePowerups(dt);

        // Update particles
        this.updateParticles(dt);

        // Spawn enemies
        this.spawnEnemies(dt);

        // Check collisions
        this.checkCollisions();

        // Update stage
        this.updateStage(dt);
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

        // Movement
        let dx = 0;
        let dy = 0;

        if (this.keys['ArrowLeft'] || this.keys['KeyA']) dx -= 1;
        if (this.keys['ArrowRight'] || this.keys['KeyD']) dx += 1;
        if (this.keys['ArrowUp'] || this.keys['KeyW']) dy -= 1;
        if (this.keys['ArrowDown'] || this.keys['KeyS']) dy += 1;

        // Normalize diagonal movement
        if (dx !== 0 && dy !== 0) {
            dx *= 0.707;
            dy *= 0.707;
        }

        this.player.x += dx * this.player.speed * dt;
        this.player.y += dy * this.player.speed * dt;

        // Boundary checking
        const halfWidth = this.player.width / 2;
        const halfHeight = this.player.height / 2;

        this.player.x = Math.max(halfWidth, Math.min(this.canvas.width - halfWidth, this.player.x));
        this.player.y = Math.max(halfHeight, Math.min(this.canvas.height - halfHeight, this.player.y));

        // Update invincibility
        if (this.player.invincibleTime > 0) {
            this.player.invincibleTime -= dt;
        }

        // Shooting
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
                // Single shot
                this.bullets.push({
                    x: this.player.x,
                    y: this.player.y - 20,
                    width: bulletWidth,
                    height: bulletHeight,
                    vx: 0,
                    vy: -bulletSpeed,
                    damage: 1
                });
                break;

            case 2:
                // Double shot
                this.bullets.push({
                    x: this.player.x - 10,
                    y: this.player.y - 20,
                    width: bulletWidth,
                    height: bulletHeight,
                    vx: 0,
                    vy: -bulletSpeed,
                    damage: 1
                });
                this.bullets.push({
                    x: this.player.x + 10,
                    y: this.player.y - 20,
                    width: bulletWidth,
                    height: bulletHeight,
                    vx: 0,
                    vy: -bulletSpeed,
                    damage: 1
                });
                break;

            case 3:
            default:
                // 3-way shot
                this.bullets.push({
                    x: this.player.x,
                    y: this.player.y - 20,
                    width: bulletWidth,
                    height: bulletHeight,
                    vx: 0,
                    vy: -bulletSpeed,
                    damage: 1
                });
                this.bullets.push({
                    x: this.player.x - 10,
                    y: this.player.y - 20,
                    width: bulletWidth,
                    height: bulletHeight,
                    vx: -bulletSpeed * 0.3,
                    vy: -bulletSpeed * 0.9,
                    damage: 1
                });
                this.bullets.push({
                    x: this.player.x + 10,
                    y: this.player.y - 20,
                    width: bulletWidth,
                    height: bulletHeight,
                    vx: bulletSpeed * 0.3,
                    vy: -bulletSpeed * 0.9,
                    damage: 1
                });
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

            // Remove off-screen bullets
            if (bullet.y < -50 || bullet.y > this.canvas.height + 50 ||
                bullet.x < -50 || bullet.x > this.canvas.width + 50) {
                this.bullets.splice(i, 1);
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

            // Remove off-screen bullets
            if (bullet.y < -50 || bullet.y > this.canvas.height + 50 ||
                bullet.x < -50 || bullet.x > this.canvas.width + 50) {
                this.enemyBullets.splice(i, 1);
            }
        }
    }

    /**
     * Update enemies
     */
    updateEnemies(dt) {
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];

            // Move enemy based on pattern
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

            // Enemy shooting
            if (enemy.type === 'SHOOTER' || enemy.type === 'CHARGER') {
                enemy.shootTimer -= dt;
                if (enemy.shootTimer <= 0) {
                    this.enemyShoot(enemy);
                    enemy.shootTimer = enemy.shootInterval;
                }
            }

            // Remove off-screen enemies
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

        // Aim at player
        const dx = this.player.x - enemy.x;
        const dy = this.player.y - enemy.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        const bulletSpeed = 200;
        const vx = (dx / dist) * bulletSpeed;
        const vy = (dy / dist) * bulletSpeed;

        this.enemyBullets.push({
            x: enemy.x,
            y: enemy.y + enemy.height / 2,
            width: 6,
            height: 6,
            vx: vx,
            vy: vy,
            damage: 1
        });
    }

    /**
     * Update powerups
     */
    updatePowerups(dt) {
        for (let i = this.powerups.length - 1; i >= 0; i--) {
            const powerup = this.powerups[i];
            powerup.y += 100 * dt;

            // Remove off-screen powerups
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
                this.particles.splice(i, 1);
            }
        }
    }

    /**
     * Spawn enemies based on stage
     */
    spawnEnemies(dt) {
        if (this.enemiesSpawned >= this.enemiesToSpawn) {
            // Check if all enemies defeated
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

        // Configure based on type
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

        // Player invincibility check
        if (this.player.invincibleTime > 0) {
            // Still check bullets hitting enemies
            this.checkBulletEnemyCollisions();
            return;
        }

        // Player bullets vs enemies
        this.checkBulletEnemyCollisions();

        // Enemy bullets vs player
        this.checkEnemyBulletPlayerCollisions();

        // Player vs enemies
        this.checkPlayerEnemyCollisions();

        // Player vs powerups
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
                    this.bullets.splice(i, 1);

                    // Create hit particles
                    this.createParticles(enemy.x, enemy.y, '#ff0', 3);

                    if (enemy.health <= 0) {
                        // Enemy destroyed
                        this.score += enemy.scoreValue;

                        // Create explosion particles
                        this.createParticles(enemy.x, enemy.y, '#f80', 10);

                        // Chance to spawn powerup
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
                this.enemyBullets.splice(i, 1);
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
                // Destroy enemy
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

        // Create explosion particles
        this.createParticles(this.player.x, this.player.y, '#f00', 15);

        if (this.player.lives <= 0) {
            this.gameOver();
        }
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

    /**
     * Create particles
     */
    createParticles(x, y, color, count) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 100 + 50;

            this.particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                color: color,
                life: 0.5,
                size: Math.random() * 3 + 2
            });
        }
    }

    /**
     * Update stage progress
     */
    updateStage(dt) {
        // Stage progression handled in spawnEnemies
    }

    /**
     * Advance to next stage
     */
    nextStage() {
        this.stage++;
        if (this.stage > this.maxStages) {
            // Victory!
            this.gameOver();
            return;
        }

        this.initStage();

        // Brief invincibility on stage change
        if (this.player) {
            this.player.invincibleTime = 1;
        }
    }

    /**
     * Render the game
     */
    render() {
        // Clear canvas
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw stars
        this.renderStars();

        // Draw based on state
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
        this.ctx.font = 'bold 48px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('GALGAME', this.canvas.width / 2, 200);

        this.ctx.font = '24px Arial';
        this.ctx.fillText('Press ENTER or SPACE to Start', this.canvas.width / 2, 300);

        this.ctx.font = '18px Arial';
        this.ctx.fillText('Arrow Keys / WASD - Move', this.canvas.width / 2, 380);
        this.ctx.fillText('Space / Z - Shoot', this.canvas.width / 2, 410);
        this.ctx.fillText('ESC - Pause', this.canvas.width / 2, 440);

        this.ctx.fillStyle = '#ff0';
        this.ctx.fillText(`High Score: ${this.highScore}`, this.canvas.width / 2, 500);
    }

    /**
     * Render game elements
     */
    renderGame() {
        // Draw powerups
        this.renderPowerups();

        // Draw bullets
        this.renderBullets();

        // Draw enemy bullets
        this.renderEnemyBullets();

        // Draw enemies
        this.renderEnemies();

        // Draw player
        if (this.player && this.player.lives > 0) {
            this.renderPlayer();
        }

        // Draw particles
        this.renderParticles();

        // Draw HUD
        this.renderHUD();
    }

    /**
     * Render player
     */
    renderPlayer() {
        const { x, y, width, height, invincibleTime } = this.player;

        // Flash when invincible
        if (invincibleTime > 0 && Math.floor(invincibleTime * 10) % 2 === 0) {
            return;
        }

        this.ctx.save();
        this.ctx.translate(x, y);

        // Ship body
        this.ctx.fillStyle = '#0af';
        this.ctx.beginPath();
        this.ctx.moveTo(0, -height / 2);
        this.ctx.lineTo(-width / 2, height / 2);
        this.ctx.lineTo(0, height / 3);
        this.ctx.lineTo(width / 2, height / 2);
        this.ctx.closePath();
        this.ctx.fill();

        // Cockpit
        this.ctx.fillStyle = '#0ff';
        this.ctx.beginPath();
        this.ctx.arc(0, 0, 4, 0, Math.PI * 2);
        this.ctx.fill();

        // Engine glow
        this.ctx.fillStyle = '#ff0';
        this.ctx.beginPath();
        this.ctx.moveTo(-5, height / 2);
        this.ctx.lineTo(0, height / 2 + 8 + Math.random() * 4);
        this.ctx.lineTo(5, height / 2);
        this.ctx.closePath();
        this.ctx.fill();

        this.ctx.restore();
    }

    /**
     * Render enemies
     */
    renderEnemies() {
        for (const enemy of this.enemies) {
            this.ctx.save();
            this.ctx.translate(enemy.x, enemy.y);

            switch (enemy.type) {
                case 'BASIC':
                    this.ctx.fillStyle = '#f44';
                    this.ctx.beginPath();
                    this.ctx.moveTo(0, enemy.height / 2);
                    this.ctx.lineTo(-enemy.width / 2, -enemy.height / 2);
                    this.ctx.lineTo(enemy.width / 2, -enemy.height / 2);
                    this.ctx.closePath();
                    this.ctx.fill();
                    break;

                case 'SHOOTER':
                    this.ctx.fillStyle = '#a4f';
                    this.ctx.fillRect(-enemy.width / 2, -enemy.height / 2, enemy.width, enemy.height);
                    // Gun
                    this.ctx.fillStyle = '#f4f';
                    this.ctx.fillRect(-3, enemy.height / 2, 6, 8);
                    break;

                case 'CHARGER':
                    this.ctx.fillStyle = '#fa4';
                    this.ctx.beginPath();
                    this.ctx.arc(0, 0, enemy.width / 2, 0, Math.PI * 2);
                    this.ctx.fill();
                    // Spikes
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
     * Render player bullets
     */
    renderBullets() {
        this.ctx.fillStyle = '#0ff';
        for (const bullet of this.bullets) {
            this.ctx.fillRect(
                bullet.x - bullet.width / 2,
                bullet.y - bullet.height / 2,
                bullet.width,
                bullet.height
            );
        }
    }

    /**
     * Render enemy bullets
     */
    renderEnemyBullets() {
        this.ctx.fillStyle = '#f00';
        for (const bullet of this.enemyBullets) {
            this.ctx.beginPath();
            this.ctx.arc(bullet.x, bullet.y, bullet.width / 2, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }

    /**
     * Render powerups
     */
    renderPowerups() {
        for (const powerup of this.powerups) {
            this.ctx.save();
            this.ctx.translate(powerup.x, powerup.y);

            if (powerup.type === 'weapon') {
                this.ctx.fillStyle = '#0ff';
                this.ctx.font = 'bold 16px Arial';
                this.ctx.textAlign = 'center';
                this.ctx.textBaseline = 'middle';
                this.ctx.fillText('W', 0, 0);
            } else if (powerup.type === 'life') {
                this.ctx.fillStyle = '#f00';
                this.ctx.font = 'bold 16px Arial';
                this.ctx.textAlign = 'center';
                this.ctx.textBaseline = 'middle';
                this.ctx.fillText('+', 0, 0);
            }

            // Box border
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
     * Render HUD
     */
    renderHUD() {
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 20px Arial';
        this.ctx.textAlign = 'left';

        // Score
        this.ctx.fillText(`SCORE: ${this.score}`, 20, 30);

        // High Score
        this.ctx.fillStyle = '#ff0';
        this.ctx.fillText(`HI: ${this.highScore}`, 20, 55);

        // Stage
        this.ctx.fillStyle = '#fff';
        this.ctx.fillText(`STAGE ${this.stage}`, 20, 80);

        // Lives
        this.ctx.textAlign = 'right';
        this.ctx.fillText(`LIVES: ${this.player ? this.player.lives : 0}`, this.canvas.width - 20, 30);

        // Weapon Level
        this.ctx.fillText(`WEAPON: LV${this.player ? this.player.weaponLevel : 1}`, this.canvas.width - 20, 55);
    }

    /**
     * Render paused overlay
     */
    renderPaused() {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 48px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('PAUSED', this.canvas.width / 2, this.canvas.height / 2);

        this.ctx.font = '24px Arial';
        this.ctx.fillText('Press ESC to Resume', this.canvas.width / 2, this.canvas.height / 2 + 50);
    }

    /**
     * Render game over screen
     */
    renderGameOver() {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.fillStyle = this.stage > this.maxStages ? '#0f0' : '#f00';
        this.ctx.font = 'bold 48px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(this.stage > this.maxStages ? 'VICTORY!' : 'GAME OVER', this.canvas.width / 2, 200);

        this.ctx.fillStyle = '#fff';
        this.ctx.font = '32px Arial';
        this.ctx.fillText(`Final Score: ${this.score}`, this.canvas.width / 2, 280);

        this.ctx.font = '24px Arial';
        this.ctx.fillText(`Stage Reached: ${this.stage}`, this.canvas.width / 2, 330);

        if (this.score >= this.highScore && this.score > 0) {
            this.ctx.fillStyle = '#ff0';
            this.ctx.fillText('NEW HIGH SCORE!', this.canvas.width / 2, 380);
        }

        this.ctx.fillStyle = '#fff';
        this.ctx.fillText('Press ENTER or SPACE to Play Again', this.canvas.width / 2, 450);
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Game, GameState };
}

// Initialize game with HTML UI integration
document.addEventListener('DOMContentLoaded', () => {
    // Check if gameConfig is available from server
    if (window.gameConfig) {
        const canvasId = window.gameConfig.canvasId || 'gameCanvas';
        const game = new Game(canvasId);

        // Override game start to use server config
        const originalStart = game.startGame.bind(game);
        game.startGame = function() {
            // Set player name and difficulty from server
            this.playerName = window.gameConfig.playerName || 'PLAYER';
            this.difficulty = window.gameConfig.difficulty || 'normal';

            // Apply difficulty settings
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
                default: // normal
                    this.initialLives = 2;
                    this.enemySpeedMod = 1.0;
                    this.scoreMultiplier = 1.5;
            }

            // Hide start screen
            const startScreen = document.getElementById('startScreen');
            if (startScreen) startScreen.classList.add('hidden');

            // Call original start
            originalStart();

            // Set initial lives based on difficulty
            if (this.player) {
                this.player.lives = this.initialLives;
            }
        };

        // Override gameOver to show HTML overlay and submit score
        const originalGameOver = game.gameOver.bind(game);
        game.gameOver = async function() {
            originalGameOver();

            // Update HTML UI
            const gameOverScreen = document.getElementById('gameOverScreen');
            const finalScoreEl = document.getElementById('finalScore');

            if (gameOverScreen) gameOverScreen.classList.remove('hidden');
            if (finalScoreEl) finalScoreEl.textContent = this.score.toString().padStart(6, '0');

            // Submit score to server
            try {
                // Get CSRF token from cookie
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

        // Update HTML UI elements
        const originalRenderHUD = game.renderHUD.bind(game);
        game.renderHUD = function() {
            // Update HTML UI
            const scoreDisplay = document.getElementById('scoreDisplay');
            const livesDisplay = document.getElementById('livesDisplay');
            const stageDisplay = document.getElementById('stageDisplay');
            const weaponDisplay = document.getElementById('weaponDisplay');

            if (scoreDisplay) scoreDisplay.textContent = this.score.toString().padStart(6, '0');
            if (livesDisplay) livesDisplay.textContent = this.player ? this.player.lives : this.initialLives;
            if (stageDisplay) stageDisplay.textContent = this.stage;
            if (weaponDisplay) weaponDisplay.textContent = 'LV.' + (this.player ? this.player.weaponLevel : 1);
        };

        // Setup pause button
        const resumeBtn = document.getElementById('resumeBtn');
        if (resumeBtn) {
            resumeBtn.addEventListener('click', () => {
                game.resumeGame();
                document.getElementById('pauseScreen')?.classList.add('hidden');
            });
        }

        // Setup start button
        const startBtn = document.getElementById('startBtn');
        if (startBtn) {
            startBtn.addEventListener('click', () => game.startGame());
        }

        // Start render loop (game starts when button clicked)
        game.gameLoopRunning = true;
        requestAnimationFrame((time) => game.gameLoop(time));
    }
});
