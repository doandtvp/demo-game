/** Nhỏ hơn mức này coi như im, đường giảm theo cấp số nhân không về được 0. */
const SILENCE = 0.001;
const PLUCK_SECONDS = 2.2;

/** Đường tần số và độ lớn của một tiếng, giảm dần tới im trong `duration` giây. */
interface Sweep {
  from: number;
  to: number;
  duration: number;
  gain: number;
  /** Trễ bao lâu so với lúc gọi. */
  delay?: number;
}

/** Các nguyên liệu để tổng hợp âm thanh bằng Web Audio: dây đàn, âm trơn, tiếng ồn lọc. */
export class Synth {
  readonly context = new AudioContext();
  readonly music = this.context.createGain();
  readonly effects = this.context.createGain();
  private plucks = new Map<number, AudioBuffer>();
  private noise = this.createNoise();

  constructor() {
    const { context, music, effects } = this;
    const compressor = context.createDynamicsCompressor();
    compressor.connect(context.destination);
    effects.connect(compressor);
    music.connect(compressor);
    // tiếng vang cho nhạc nền: trễ rồi tự nuôi lại chính nó
    const delay = context.createDelay(1);
    const feedback = context.createGain();
    const echo = context.createGain();
    delay.delayTime.value = 0.33;
    feedback.gain.value = 0.36;
    echo.gain.value = 0.4;
    music.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(echo);
    echo.connect(compressor);
  }

  get now() {
    return this.context.currentTime;
  }

  private createNoise() {
    const { sampleRate } = this.context;
    const buffer = this.context.createBuffer(1, sampleRate, sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      samples[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  /** Tiếng dây đàn gảy, tổng hợp theo cách của Karplus–Strong. */
  private createPluck(midiNote: number) {
    const { sampleRate } = this.context;
    const frequency = 440 * 2 ** ((midiNote - 69) / 12);
    const period = Math.max(2, Math.round(sampleRate / frequency));
    const length = Math.floor(sampleRate * PLUCK_SECONDS);
    const buffer = this.context.createBuffer(1, length, sampleRate);
    const output = buffer.getChannelData(0);
    const string = Float32Array.from({ length: period }, () => Math.random() * 2 - 1);
    // làm mượt hai lượt cho tiếng bớt chói
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 1; i < period; i++) {
        string[i] = (string[i] + string[i - 1]) / 2;
      }
    }
    for (let i = 0, position = 0; i < length; i++) {
      const next = (position + 1) % period;
      output[i] = string[position] * Math.min(1, (length - i) / 4000);
      string[position] = (string[position] + string[next]) * 0.4985;
      position = next;
    }
    return buffer;
  }

  pluck(midiNote: number, at: number, gain: number, output: AudioNode) {
    let buffer = this.plucks.get(midiNote);
    if (!buffer) {
      this.plucks.set(midiNote, (buffer = this.createPluck(midiNote)));
    }
    const source = this.context.createBufferSource();
    const volume = this.context.createGain();
    source.buffer = buffer;
    volume.gain.value = gain;
    source.connect(volume).connect(output);
    source.start(at);
  }

  /** Vài nốt đàn nối nhau. */
  notes(midiNotes: number[], gap: number, gain = 0.5) {
    midiNotes.forEach((note, index) => this.pluck(note, this.now + index * gap, gain, this.effects));
  }

  tone({ from, to, duration, gain, delay = 0 }: Sweep, type: OscillatorType = 'sine') {
    const start = this.now + delay;
    const oscillator = this.context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + duration);
    oscillator.connect(this.createFade(start, duration, gain));
    oscillator.start(start);
    oscillator.stop(start + duration);
  }

  /** Tiếng ồn đi qua bộ lọc quét tần số: gió, chém, nổ. `sharpness` càng lớn càng nghe ra cao độ. */
  noiseSweep({ from, to, duration, gain, delay = 0 }: Sweep, sharpness = 1) {
    const start = this.now + delay;
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    source.buffer = this.noise;
    source.loop = true;
    filter.type = 'bandpass';
    filter.Q.value = sharpness;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(30, to), start + duration);
    source.connect(filter).connect(this.createFade(start, duration, gain));
    source.start(start, Math.random() * 0.5);
    source.stop(start + duration);
  }

  private createFade(start: number, duration: number, gain: number) {
    const volume = this.context.createGain();
    volume.gain.setValueAtTime(gain, start);
    volume.gain.exponentialRampToValueAtTime(SILENCE, start + duration);
    volume.connect(this.effects);
    return volume;
  }
}
