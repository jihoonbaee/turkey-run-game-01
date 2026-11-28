// sound.js — all sound in Gobble Dash is synthesized with WebAudio.
// No audio files are loaded, so the game never makes a network request.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.beat = 0;
    this.beatTimer = 0;
  }

  // Browsers only allow audio after a user gesture; call from the first
  // key press or click. Safe to call repeatedly.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.35;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  jump() { this.tone(280, 0.16, 'square', 0.16, 560); }
  dash() { this.tone(180, 0.18, 'sawtooth', 0.12, 720); }
  coin() {
    this.tone(880, 0.09, 'sine', 0.2);
    setTimeout(() => this.tone(1318, 0.14, 'sine', 0.18), 70);
  }
  nearMiss() { this.tone(1200, 0.08, 'triangle', 0.14, 900); }
  hurt() {
    this.tone(220, 0.25, 'sawtooth', 0.22, 90);
    this.tone(110, 0.3, 'square', 0.14, 60);
  }
  hide() { this.tone(520, 0.12, 'sine', 0.12, 340); }
  spotted() {
    this.tone(660, 0.1, 'square', 0.18);
    setTimeout(() => this.tone(660, 0.1, 'square', 0.18), 120);
  }
  click() { this.tone(700, 0.06, 'sine', 0.15); }
  caught() {
    const notes = [392, 330, 262, 196];
    notes.forEach((n, i) => setTimeout(() => this.tone(n, 0.28, 'triangle', 0.22), i * 170));
  }
  escaped() {
    const notes = [523, 659, 784, 1047, 1319];
    notes.forEach((n, i) => setTimeout(() => this.tone(n, 0.22, 'triangle', 0.2), i * 110));
  }

  // A soft plucked bass line while running; called every frame with dt.
  tick(dt, running) {
    if (!this.ctx || this.muted || !running) return;
    this.beatTimer += dt;
    const interval = 0.42;
    if (this.beatTimer < interval) return;
    this.beatTimer -= interval;
    const bass = [131, 165, 196, 165, 131, 147, 196, 220];
    this.tone(bass[this.beat % bass.length], 0.18, 'triangle', 0.07);
    this.beat++;
  }
}
