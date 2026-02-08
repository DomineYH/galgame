/**
 * Visual Effects System
 * Handles particles, screen shake, flash effects, and score popups
 */

class Particle {
  constructor(x, y, vx, vy, color, size, life) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.size = size;
    this.life = life;
    this.maxLife = life;
    this.alpha = 1;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
    this.alpha = this.life / this.maxLife;
    return this.life > 0;
  }

  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size * this.alpha, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

class ExplosionEffect {
  constructor(x, y, size = 1) {
    this.x = x;
    this.y = y;
    this.size = size;
    this.particles = [];
    this.life = 0.5;
    this.maxLife = 0.5;

    // Create particles
    const particleCount = Math.floor(20 * size);
    for (let i = 0; i < particleCount; i++) {
      const angle = (Math.PI * 2 / particleCount) * i + Math.random() * 0.5;
      const speed = 100 + Math.random() * 200;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const colors = ['#ff6600', '#ffcc00', '#ff3300', '#ffff00'];
      const color = colors[Math.floor(Math.random() * colors.length)];
      this.particles.push(new Particle(x, y, vx, vy, color, 3 + Math.random() * 4, 0.3 + Math.random() * 0.2));
    }
  }

  update(dt) {
    this.life -= dt;
    this.particles = this.particles.filter(p => p.update(dt));
    return this.life > 0;
  }

  draw(ctx) {
    this.particles.forEach(p => p.draw(ctx));
  }
}

class ScorePopup {
  constructor(x, y, score, color = '#ffffff') {
    this.x = x;
    this.y = y;
    this.score = score;
    this.color = color;
    this.life = 1.0;
    this.maxLife = 1.0;
    this.vy = -50;
    this.alpha = 1;
    this.scale = 1;
  }

  update(dt) {
    this.y += this.vy * dt;
    this.life -= dt;
    this.alpha = this.life / this.maxLife;
    this.scale = 1 + (1 - this.alpha) * 0.5;
    return this.life > 0;
  }

  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.fillStyle = this.color;
    ctx.font = `bold ${16 * this.scale}px Arial`;
    ctx.textAlign = 'center';
    ctx.fillText(`+${this.score}`, this.x, this.y);
    ctx.restore();
  }
}

class FlashEffect {
  constructor(duration = 0.1, color = '#ffffff') {
    this.duration = duration;
    this.maxDuration = duration;
    this.color = color;
    this.alpha = 0;
  }

  update(dt) {
    this.duration -= dt;
    // Fade in and out
    if (this.duration > this.maxDuration * 0.5) {
      this.alpha = 1 - (this.duration / this.maxDuration);
    } else {
      this.alpha = this.duration / (this.maxDuration * 0.5);
    }
    return this.duration > 0;
  }

  draw(ctx, width, height) {
    ctx.save();
    ctx.globalAlpha = this.alpha * 0.5;
    ctx.fillStyle = this.color;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

class EffectsSystem {
  constructor() {
    this.particles = [];
    this.explosions = [];
    this.scorePopups = [];
    this.flashEffects = [];
    this.screenShake = {
      active: false,
      intensity: 0,
      duration: 0,
      offsetX: 0,
      offsetY: 0
    };
  }

  /**
   * Add explosion effect
   */
  addExplosion(x, y, size = 1) {
    this.explosions.push(new ExplosionEffect(x, y, size));
  }

  /**
   * Add score popup
   */
  addScorePopup(x, y, score, color) {
    this.scorePopups.push(new ScorePopup(x, y, score, color));
  }

  /**
   * Add flash effect
   */
  addFlash(duration = 0.1, color = '#ffffff') {
    this.flashEffects.push(new FlashEffect(duration, color));
  }

  /**
   * Trigger screen shake
   */
  shakeScreen(intensity = 5, duration = 0.2) {
    this.screenShake.active = true;
    this.screenShake.intensity = intensity;
    this.screenShake.duration = duration;
  }

  /**
   * Update all effects
   */
  update(dt) {
    // Update explosions
    this.explosions = this.explosions.filter(e => e.update(dt));

    // Update score popups
    this.scorePopups = this.scorePopups.filter(p => p.update(dt));

    // Update flash effects
    this.flashEffects = this.flashEffects.filter(f => f.update(dt));

    // Update screen shake
    if (this.screenShake.active) {
      this.screenShake.duration -= dt;
      if (this.screenShake.duration <= 0) {
        this.screenShake.active = false;
        this.screenShake.offsetX = 0;
        this.screenShake.offsetY = 0;
      } else {
        this.screenShake.offsetX = (Math.random() - 0.5) * this.screenShake.intensity;
        this.screenShake.offsetY = (Math.random() - 0.5) * this.screenShake.intensity;
      }
    }
  }

  /**
   * Draw all effects
   */
  draw(ctx) {
    // Draw explosions
    this.explosions.forEach(e => e.draw(ctx));

    // Draw score popups
    this.scorePopups.forEach(p => p.draw(ctx));
  }

  /**
   * Draw flash effects (should be drawn last, on top of everything)
   */
  drawFlash(ctx, width, height) {
    this.flashEffects.forEach(f => f.draw(ctx, width, height));
  }

  /**
   * Get screen shake offset
   */
  getShakeOffset() {
    return {
      x: this.screenShake.offsetX,
      y: this.screenShake.offsetY
    };
  }

  /**
   * Clear all effects
   */
  clear() {
    this.particles = [];
    this.explosions = [];
    this.scorePopups = [];
    this.flashEffects = [];
    this.screenShake.active = false;
  }
}

// Export singleton instance
const effectsSystem = new EffectsSystem();
