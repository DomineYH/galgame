# Sprite Asset Documentation

## Overview
This directory contains all sprite assets for the galgame project. Sprites are stored as SVG files for scalability and ease of modification.

## Sprite Specifications

### Player Ship (player.png)
- **Size**: 48x48 pixels
- **Origin**: Center (24, 24)
- **Description**: Green triangular ship with yellow cockpit
- **Usage**: Player-controlled character
- **Colors**:
  - Primary: #00ff00 (green)
  - Cockpit: #ffff00 (yellow)
  - Detail: #00cc00 (darker green)

### Enemy Ship (enemy.png)
- **Size**: 32x32 pixels
- **Origin**: Center (16, 16)
- **Description**: Red cross-shaped enemy with yellow center
- **Usage**: Basic enemy type
- **Colors**:
  - Primary: #ff0000 (red)
  - Center: #ffff00 (yellow)

### Boss Ship (boss.png)
- **Size**: 96x96 pixels
- **Origin**: Center (48, 48)
- **Description**: Large purple boss ship with pink core
- **Usage**: Stage boss enemy
- **Colors**:
  - Primary: #9900ff (purple)
  - Core: #ff00ff (magenta)
  - Detail: #cc00cc (darker purple)

### Projectile (projectile.png)
- **Size**: 8x16 pixels
- **Origin**: Center (4, 8)
- **Description**: Cyan vertical energy bolt
- **Usage**: Player-fired projectiles
- **Colors**:
  - Primary: #00ffff (cyan)
  - Center: #ffffff (white)

### Enemy Projectile (enemy_projectile.png)
- **Size**: 8x16 pixels
- **Origin**: Center (4, 8)
- **Description**: Orange vertical energy bolt
- **Usage**: Enemy-fired projectiles
- **Colors**:
  - Primary: #ff6600 (orange)
  - Center: #ffcc00 (yellow-orange)

### Power-up (powerup.png)
- **Size**: 24x24 pixels
- **Origin**: Center (12, 12)
- **Description**: Cyan cross power-up icon
- **Usage**: Collectible power-ups
- **Colors**:
  - Primary: #00ffff (cyan)
  - Center: #ffffff (white)

### Explosion (explosion.png)
- **Size**: 48x48 pixels
- **Origin**: Center (24, 24)
- **Description**: Orange/yellow explosion burst
- **Usage**: Explosion effect
- **Colors**:
  - Primary: #ff6600 (orange)
  - Secondary: #ffcc00 (yellow)
  - Core: #ffffff (white)
  - Details: #ff3300 (red-orange)

## Loading System

Sprites are loaded using the `sprite_loader.js` utility:

```javascript
// Load all sprites
await spriteLoader.loadAll();

// Draw a sprite
spriteLoader.draw(ctx, 'player', x, y, frame, scale, rotation, alpha);
```

## Fallback Sprites

If sprite loading fails, the game automatically creates fallback canvas-based sprites with similar colors and shapes.

## Adding New Sprites

1. Create SVG file in this directory
2. Add entry to `sprite_data.json`
3. Use `sprite_loader.draw()` to render in game

## Sprite Data Format

```json
{
  "sprite_name": {
    "file": "filename.png",
    "width": 48,
    "height": 48,
    "frames": 1,
    "origin": {"x": 24, "y": 24}
  }
}
```

## Notes

- All sprites use SVG format for easy scaling
- Origin points are used for rotation and positioning
- Frame support exists for animated sprites (currently unused)
- Colors chosen for high contrast on dark backgrounds
