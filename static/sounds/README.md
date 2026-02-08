# Sound System Documentation

## Overview
The sound system uses the Web Audio API to generate retro-style sound effects programmatically. No external audio files are required.

## Sound Effects

### shoot
- **Type**: Oscillator sweep
- **Waveform**: Square wave
- **Frequency**: 800Hz → 200Hz
- **Duration**: 0.1 seconds
- **Usage**: Player firing projectiles

### explosion
- **Type**: White noise burst
- **Duration**: 0.3 seconds
- **Usage**: Enemy destruction, player death

### powerup
- **Type**: Oscillator sweep
- **Waveform**: Sine wave
- **Frequency**: 400Hz → 800Hz
- **Duration**: 0.2 seconds
- **Usage**: Collecting power-ups

### boss
- **Type**: Oscillator sweep
- **Waveform**: Sawtooth wave
- **Frequency**: 100Hz → 50Hz
- **Duration**: 0.5 seconds
- **Usage**: Boss appearance

### gameover
- **Type**: Oscillator sweep
- **Waveform**: Triangle wave
- **Frequency**: 400Hz → 100Hz
- **Duration**: 1.0 seconds
- **Usage**: Game over

### hit
- **Type**: White noise burst
- **Duration**: 0.1 seconds
- **Usage**: Enemy hit, bullet impact

### start
- **Type**: Oscillator sweep
- **Waveform**: Sine wave
- **Frequency**: 440Hz → 880Hz
- **Duration**: 0.3 seconds
- **Usage**: Game start, stage complete

## Usage

```javascript
// Initialize sound system (must be called after user interaction)
soundSystem.init();
await soundSystem.resume();

// Play sounds
soundSystem.shoot();
soundSystem.explosion();
soundSystem.powerup();
soundSystem.boss();
soundSystem.gameover();
soundSystem.hit();
soundSystem.start();

// Toggle sound on/off
soundSystem.toggle();

// Set master volume (0.0 - 1.0)
soundSystem.setVolume(0.5);
```

## Technical Details

### Audio Context
The system creates an `AudioContext` when initialized. Due to browser autoplay policies, the context must be resumed after user interaction.

### Oscillator Types
- **Square wave**: Classic 8-bit sound
- **Sawtooth wave**: Harsher, more aggressive
- **Sine wave**: Smooth, pure tone
- **Triangle wave**: Softer than square/sawtooth

### Volume Control
Master volume is set to 0.3 by default to prevent clipping. All sounds are mixed through this master volume.

## Browser Compatibility

The Web Audio API is supported in all modern browsers:
- Chrome/Edge: Full support
- Firefox: Full support
- Safari: Full support
- Mobile: Full support (with touch activation)

## Performance

Sounds are generated in real-time with minimal CPU usage. No audio files need to be loaded, reducing initial load time.

## Extension

To add new sounds, modify the `generateSound()` method in `sound.js`:

```javascript
case 'newsound':
    oscillator = this.createOscillator('waveform', startFreq, endFreq, duration);
    break;
```

Then add a convenience method:

```javascript
newsound() {
    this.play('newsound');
}
```
