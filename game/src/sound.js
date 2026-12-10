// Fuwa Mofu Pinball — sound from oscillators only: no audio files, so the
// game stays fully offline. The context opens on the first key or click,
// as browsers require; until then every call is a no-op.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, seconds, type, volume, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type ?? 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
    gain.gain.setValueAtTime(volume ?? 0.05, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  bumper() { this.tone(660, 0.09, 'square', 0.06, 990); }
  sling() { this.tone(220, 0.06, 'square', 0.045, 160); }
  target() { this.tone(880, 0.08, 'triangle', 0.07, 660); }
  lane() { this.tone(1046, 0.1, 'sine', 0.07); }
  spinner() { this.tone(1320, 0.03, 'square', 0.025); }
  flipper() { this.tone(180, 0.04, 'square', 0.03, 120); }
  launch() { this.tone(300, 0.25, 'sawtooth', 0.04, 900); }
  ramp() {
    this.tone(523, 0.1, 'sine', 0.06);
    setTimeout(() => this.tone(659, 0.1, 'sine', 0.06), 90);
    setTimeout(() => this.tone(784, 0.16, 'sine', 0.07), 180);
  }
  fever() {
    const notes = [523, 659, 784, 1046, 784, 1046];
    notes.forEach((n, i) => setTimeout(() => this.tone(n, 0.14, 'triangle', 0.08), i * 85));
  }
  jackpot() {
    const notes = [784, 988, 1175, 1568];
    notes.forEach((n, i) => setTimeout(() => this.tone(n, 0.18, 'square', 0.06), i * 95));
  }
  drain() { this.tone(392, 0.3, 'sawtooth', 0.045, 98); }
  kickback() { this.tone(196, 0.16, 'square', 0.07, 784); }
}
