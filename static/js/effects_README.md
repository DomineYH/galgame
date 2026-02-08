# Visual Effects System Documentation

## Overview
The effects system handles particle effects, screen shake, flash effects, and score popups for the game.

## Components

### Particle System
Basic particle class for creating visual effects.

**Properties:**
- `x, y`: Position
- `vx, vy`: Velocity
- `color`: Color string
- `size`: Particle radius
- `life`: Remaining lifetime
- `alpha`: Opacity (calculated from life)

**Usage:**
```javascript
const particle = new Particle(x, y, vx, vy, color, size, life);
```

### Explosion Effect
Creates an explosion with multiple particles spreading outward.

**Parameters:**
- `x, y`: Center position
- `size`: Scale multiplier (default: 1)

**Usage:**
```javascript
effectsSystem.addExplosion(x, y, size);
```

**Example:**
```javascript
// Small explosion
effectsSystem.addExplosion(enemy.x, enemy.y, 0.8);

// Large explosion
effectsSystem.addExplosion(boss.x, boss.y, 2);
```

### Score Popup
Creates floating text showing points earned.

**Parameters:**
- `x, y`: Position
- `score`: Score value to display
- `color`: Text color (default: '#ffffff')

**Usage:**
```javascript
effectsSystem.addScorePopup(x, y, score, color);
```

**Example:**
```javascript
effectsSystem.addScorePopup(enemy.x, enemy.y, 100, '#00ff00');
```

### Flash Effect
Creates a full-screen flash of color.

**Parameters:**
- `duration`: Flash duration in seconds (default: 0.1)
- `color`: Flash color (default: '#ffffff')

**Usage:**
```javascript
effectsSystem.addFlash(duration, color);
```

**Example:**
```javascript
// Quick red flash for damage
effectsSystem.addFlash(0.2, '#ff0000');

// Longer green flash for stage complete
effectsSystem.addFlash(0.5, '#00ff00');
```

### Screen Shake
Shakes the screen for dramatic effect.

**Parameters:**
- `intensity`: Shake magnitude in pixels (default: 5)
- `duration`: Shake duration in seconds (default: 0.2)

**Usage:**
```javascript
effectsSystem.shakeScreen(intensity, duration);
```

**Example:**
```javascript
// Light shake
effectsSystem.shakeScreen(5, 0.2);

// Heavy shake for boss explosion
effectsSystem.shakeScreen(20, 0.5);
```

## Integration

### Updating Effects
Call in your game loop:

```javascript
effectsSystem.update(dt);
```

### Drawing Effects
Call after drawing game objects but before UI:

```javascript
effectsSystem.draw(ctx);
```

### Drawing Flash Effects
Call last, on top of everything:

```javascript
effectsSystem.drawFlash(ctx, width, height);
```

### Applying Screen Shake
Get shake offset and apply to canvas:

```javascript
const shake = effectsSystem.getShakeOffset();
ctx.save();
ctx.translate(shake.x, shake.y);
// Draw game objects
ctx.restore();
```

## Effect Stacking

Multiple effects can be active simultaneously:
- Multiple explosions
- Multiple score popups
- Multiple flash effects (will blend)
- Single screen shake (newest replaces)

## Performance Considerations

- Particles are automatically cleaned up when their lifetime expires
- Explosion particles use simple circle rendering for performance
- Flash effects use full-screen rectangles (keep duration short)
- Screen shake uses canvas translation (minimal overhead)

## Color Palette

Recommended colors for different effects:

**Damage:**
- Flash: '#ff0000' (red)
- Particles: '#ff6600', '#ffcc00' (orange/yellow)

**Success:**
- Flash: '#00ff00' (green)
- Score: '#00ffff' (cyan)

**Power-up:**
- Flash: '#00ffff' (cyan)
- Score: '#ffffff' (white)

**Boss:**
- Flash: '#ff00ff' (magenta)
- Particles: '#9900ff', '#ff00ff' (purple/magenta)

## Extension

To add custom effects, extend the `EffectsSystem` class:

```javascript
class CustomEffect {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.life = 1.0;
    }

    update(dt) {
        this.life -= dt;
        return this.life > 0;
    }

    draw(ctx) {
        // Custom rendering
    }
}

// Add to EffectsSystem
customEffect(x, y) {
    this.customEffects.push(new CustomEffect(x, y));
}
```
