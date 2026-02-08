/**
 * Renderer Module
 * Handles all rendering operations for the game
 */

class Renderer {
    constructor(game) {
        this.game = game;
        this.ctx = game.ctx;
        this.canvas = game.canvas;
    }

    /**
     * Clear the canvas
     * @param {string} color - Background color (default: black)
     */
    clear(color = '#000') {
        this.ctx.fillStyle = color;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    /**
     * Draw background stars with parallax effect
     * @param {Array} stars - Array of star objects
     */
    drawStars(stars) {
        for (const star of stars) {
            this.ctx.fillStyle = `rgba(255, 255, 255, ${star.brightness})`;
            this.ctx.beginPath();
            this.ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }

    /**
     * Draw player ship
     * @param {Object} player - Player object
     */
    drawPlayer(player) {
        if (!player || player.lives <= 0) return;

        const { x, y, width, height, invincibleTime } = player;

        // Flash when invincible
        if (invincibleTime > 0 && Math.floor(invincibleTime * 10) % 2 === 0) {
            return;
        }

        this.ctx.save();
        this.ctx.translate(x, y);

        // Ship body - main hull
        this.ctx.fillStyle = '#0af';
        this.ctx.beginPath();
        this.ctx.moveTo(0, -height / 2);
        this.ctx.lineTo(-width / 2, height / 2);
        this.ctx.lineTo(0, height / 3);
        this.ctx.lineTo(width / 2, height / 2);
        this.ctx.closePath();
        this.ctx.fill();

        // Ship outline
        this.ctx.strokeStyle = '#0ff';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();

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

        // Wing details based on weapon level
        this.ctx.strokeStyle = '#08a';
        this.ctx.lineWidth = 1;
        if (player.weaponLevel >= 2) {
            // Wing pods for level 2+
            this.ctx.fillStyle = '#08a';
            this.ctx.fillRect(-width / 2 - 5, 0, 5, 10);
            this.ctx.fillRect(width / 2, 0, 5, 10);
        }
        if (player.weaponLevel >= 3) {
            // Additional detail for level 3
            this.ctx.fillStyle = '#0cf';
            this.ctx.fillRect(-width / 2 - 8, 5, 4, 8);
            this.ctx.fillRect(width / 2 + 4, 5, 4, 8);
        }

        this.ctx.restore();
    }

    /**
     * Draw enemy based on type
     * @param {Object} enemy - Enemy object
     */
    drawEnemy(enemy) {
        this.ctx.save();
        this.ctx.translate(enemy.x, enemy.y);

        switch (enemy.type) {
            case 'BASIC':
                this.drawBasicEnemy(enemy);
                break;
            case 'SHOOTER':
                this.drawShooterEnemy(enemy);
                break;
            case 'CHARGER':
                this.drawChargerEnemy(enemy);
                break;
            default:
                this.drawBasicEnemy(enemy);
        }

        this.ctx.restore();
    }

    /**
     * Draw basic enemy (triangle)
     * @param {Object} enemy - Enemy object
     */
    drawBasicEnemy(enemy) {
        const { width, height, color } = enemy;

        // Main body
        this.ctx.fillStyle = color || '#f44';
        this.ctx.beginPath();
        this.ctx.moveTo(0, height / 2);
        this.ctx.lineTo(-width / 2, -height / 2);
        this.ctx.lineTo(width / 2, -height / 2);
        this.ctx.closePath();
        this.ctx.fill();

        // Outline
        this.ctx.strokeStyle = '#f88';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();

        // Eye
        this.ctx.fillStyle = '#fff';
        this.ctx.beginPath();
        this.ctx.arc(0, -5, 4, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = '#000';
        this.ctx.beginPath();
        this.ctx.arc(0, -5, 2, 0, Math.PI * 2);
        this.ctx.fill();
    }

    /**
     * Draw shooter enemy (rectangle with gun)
     * @param {Object} enemy - Enemy object
     */
    drawShooterEnemy(enemy) {
        const { width, height, color } = enemy;

        // Main body
        this.ctx.fillStyle = color || '#a4f';
        this.ctx.fillRect(-width / 2, -height / 2, width, height);

        // Outline
        this.ctx.strokeStyle = '#c8f';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(-width / 2, -height / 2, width, height);

        // Gun
        this.ctx.fillStyle = '#f4f';
        this.ctx.fillRect(-3, height / 2, 6, 8);

        // Details
        this.ctx.fillStyle = '#82c';
        this.ctx.fillRect(-width / 2 + 3, -height / 2 + 3, 6, 6);
        this.ctx.fillRect(width / 2 - 9, -height / 2 + 3, 6, 6);

        // Health indicator
        if (enemy.health > 1) {
            this.ctx.fillStyle = '#ff0';
            for (let i = 0; i < enemy.health; i++) {
                this.ctx.fillRect(-width / 2 + 3 + i * 8, -height / 2 - 5, 5, 3);
            }
        }
    }

    /**
     * Draw charger enemy (spiky circle)
     * @param {Object} enemy - Enemy object
     */
    drawChargerEnemy(enemy) {
        const { width, height, color } = enemy;

        // Main body
        this.ctx.fillStyle = color || '#fa4';
        this.ctx.beginPath();
        this.ctx.arc(0, 0, width / 2, 0, Math.PI * 2);
        this.ctx.fill();

        // Outline
        this.ctx.strokeStyle = '#fc8';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.arc(0, 0, width / 2, 0, Math.PI * 2);
        this.ctx.stroke();

        // Spikes
        for (let i = 0; i < 4; i++) {
            this.ctx.save();
            this.ctx.rotate(i * Math.PI / 2);

            this.ctx.fillStyle = '#ff4';
            this.ctx.beginPath();
            this.ctx.moveTo(-3, width / 2);
            this.ctx.lineTo(0, width / 2 + 8);
            this.ctx.lineTo(3, width / 2);
            this.ctx.closePath();
            this.ctx.fill();

            this.ctx.restore();
        }

        // Core
        this.ctx.fillStyle = '#fff';
        this.ctx.beginPath();
        this.ctx.arc(0, 0, 5, 0, Math.PI * 2);
        this.ctx.fill();

        // Pulsing effect
        const pulse = Math.sin(Date.now() / 100) * 0.2 + 0.8;
        this.ctx.fillStyle = `rgba(255, 200, 100, ${pulse * 0.3})`;
        this.ctx.beginPath();
        this.ctx.arc(0, 0, width / 2 + 2, 0, Math.PI * 2);
        this.ctx.fill();

        // Health indicator
        if (enemy.health > 1) {
            this.ctx.fillStyle = '#ff0';
            for (let i = 0; i < enemy.health; i++) {
                this.ctx.fillRect(-10 + i * 8, -height / 2 - 8, 6, 4);
            }
        }
    }

    /**
     * Draw player bullets
     * @param {Array} bullets - Array of player bullets
     */
    drawPlayerBullets(bullets) {
        for (const bullet of bullets) {
            // Glow effect
            this.ctx.shadowColor = '#0ff';
            this.ctx.shadowBlur = 8;

            this.ctx.fillStyle = '#0ff';
            this.ctx.fillRect(
                bullet.x - bullet.width / 2,
                bullet.y - bullet.height / 2,
                bullet.width,
                bullet.height
            );

            // Inner bright core
            this.ctx.fillStyle = '#fff';
            this.ctx.fillRect(
                bullet.x - bullet.width / 4,
                bullet.y - bullet.height / 2,
                bullet.width / 2,
                bullet.height
            );
        }

        this.ctx.shadowBlur = 0;
    }

    /**
     * Draw enemy bullets
     * @param {Array} bullets - Array of enemy bullets
     */
    drawEnemyBullets(bullets) {
        for (const bullet of bullets) {
            const color = bullet.color || '#f44';

            // Glow effect
            this.ctx.shadowColor = color;
            this.ctx.shadowBlur = 5;

            this.ctx.fillStyle = color;
            this.ctx.beginPath();
            this.ctx.arc(bullet.x, bullet.y, bullet.width / 2, 0, Math.PI * 2);
            this.ctx.fill();

            // Inner bright core
            this.ctx.fillStyle = '#fff';
            this.ctx.beginPath();
            this.ctx.arc(bullet.x, bullet.y, bullet.width / 4, 0, Math.PI * 2);
            this.ctx.fill();
        }

        this.ctx.shadowBlur = 0;
    }

    /**
     * Draw powerups
     * @param {Array} powerups - Array of powerup objects
     */
    drawPowerups(powerups) {
        const time = Date.now() / 200;

        for (const powerup of powerups) {
            this.ctx.save();
            this.ctx.translate(powerup.x, powerup.y);

            // Pulsing glow
            const pulse = Math.sin(time) * 0.2 + 0.8;
            const color = powerup.type === 'weapon' ? '#0ff' : '#f00';

            this.ctx.shadowColor = color;
            this.ctx.shadowBlur = 10 * pulse;

            // Background box
            this.ctx.fillStyle = `rgba(0, 0, 0, 0.5)`;
            this.ctx.fillRect(-10, -10, 20, 20);

            // Border
            this.ctx.strokeStyle = color;
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(-10, -10, 20, 20);

            // Icon
            this.ctx.fillStyle = color;
            this.ctx.font = 'bold 14px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(powerup.type === 'weapon' ? 'W' : '+', 0, 0);

            this.ctx.restore();
        }

        this.ctx.shadowBlur = 0;
    }

    /**
     * Draw particles
     * @param {Array} particles - Array of particle objects
     */
    drawParticles(particles) {
        for (const particle of particles) {
            this.ctx.globalAlpha = Math.min(1, particle.life * 2);
            this.ctx.fillStyle = particle.color;

            if (particle.size <= 3) {
                this.ctx.fillRect(
                    particle.x - particle.size / 2,
                    particle.y - particle.size / 2,
                    particle.size,
                    particle.size
                );
            } else {
                this.ctx.beginPath();
                this.ctx.arc(particle.x, particle.y, particle.size / 2, 0, Math.PI * 2);
                this.ctx.fill();
            }
        }

        this.ctx.globalAlpha = 1;
    }

    /**
     * Draw explosion effect
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {string} color - Explosion color
     * @param {number} size - Explosion size
     * @param {number} progress - 0 to 1
     */
    drawExplosion(x, y, color, size, progress) {
        this.ctx.save();
        this.ctx.translate(x, y);

        const scale = progress * 2;
        const alpha = 1 - progress;

        this.ctx.globalAlpha = alpha;

        // Outer ring
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.arc(0, 0, size * scale, 0, Math.PI * 2);
        this.ctx.stroke();

        // Inner circle
        this.ctx.fillStyle = '#ff0';
        this.ctx.beginPath();
        this.ctx.arc(0, 0, size * scale * 0.5, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.restore();
        this.ctx.globalAlpha = 1;
    }

    /**
     * Draw HUD (Heads Up Display)
     * @param {Object} gameState - Current game state
     */
    drawHUD(gameState) {
        const { score, highScore, stage, player } = gameState;

        this.ctx.save();

        // Score
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 20px monospace';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(`SCORE: ${score.toString().padStart(6, '0')}`, 20, 30);

        // High Score
        this.ctx.fillStyle = '#ff0';
        this.ctx.fillText(`HI: ${highScore.toString().padStart(6, '0')}`, 20, 55);

        // Stage
        this.ctx.fillStyle = '#fff';
        this.ctx.fillText(`STAGE ${stage}`, 20, 80);

        // Right side info
        this.ctx.textAlign = 'right';

        // Lives
        this.ctx.fillStyle = '#fff';
        this.ctx.fillText(`LIVES: ${player ? player.lives : 0}`, this.canvas.width - 20, 30);

        // Weapon Level
        const weaponText = ['I', 'II', 'III'][player ? Math.min(player.weaponLevel - 1, 2) : 0];
        this.ctx.fillText(`WEAPON: ${weaponText}`, this.canvas.width - 20, 55);

        // Difficulty indicator
        if (gameState.difficulty) {
            this.ctx.fillStyle = gameState.difficulty === 'easy' ? '#0f0' :
                               gameState.difficulty === 'hard' ? '#f00' : '#ff0';
            this.ctx.fillText(gameState.difficulty.toUpperCase(), this.canvas.width - 20, 80);
        }

        this.ctx.restore();
    }

    /**
     * Draw menu screen
     * @param {Object} gameState - Current game state
     */
    drawMenu(gameState) {
        this.clear();

        // Draw animated background
        if (gameState.stars) {
            this.drawStars(gameState.stars);
        }

        this.ctx.save();

        // Title
        this.ctx.fillStyle = '#0ff';
        this.ctx.font = 'bold 64px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.shadowColor = '#0ff';
        this.ctx.shadowBlur = 20;
        this.ctx.fillText('GALGAME', this.canvas.width / 2, 180);
        this.ctx.shadowBlur = 0;

        // Subtitle
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '24px Arial';
        this.ctx.fillText('A Vertical Shooter', this.canvas.width / 2, 220);

        // Start prompt
        const pulse = Math.sin(Date.now() / 300) * 0.3 + 0.7;
        this.ctx.fillStyle = `rgba(255, 255, 255, ${pulse})`;
        this.ctx.font = '28px Arial';
        this.ctx.fillText('Press ENTER or SPACE to Start', this.canvas.width / 2, 320);

        // Controls info
        this.ctx.fillStyle = '#888';
        this.ctx.font = '18px Arial';
        this.ctx.fillText('Arrow Keys / WASD - Move', this.canvas.width / 2, 400);
        this.ctx.fillText('Space / Z - Shoot', this.canvas.width / 2, 430);
        this.ctx.fillText('ESC - Pause', this.canvas.width / 2, 460);

        // High Score
        this.ctx.fillStyle = '#ff0';
        this.ctx.font = 'bold 24px Arial';
        this.ctx.fillText(`High Score: ${gameState.highScore || 0}`, this.canvas.width / 2, 520);

        this.ctx.restore();
    }

    /**
     * Draw pause overlay
     */
    drawPauseOverlay() {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.save();

        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 48px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.shadowColor = '#fff';
        this.ctx.shadowBlur = 10;
        this.ctx.fillText('PAUSED', this.canvas.width / 2, this.canvas.height / 2);
        this.ctx.shadowBlur = 0;

        this.ctx.font = '24px Arial';
        this.ctx.fillText('Press ESC to Resume', this.canvas.width / 2, this.canvas.height / 2 + 60);

        this.ctx.restore();
    }

    /**
     * Draw game over screen
     * @param {Object} gameState - Current game state
     */
    drawGameOver(gameState) {
        const { score, highScore, stage, maxStages } = gameState;

        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.save();

        // Victory or Game Over
        const isVictory = stage > maxStages;
        this.ctx.fillStyle = isVictory ? '#0f0' : '#f00';
        this.ctx.font = 'bold 48px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.shadowColor = this.ctx.fillStyle;
        this.ctx.shadowBlur = 20;
        this.ctx.fillText(isVictory ? 'VICTORY!' : 'GAME OVER', this.canvas.width / 2, 180);
        this.ctx.shadowBlur = 0;

        // Final Score
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 36px Arial';
        this.ctx.fillText(`Score: ${score}`, this.canvas.width / 2, 260);

        // Stage Reached
        this.ctx.font = '24px Arial';
        this.ctx.fillStyle = '#888';
        this.ctx.fillText(`Stage: ${stage} / ${maxStages}`, this.canvas.width / 2, 310);

        // New High Score
        if (score >= highScore && score > 0) {
            this.ctx.fillStyle = '#ff0';
            this.ctx.font = 'bold 28px Arial';
            this.ctx.fillText('NEW HIGH SCORE!', this.canvas.width / 2, 380);
        }

        // Restart prompt
        const pulse = Math.sin(Date.now() / 300) * 0.3 + 0.7;
        this.ctx.fillStyle = `rgba(255, 255, 255, ${pulse})`;
        this.ctx.font = '20px Arial';
        this.ctx.fillText('Press ENTER or SPACE to Play Again', this.canvas.width / 2, 450);

        this.ctx.restore();
    }

    /**
     * Draw stage transition
     * @param {number} stage - Current stage
     * @param {number} progress - 0 to 1
     */
    drawStageTransition(stage, progress) {
        this.ctx.fillStyle = `rgba(0, 0, 0, ${1 - progress})`;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.save();

        const alpha = progress;
        this.ctx.globalAlpha = alpha;

        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 48px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(`STAGE ${stage}`, this.canvas.width / 2, this.canvas.height / 2);

        this.ctx.restore();
    }

    /**
     * Draw screen shake effect
     * @param {number} intensity - Shake intensity
     */
    applyScreenShake(intensity) {
        if (intensity <= 0) return;

        const dx = (Math.random() - 0.5) * intensity * 2;
        const dy = (Math.random() - 0.5) * intensity * 2;

        this.ctx.save();
        this.ctx.translate(dx, dy);
    }

    /**
     * Complete frame render
     * @param {Object} gameState - Current game state
     */
    render(gameState) {
        // Clear canvas
        this.clear();

        // Draw background
        if (gameState.stars) {
            this.drawStars(gameState.stars);
        }

        // Draw game elements
        if (gameState.powerups) this.drawPowerups(gameState.powerups);
        if (gameState.playerBullets) this.drawPlayerBullets(gameState.playerBullets);
        if (gameState.enemyBullets) this.drawEnemyBullets(gameState.enemyBullets);
        if (gameState.enemies) {
            for (const enemy of gameState.enemies) {
                this.drawEnemy(enemy);
            }
        }
        if (gameState.player) this.drawPlayer(gameState.player);
        if (gameState.particles) this.drawParticles(gameState.particles);

        // Draw HUD
        this.drawHUD(gameState);

        // Draw overlays based on state
        switch (gameState.state) {
            case 'PAUSED':
                this.drawPauseOverlay();
                break;
            case 'GAME_OVER':
                this.drawGameOver(gameState);
                break;
            case 'MENU':
                this.drawMenu(gameState);
                break;
        }
    }

    /**
     * Draw text with outline
     * @param {string} text - Text to draw
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {string} fillColor - Fill color
     * @param {string} outlineColor - Outline color
     * @param {string} font - Font specification
     */
    drawTextWithOutline(text, x, y, fillColor, outlineColor, font = '20px Arial') {
        this.ctx.font = font;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';

        // Draw outline
        this.ctx.strokeStyle = outlineColor;
        this.ctx.lineWidth = 3;
        this.ctx.strokeText(text, x, y);

        // Draw fill
        this.ctx.fillStyle = fillColor;
        this.ctx.fillText(text, x, y);
    }

    /**
     * Draw health bar
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {number} width - Bar width
     * @param {number} height - Bar height
     * @param {number} current - Current health
     * @param {number} max - Maximum health
     * @param {string} color - Bar color
     */
    drawHealthBar(x, y, width, height, current, max, color = '#0f0') {
        // Background
        this.ctx.fillStyle = '#300';
        this.ctx.fillRect(x - width / 2, y, width, height);

        // Health bar
        const healthWidth = (current / max) * width;
        this.ctx.fillStyle = color;
        this.ctx.fillRect(x - width / 2, y, healthWidth, height);

        // Border
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(x - width / 2, y, width, height);
    }

    /**
     * Draw combo counter
     * @param {number} combo - Combo count
     * @param {number} x - X position
     * @param {number} y - Y position
     */
    drawCombo(combo, x, y) {
        if (combo < 2) return;

        const scale = Math.min(2, 1 + combo * 0.1);
        const alpha = Math.min(1, combo / 10);

        this.ctx.save();
        this.ctx.translate(x, y);
        this.ctx.scale(scale, scale);
        this.ctx.globalAlpha = alpha;

        this.ctx.fillStyle = '#ff0';
        this.ctx.font = 'bold 24px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(`${combo} COMBO!`, 0, 0);

        this.ctx.restore();
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Renderer };
}
