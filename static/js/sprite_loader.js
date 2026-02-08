/**
 * Sprite Loader
 * Handles loading and caching of sprite assets
 */

class SpriteLoader {
  constructor() {
    this.sprites = new Map();
    this.loaded = false;
    this.loadingPromises = new Map();
  }

  /**
   * Load sprite data from JSON
   */
  async loadSpriteData() {
    try {
      const response = await fetch('/static/sprites/sprite_data.json');
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Failed to load sprite data:', error);
      return {};
    }
  }

  /**
   * Load a single sprite
   */
  async loadSprite(name, spriteData) {
    if (this.sprites.has(name)) {
      return this.sprites.get(name);
    }

    if (this.loadingPromises.has(name)) {
      return this.loadingPromises.get(name);
    }

    const promise = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const sprite = {
          image: img,
          width: spriteData.width,
          height: spriteData.height,
          frames: spriteData.frames,
          origin: spriteData.origin || { x: spriteData.width / 2, y: spriteData.height / 2 }
        };
        this.sprites.set(name, sprite);
        resolve(sprite);
      };
      img.onerror = () => {
        console.error(`Failed to load sprite: ${name}`);
        reject(new Error(`Failed to load sprite: ${name}`));
      };
      img.src = `/static/sprites/${spriteData.file}`;
    });

    this.loadingPromises.set(name, promise);
    return promise;
  }

  /**
   * Load all sprites
   */
  async loadAll() {
    if (this.loaded) return true;

    try {
      const spriteData = await this.loadSpriteData();
      const loadPromises = Object.entries(spriteData).map(([name, data]) =>
        this.loadSprite(name, data)
      );

      await Promise.all(loadPromises);
      this.loaded = true;
      return true;
    } catch (error) {
      console.error('Failed to load sprites:', error);
      return false;
    }
  }

  /**
   * Get a sprite by name
   */
  get(name) {
    return this.sprites.get(name);
  }

  /**
   * Draw a sprite on canvas
   */
  draw(ctx, name, x, y, frame = 0, scale = 1, rotation = 0, alpha = 1) {
    const sprite = this.sprites.get(name);
    if (!sprite) {
      console.warn(`Sprite not found: ${name}`);
      return;
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(scale, scale);

    const frameWidth = sprite.width / sprite.frames;
    const frameX = frame * frameWidth;

    ctx.drawImage(
      sprite.image,
      frameX, 0, frameWidth, sprite.height,
      -sprite.origin.x, -sprite.origin.y, frameWidth, sprite.height
    );

    ctx.restore();
  }

  /**
   * Create a canvas-based sprite from code (fallback)
   */
  createCanvasSprite(name, drawFn, width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, width, height);

    const sprite = {
      image: canvas,
      width: width,
      height: height,
      frames: 1,
      origin: { x: width / 2, y: height / 2 }
    };

    this.sprites.set(name, sprite);
    return sprite;
  }

  /**
   * Create fallback sprites if loading fails
   */
  createFallbackSprites() {
    // Player
    this.createCanvasSprite('player', (ctx, w, h) => {
      ctx.fillStyle = '#00ff00';
      ctx.beginPath();
      ctx.moveTo(w/2, 0);
      ctx.lineTo(w, h);
      ctx.lineTo(w/2, h*0.75);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
    }, 48, 48);

    // Enemy
    this.createCanvasSprite('enemy', (ctx, w, h) => {
      ctx.fillStyle = '#ff0000';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffff00';
      ctx.beginPath();
      ctx.arc(w/2, h/2, 4, 0, Math.PI * 2);
      ctx.fill();
    }, 32, 32);

    // Boss
    this.createCanvasSprite('boss', (ctx, w, h) => {
      ctx.fillStyle = '#9900ff';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ff00ff';
      ctx.beginPath();
      ctx.arc(w/2, h/2, 12, 0, Math.PI * 2);
      ctx.fill();
    }, 96, 96);

    // Projectile
    this.createCanvasSprite('projectile', (ctx, w, h) => {
      ctx.fillStyle = '#00ffff';
      ctx.fillRect(0, 0, w, h);
    }, 8, 16);

    // Enemy projectile
    this.createCanvasSprite('enemy_projectile', (ctx, w, h) => {
      ctx.fillStyle = '#ff6600';
      ctx.fillRect(0, 0, w, h);
    }, 8, 16);

    // Powerup
    this.createCanvasSprite('powerup', (ctx, w, h) => {
      ctx.fillStyle = '#00ffff';
      ctx.beginPath();
      ctx.arc(w/2, h/2, w/2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(w/2, h/2, w/4, 0, Math.PI * 2);
      ctx.fill();
    }, 24, 24);

    // Explosion
    this.createCanvasSprite('explosion', (ctx, w, h) => {
      ctx.fillStyle = '#ff6600';
      ctx.beginPath();
      ctx.arc(w/2, h/2, w/2, 0, Math.PI * 2);
      ctx.fill();
    }, 48, 48);
  }
}

// Export singleton instance
const spriteLoader = new SpriteLoader();
