// Tiny synthesized sound: footsteps on parchment, a brass key's chime, the
// echo bell, thorn sting and the exit-door fanfare. WebAudio oscillators
// only — no audio files, nothing fetched. Sound starts on first input, as
// browsers require, and M mutes it.

const NOTES = {
  step: [196, 0.05, 'triangle', 0.05],
  bump: [82, 0.09, 'sine', 0.12],
  locked: [140, 0.12, 'square', 0.05],
  key: [1318, 0.22, 'sine', 0.10],
  gate: [392, 0.30, 'triangle', 0.12],
  shard: [1568, 0.18, 'sine', 0.09],
  oil: [523, 0.16, 'sine', 0.08],
  hammer: [98, 0.22, 'square', 0.10],
  hammerPickup: [330, 0.16, 'triangle', 0.09],
  thorn: [880, 0.14, 'sawtooth', 0.05],
  portal: [1046, 0.34, 'sine', 0.09],
  chalk: [740, 0.06, 'triangle', 0.05],
  flare: [659, 0.28, 'sine', 0.09],
  bell: [784, 0.70, 'sine', 0.12],
};

export class SoundSynth {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  wake() {
    if (!this.ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) this.ctx = new AudioCtor();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, seconds, type, gain, delay = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  play(kind) {
    if (kind === 'win') {
      [523, 659, 784, 1046].forEach((freq, i) => this.tone(freq, 0.42, 'triangle', 0.11, i * 0.13));
      return;
    }
    if (kind === 'portal') {
      this.tone(1046, 0.34, 'sine', 0.09, 0, 523);
      return;
    }
    if (kind === 'bell') {
      this.tone(784, 0.8, 'sine', 0.12);
      this.tone(1175, 0.6, 'sine', 0.05, 0.02);
      return;
    }
    const note = NOTES[kind];
    if (note) this.tone(note[0], note[1], note[2], note[3]);
  }
}
