// audio.js — every sound is synthesized with WebAudio: no audio files, so
// the game stays fully offline. Gobbles, squawks, corn dings, thuds, a
// splash, the caught sting, the escape jingle, footsteps, and a plucky
// banjo-ish loop that plays while Tom runs.

export class GameAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.stepSide = 1;
  }

  // Browsers only allow audio after a user gesture; call this from one.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone(freqFrom, freqTo, seconds, type = 'sine', volume = 0.3, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  noise(seconds, volume = 0.25, filterFreq = 800, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  gobble() { // two warbling descending blips
    this.tone(620, 300, 0.16, 'square', 0.16);
    this.tone(660, 280, 0.2, 'square', 0.16, 0.13);
  }
  squawk() { this.tone(900, 240, 0.28, 'sawtooth', 0.3); this.noise(0.15, 0.15, 2400); }
  jump() { this.tone(280, 640, 0.16, 'sine', 0.18); }
  duck() { this.noise(0.1, 0.1, 600); }
  ding() { this.tone(1180, 1180, 0.1, 'sine', 0.22); this.tone(1770, 1770, 0.16, 'sine', 0.14, 0.05); }
  thud() { this.noise(0.22, 0.4, 300); this.tone(120, 50, 0.25, 'sine', 0.35); }
  splash() { this.noise(0.3, 0.3, 1200); this.tone(500, 180, 0.2, 'sine', 0.1); }
  nearMiss() { this.noise(0.12, 0.12, 3200); }
  caughtSting() {
    this.tone(392, 392, 0.22, 'triangle', 0.3);
    this.tone(370, 370, 0.22, 'triangle', 0.3, 0.2);
    this.tone(349, 330, 0.5, 'triangle', 0.32, 0.4);
  }
  escapeJingle() {
    const notes = [523, 659, 784, 1047, 784, 1047];
    notes.forEach((f, i) => this.tone(f, f, 0.22, 'triangle', 0.26, i * 0.13));
  }
  footstep() {
    this.stepSide = -this.stepSide;
    this.noise(0.05, 0.05, 500 + this.stepSide * 120);
  }

  // A simple plucky loop: bass note + two plucks per bar, country feel.
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    const bass = [131, 131, 175, 196]; // C2 C2 F2 G2
    let bar = 0;
    const playBar = () => {
      if (this.muted) return;
      const b = bass[bar % bass.length];
      this.tone(b, b, 0.4, 'triangle', 0.16);
      this.tone(b * 2, b * 2, 0.16, 'square', 0.05, 0.0);
      this.tone(b * 2.5, b * 2.5, 0.16, 'square', 0.05, 0.24);
      this.tone(b * 3, b * 3, 0.2, 'square', 0.05, 0.48);
      bar++;
    };
    playBar();
    this.musicTimer = setInterval(playBar, 960);
  }

  stopMusic() {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null;
  }
}
