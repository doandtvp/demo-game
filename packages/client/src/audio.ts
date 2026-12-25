/** Toàn bộ âm thanh được tổng hợp bằng Web Audio: tiếng đàn gảy, gió, kiếm, sấm. Không dùng file ngoài. */
type Sfx = 'swing' | 'hit' | 'crit' | 'hurt' | 'jump' | 'airjump' | 'dash' | 'land' | 'coin' | 'item' | 'level' | 'quest' | 'accept' | 'click' | 'open' | 'fire' | 'boom' | 'ice' | 'thunder' | 'sword' | 'die' | 'ok' | 'fail' | 'bell' | 'secret' | 'portal' | 'heal' | 'warn' | 'roar' | 'type' | 'clang' | 'omen' | 'wind' | 'stone' | 'blood';
const SCALE = [0, 2, 4, 7, 9];
const MOOD: Record<string, { root: number; gap: number; low: number }> = {
  village: { root: 57, gap: 0.46, low: 1 }, field: { root: 60, gap: 0.4, low: 1 }, bamboo: { root: 55, gap: 0.62, low: 1 }, cave: { root: 45, gap: 1.05, low: 0.6 }, storm: { root: 43, gap: 0.34, low: 0.7 }, clouds: { root: 62, gap: 0.55, low: 1 }, sect: { root: 64, gap: 0.5, low: 1 }, maple: { root: 52, gap: 0.42, low: 0.95 }, ruin: { root: 41, gap: 0.78, low: 0.75 }, crystal: { root: 48, gap: 0.5, low: 0.7 }, title: { root: 57, gap: 0.6, low: 1 },
};
export class Audio2 {
  private ac: AudioContext | null = null; private mus!: GainNode; private sfx!: GainNode; private plucks = new Map<number, AudioBuffer>(); private noise!: AudioBuffer;
  music = 0.5; effects = 0.7; mood = 'title'; private next = 0; private step = 0; private deg = 5; private last = new Map<Sfx, number>();
  /** Trình duyệt chỉ cho phát tiếng sau thao tác đầu tiên của người chơi. */
  unlock() {
    if (this.ac) { if (this.ac.state === 'suspended') void this.ac.resume(); return; }
    const a = this.ac = new AudioContext(), comp = a.createDynamicsCompressor(); comp.connect(a.destination);
    this.mus = a.createGain(); this.sfx = a.createGain(); this.sfx.connect(comp);
    const delay = a.createDelay(1), fb = a.createGain(), wet = a.createGain(); delay.delayTime.value = 0.33; fb.gain.value = 0.36; wet.gain.value = 0.4;
    this.mus.connect(comp); this.mus.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(comp);
    this.noise = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.volume(this.music, this.effects); this.next = a.currentTime + 0.3;
  }
  volume(m: number, s: number) { this.music = m; this.effects = s; if (this.ac) { this.mus.gain.value = m * 0.5; this.sfx.gain.value = s * 0.6; } }
  /** Karplus–Strong: tiếng dây đàn gảy. */
  private pluck(midi: number): AudioBuffer {
    let b = this.plucks.get(midi); if (b) return b;
    const a = this.ac!, sr = a.sampleRate, f = 440 * 2 ** ((midi - 69) / 12), n = Math.max(2, Math.round(sr / f)), len = Math.floor(sr * 2.2); b = a.createBuffer(1, len, sr);
    const o = b.getChannelData(0), ring = Float32Array.from({ length: n }, () => Math.random() * 2 - 1); for (let k = 0; k < 2; k++) for (let i = 1; i < n; i++) ring[i] = (ring[i] + ring[i - 1]) / 2;
    for (let i = 0, p = 0; i < len; i++) { const v = ring[p], q = (p + 1) % n; o[i] = v * Math.min(1, (len - i) / 4000); ring[p] = (v + ring[q]) * 0.4985; p = q; }
    this.plucks.set(midi, b); return b;
  }
  private play(buf: AudioBuffer, t: number, g: number, out: AudioNode, rate = 1) { const a = this.ac!, s = a.createBufferSource(), v = a.createGain(); s.buffer = buf; s.playbackRate.value = rate; v.gain.value = g; s.connect(v); v.connect(out); s.start(t); }
  /** Gọi mỗi khung hình để xếp trước vài nốt nhạc nền. */
  tick() {
    const a = this.ac; if (!a || a.state !== 'running' || this.music <= 0) return;
    if (this.next < a.currentTime - 1) this.next = a.currentTime + 0.1;
    while (this.next < a.currentTime + 0.25) {
      const m = MOOD[this.mood] ?? MOOD.title, s = this.step++;
      if (Math.random() < (s % 4 === 0 ? 0.9 : 0.55)) { this.deg = Math.max(0, Math.min(13, this.deg + Math.floor(Math.random() * 5) - 2)); this.play(this.pluck(m.root + SCALE[this.deg % 5] + 12 * Math.floor(this.deg / 5)), this.next, 0.34 * m.low + Math.random() * 0.12, this.mus); }
      if (s % 8 === 0) this.play(this.pluck(m.root - 12), this.next, 0.4, this.mus);
      if (s % 16 === 12) this.play(this.pluck(m.root - 5), this.next, 0.28, this.mus);
      this.next += m.gap * (0.94 + Math.random() * 0.12);
    }
  }
  private tone(f0: number, f1: number, d: number, g: number, type: OscillatorType = 'sine', at = 0) {
    const a = this.ac!, t = a.currentTime + at, o = a.createOscillator(), v = a.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
    v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(v); v.connect(this.sfx); o.start(t); o.stop(t + d);
  }
  private hiss(f0: number, f1: number, d: number, g: number, q = 1, at = 0) {
    const a = this.ac!, t = a.currentTime + at, s = a.createBufferSource(), v = a.createGain(), b = a.createBiquadFilter(); s.buffer = this.noise; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + d);
    v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(b); b.connect(v); v.connect(this.sfx); s.start(t, Math.random() * 0.5); s.stop(t + d);
  }
  private notes(n: number[], gap: number, g = 0.5) { n.forEach((k, i) => this.play(this.pluck(k), this.ac!.currentTime + i * gap, g, this.sfx)); }
  sound(k: Sfx) {
    const a = this.ac; if (!a || this.effects <= 0) return;
    const now = a.currentTime; if (now - (this.last.get(k) ?? -1) < 0.045) return; this.last.set(k, now);
    const r = 0.92 + Math.random() * 0.16;
    switch (k) {
      case 'swing': this.hiss(900 * r, 3200, 0.12, 0.28, 1.4); break;
      case 'hit': this.hiss(1800 * r, 300, 0.09, 0.5, 0.8); this.tone(190 * r, 70, 0.1, 0.45, 'triangle'); break;
      case 'crit': this.hiss(3200, 400, 0.16, 0.6, 0.7); this.tone(300, 60, 0.18, 0.6, 'triangle'); this.tone(1400, 1900, 0.12, 0.12); break;
      case 'hurt': this.tone(240 * r, 90, 0.18, 0.4, 'sawtooth'); this.hiss(700, 200, 0.12, 0.3); break;
      case 'jump': this.tone(260 * r, 460, 0.11, 0.16, 'triangle'); break;
      case 'airjump': this.tone(420, 820, 0.14, 0.16, 'triangle'); this.hiss(1200, 3800, 0.16, 0.16); break;
      case 'dash': this.hiss(500, 4200, 0.2, 0.4, 0.8); break;
      case 'land': this.tone(110, 50, 0.08, 0.28, 'triangle'); break;
      case 'coin': this.tone(1250 * r, 1250 * r, 0.05, 0.12, 'square'); this.tone(1700 * r, 1700 * r, 0.1, 0.1, 'square', 0.05); break;
      case 'item': this.notes([76, 81], 0.07, 0.4); break;
      case 'level': this.notes([57, 64, 69, 73, 76, 81], 0.08, 0.6); this.tone(440, 880, 0.7, 0.12); break;
      case 'quest': this.notes([69, 73, 76, 81], 0.09, 0.55); break;
      case 'accept': this.notes([64, 69], 0.1, 0.5); break;
      case 'click': this.tone(700, 520, 0.04, 0.12, 'triangle'); break;
      case 'type': this.tone(420 * r, 380, 0.02, 0.05, 'triangle'); break;
      case 'open': this.hiss(1600, 700, 0.09, 0.14); break;
      case 'fire': this.hiss(400, 1400, 0.26, 0.4, 0.6); break;
      case 'boom': this.hiss(900, 80, 0.4, 0.8, 0.5); this.tone(130, 36, 0.36, 0.7); break;
      case 'ice': for (const [i, f] of [2100, 2700, 3400].entries()) this.tone(f, f * 0.9, 0.22, 0.12, 'sine', i * 0.04); this.hiss(5200, 2500, 0.2, 0.2); break;
      case 'thunder': this.hiss(3500, 90, 0.5, 0.95, 0.35); this.tone(90, 32, 0.45, 0.7, 'sawtooth'); break;
      case 'sword': this.tone(1900 * r, 2500, 0.16, 0.13, 'triangle'); this.hiss(2600, 6000, 0.12, 0.26); break;
      case 'die': this.hiss(1100, 160, 0.24, 0.36, 0.7); this.tone(320 * r, 60, 0.22, 0.24, 'triangle'); break;
      case 'ok': this.tone(1200, 1210, 0.4, 0.2); this.tone(2400, 2410, 0.3, 0.1); this.notes([69, 76, 81], 0.06, 0.5); break;
      case 'fail': this.tone(200, 70, 0.3, 0.4, 'sawtooth'); this.hiss(1800, 200, 0.24, 0.4); break;
      case 'bell': for (const f of [880, 1320, 2217]) this.tone(f, f * 0.995, 1.3, 0.16); break;
      case 'secret': this.notes([69, 71, 76, 78, 83, 88], 0.1, 0.5); break;
      case 'portal': this.hiss(300, 2600, 0.4, 0.34, 1.2); this.tone(220, 660, 0.4, 0.12); break;
      case 'heal': this.tone(520, 780, 0.2, 0.15); this.tone(780, 1040, 0.24, 0.12, 'sine', 0.1); break;
      case 'warn': this.tone(210, 180, 0.12, 0.2, 'square'); break;
      case 'clang': for (const f of [1650, 2480, 3710]) this.tone(f * r, f * r * 0.98, 0.2, 0.12, 'triangle'); this.hiss(4200, 2200, 0.08, 0.3); break;
      case 'omen': this.tone(118, 92, 0.6, 0.4, 'sawtooth'); this.tone(125, 98, 0.6, 0.3, 'sawtooth'); break;
      case 'wind': this.hiss(300, 1500, 0.7, 0.5, 0.7); this.hiss(1400, 420, 0.8, 0.34, 0.9, 0.5); break;
      case 'stone': this.hiss(700 * r, 120, 0.18, 0.55, 0.6); this.tone(120 * r, 48, 0.16, 0.4, 'triangle'); break;
      case 'blood': this.hiss(500 * r, 1300, 0.22, 0.42, 1.2); this.tone(90, 160, 0.2, 0.3, 'sawtooth'); break;
      case 'roar': this.tone(150, 52, 0.9, 0.7, 'sawtooth'); this.hiss(420, 110, 0.9, 0.7, 0.5); break;
    }
  }
}
