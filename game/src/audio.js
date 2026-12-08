// Golden Boot Derby — all sound is synthesized with WebAudio.
// No audio files ship with the game: the whistle is two detuned square
// waves, a kick is a filtered noise burst, and the crowd is shaped noise
// that swells after a goal. Everything stays silent until the player first
// interacts, because browsers block audio before a gesture.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.crowdLevel = 0.12; // background murmur, 0..1
    this.crowdNode = null;
  }

  // Call from the first key or click handler; safe to call more than once.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startCrowdBed();
  }

  // A looped, filtered noise bed that sounds like a distant crowd.
  startCrowdBed() {
    const length = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.6;
    this.crowdNode = this.ctx.createGain();
    this.crowdNode.gain.value = this.crowdLevel * 0.05;
    source.connect(filter).connect(this.crowdNode).connect(this.master);
    source.start();
  }

  setCrowd(level) {
    this.crowdLevel = Math.max(0, Math.min(1, level));
    if (this.crowdNode && this.ctx) {
      this.crowdNode.gain.setTargetAtTime(this.crowdLevel * 0.09, this.ctx.currentTime, 0.4);
    }
  }

  // A short burst of filtered noise: the thump of a boot on the ball.
  kick(power = 1) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const source = this.ctx.createBufferSource();
    const length = this.ctx.sampleRate * 0.09;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.35 + 0.45 * power;
    source.connect(filter).connect(gain).connect(this.master);
    source.start(t);
  }

  // Two-peep referee whistle: a long blast, a gap, a short blast.
  whistle(long = true) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const peeps = long ? [[0, 0.7], [0.85, 0.35]] : [[0, 0.3]];
    for (const [offset, duration] of peeps) {
      for (const detune of [-14, 14]) {
        const osc = this.ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.value = 2350;
        osc.detune.value = detune;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.0001, t + offset);
        gain.gain.exponentialRampToValueAtTime(0.12, t + offset + 0.03);
        gain.gain.setValueAtTime(0.12, t + offset + duration - 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + offset + duration);
        osc.connect(gain).connect(this.master);
        osc.start(t + offset);
        osc.stop(t + offset + duration + 0.05);
      }
    }
  }

  // The crowd roars: a swell of noise that fades back to the murmur.
  cheer() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const length = this.ctx.sampleRate * 1.6;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const envelope = Math.min(1, i / (length * 0.12)) * (1 - i / length);
      data[i] = (Math.random() * 2 - 1) * envelope;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 700;
    filter.Q.value = 0.4;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.5;
    source.connect(filter).connect(gain).connect(this.master);
    source.start(t);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
}
