// audio.js — procedural WebAudio: sword, spell, heal and UI sounds, plus a
// quiet plucked-string music loop. No audio files, no network.
export class SoundEngine {
  constructor() {
    this.ctx = null; this.enabled = true; this.musicOn = true;
    this.musicTimer = null; this.step = 0;
  }
  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }
  tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!this.enabled) return;
    const ctx = this.ensureContext(); if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator(); const gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }
  noise(dur, vol = 0.15, freq = 1200, delay = 0) {
    if (!this.enabled) return;
    const ctx = this.ensureContext(); if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
    const gain = ctx.createGain(); gain.gain.value = vol;
    src.connect(filter); filter.connect(gain); gain.connect(this.master);
    src.start(t0);
  }
  play(name) {
    if (!this.enabled) return;
    switch (name) {
      case 'select': this.tone(660, 0.07, 'triangle', 0.08); break;
      case 'move': this.noise(0.12, 0.05, 500); break;
      case 'hit': this.noise(0.14, 0.22, 900); this.tone(160, 0.14, 'square', 0.1, 70); break;
      case 'crit': this.noise(0.2, 0.28, 1600); this.tone(880, 0.22, 'sawtooth', 0.1, 220); break;
      case 'miss': this.noise(0.16, 0.1, 2400); break;
      case 'ability': this.tone(440, 0.3, 'sine', 0.14, 990); this.tone(660, 0.3, 'triangle', 0.08, 1320, 0.06); break;
      case 'heal': [523, 659, 784].forEach((f, i) => this.tone(f, 0.28, 'sine', 0.1, null, i * 0.09)); break;
      case 'buff': this.tone(392, 0.25, 'triangle', 0.1, 784); break;
      case 'summon': this.tone(220, 0.35, 'square', 0.07, 440); this.noise(0.2, 0.08, 3000, 0.1); break;
      case 'death': this.tone(300, 0.45, 'sawtooth', 0.1, 50); this.noise(0.35, 0.14, 400); break;
      case 'turn': this.tone(523, 0.16, 'triangle', 0.1); this.tone(784, 0.2, 'triangle', 0.1, null, 0.12); break;
      case 'victory': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.13, null, i * 0.14)); break;
      case 'defeat': [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.45, 'sine', 0.13, null, i * 0.17)); break;
      case 'loot': [784, 988, 1175].forEach((f, i) => this.tone(f, 0.3, 'sine', 0.11, null, i * 0.08)); break;
      case 'boss': this.tone(98, 0.8, 'sawtooth', 0.16, 65); this.tone(147, 0.8, 'square', 0.08, 98, 0.1); break;
      default: break;
    }
  }
  startMusic() {
    if (this.musicTimer || !this.musicOn) return;
    const scale = [220, 262, 294, 330, 392, 440, 523, 587];
    const pattern = [0, 2, 4, 3, 5, 4, 2, 1, 0, 2, 4, 6, 5, 4, 3, 2];
    this.musicTimer = setInterval(() => {
      if (!this.enabled || !this.musicOn) return;
      const note = scale[pattern[this.step % pattern.length]];
      this.tone(note, 0.55, 'triangle', 0.045);
      if (this.step % 8 === 0) this.tone(note / 2, 1.4, 'sine', 0.05);
      this.step += 1;
    }, 420);
  }
  toggleSound() { this.enabled = !this.enabled; return this.enabled; }
  toggleMusic() {
    this.musicOn = !this.musicOn;
    if (this.musicOn) this.startMusic();
    return this.musicOn;
  }
}
