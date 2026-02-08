/**
 * Sound System
 * Web Audio API-based sound effects generator
 */

class SoundSystem {
  constructor() {
    this.audioContext = null;
    this.masterVolume = 0.3;
    this.enabled = true;
    this.sounds = {};
  }

  /**
   * Initialize audio context
   */
  init() {
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      this.generateAllSounds();
      return true;
    } catch (error) {
      console.error('Web Audio API not supported:', error);
      this.enabled = false;
      return false;
    }
  }

  /**
   * Resume audio context (must be called after user interaction)
   */
  async resume() {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
  }

  /**
   * Generate a simple sound effect
   */
  generateSound(type) {
    if (!this.audioContext) return null;

    const sampleRate = this.audioContext.sampleRate;
    let oscillator;
    let gainNode;
    let duration = 0.1;

    switch (type) {
      case 'shoot':
        oscillator = this.createOscillator('square', 800, 200, 0.1);
        break;

      case 'explosion':
        oscillator = this.createNoise(0.3);
        break;

      case 'powerup':
        oscillator = this.createOscillator('sine', 400, 800, 0.2);
        break;

      case 'boss':
        oscillator = this.createOscillator('sawtooth', 100, 50, 0.5);
        break;

      case 'gameover':
        oscillator = this.createOscillator('triangle', 400, 100, 1.0);
        break;

      case 'hit':
        oscillator = this.createNoise(0.1);
        break;

      case 'start':
        oscillator = this.createOscillator('sine', 440, 880, 0.3);
        break;

      default:
        return null;
    }

    return oscillator;
  }

  /**
   * Create oscillator with frequency sweep
   */
  createOscillator(type, startFreq, endFreq, duration) {
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(startFreq, this.audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(
      endFreq,
      this.audioContext.currentTime + duration
    );

    gainNode.gain.setValueAtTime(this.masterVolume, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(
      0.01,
      this.audioContext.currentTime + duration
    );

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.start();
    oscillator.stop(this.audioContext.currentTime + duration);

    return { oscillator, gainNode, duration };
  }

  /**
   * Create noise burst
   */
  createNoise(duration) {
    const bufferSize = this.audioContext.sampleRate * duration;
    const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.audioContext.createBufferSource();
    noise.buffer = buffer;

    const gainNode = this.audioContext.createGain();
    gainNode.gain.setValueAtTime(this.masterVolume * 0.5, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(
      0.01,
      this.audioContext.currentTime + duration
    );

    noise.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    noise.start();

    return { noise, gainNode, duration };
  }

  /**
   * Pre-generate all sounds
   */
  generateAllSounds() {
    this.sounds = {
      shoot: () => this.play('shoot'),
      explosion: () => this.play('explosion'),
      powerup: () => this.play('powerup'),
      boss: () => this.play('boss'),
      gameover: () => this.play('gameover'),
      hit: () => this.play('hit'),
      start: () => this.play('start')
    };
  }

  /**
   * Play a sound by name
   */
  play(name) {
    if (!this.enabled || !this.audioContext) return;

    this.generateSound(name);
  }

  /**
   * Play shoot sound
   */
  shoot() {
    this.play('shoot');
  }

  /**
   * Play explosion sound
   */
  explosion() {
    this.play('explosion');
  }

  /**
   * Play powerup sound
   */
  powerup() {
    this.play('powerup');
  }

  /**
   * Play boss sound
   */
  boss() {
    this.play('boss');
  }

  /**
   * Play game over sound
   */
  gameover() {
    this.play('gameover');
  }

  /**
   * Play hit sound
   */
  hit() {
    this.play('hit');
  }

  /**
   * Play start sound
   */
  start() {
    this.play('start');
  }

  /**
   * Set master volume
   */
  setVolume(volume) {
    this.masterVolume = Math.max(0, Math.min(1, volume));
  }

  /**
   * Toggle sound on/off
   */
  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  /**
   * Enable/disable sound
   */
  setEnabled(enabled) {
    this.enabled = enabled;
  }
}

// Export singleton instance
const soundSystem = new SoundSystem();
