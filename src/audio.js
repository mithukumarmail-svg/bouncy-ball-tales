// Procedural Web Audio sound effects (zero external assets required)
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  _tone(freq, endFreq, duration, type = 'sine', gainVal = 0.15, delay = 0) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  jump(formId = 'rubber') {
    if (formId === 'rock') {
      this._tone(130, 210, 0.14, 'triangle', 0.18);
    } else if (formId === 'beach') {
      this._tone(320, 620, 0.18, 'sine', 0.12);
    } else {
      this._tone(240, 480, 0.15, 'sine', 0.15);
    }
  }

  bounce(intensity = 1) {
    const g = Math.min(0.16, 0.05 + intensity * 0.1);
    this._tone(160, 95, 0.09, 'sine', g);
  }

  spring() {
    this._tone(220, 780, 0.24, 'triangle', 0.18);
  }

  orb() {
    this._tone(660, 880, 0.09, 'sine', 0.12);
    this._tone(880, 1175, 0.11, 'sine', 0.12, 0.06);
  }

  transform() {
    this._tone(300, 600, 0.12, 'triangle', 0.15);
    this._tone(450, 900, 0.16, 'sine', 0.14, 0.08);
  }

  smash() {
    this._tone(180, 55, 0.18, 'sawtooth', 0.2);
  }

  cannon() {
    this._tone(140, 40, 0.28, 'sawtooth', 0.25);
  }

  checkpoint() {
    this._tone(523, 523, 0.1, 'triangle', 0.14, 0);
    this._tone(659, 659, 0.1, 'triangle', 0.14, 0.09);
    this._tone(784, 784, 0.18, 'triangle', 0.16, 0.18);
  }

  hurt() {
    this._tone(300, 80, 0.26, 'sawtooth', 0.2);
  }

  win() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => this._tone(n, n, 0.16, 'triangle', 0.16, i * 0.1));
  }
}

export const sound = new SoundEngine();
