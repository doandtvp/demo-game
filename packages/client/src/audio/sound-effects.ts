import type { Synth } from './synth';

/** Mỗi tiếng động dựng từ vài nguyên liệu của Synth. `pitch` lệch nhẹ quanh 1 để tiếng lặp lại không nghe như máy. */
type Recipe = (synth: Synth, pitch: number) => void;

export const SOUND_EFFECTS = {
  swing: (synth, pitch) => {
    synth.noiseSweep({ from: 900 * pitch, to: 3200, duration: 0.12, gain: 0.28 }, 1.4);
  },
  hit: (synth, pitch) => {
    synth.noiseSweep({ from: 1800 * pitch, to: 300, duration: 0.09, gain: 0.5 }, 0.8);
    synth.tone({ from: 190 * pitch, to: 70, duration: 0.1, gain: 0.45 }, 'triangle');
  },
  crit: synth => {
    synth.noiseSweep({ from: 3200, to: 400, duration: 0.16, gain: 0.6 }, 0.7);
    synth.tone({ from: 300, to: 60, duration: 0.18, gain: 0.6 }, 'triangle');
    synth.tone({ from: 1400, to: 1900, duration: 0.12, gain: 0.12 });
  },
  hurt: (synth, pitch) => {
    synth.tone({ from: 240 * pitch, to: 90, duration: 0.18, gain: 0.4 }, 'sawtooth');
    synth.noiseSweep({ from: 700, to: 200, duration: 0.12, gain: 0.3 });
  },
  jump: (synth, pitch) => {
    synth.tone({ from: 260 * pitch, to: 460, duration: 0.11, gain: 0.16 }, 'triangle');
  },
  airjump: synth => {
    synth.tone({ from: 420, to: 820, duration: 0.14, gain: 0.16 }, 'triangle');
    synth.noiseSweep({ from: 1200, to: 3800, duration: 0.16, gain: 0.16 });
  },
  dash: synth => {
    synth.noiseSweep({ from: 500, to: 4200, duration: 0.2, gain: 0.4 }, 0.8);
  },
  land: synth => {
    synth.tone({ from: 110, to: 50, duration: 0.08, gain: 0.28 }, 'triangle');
  },
  coin: (synth, pitch) => {
    synth.tone({ from: 1250 * pitch, to: 1250 * pitch, duration: 0.05, gain: 0.12 }, 'square');
    synth.tone({ from: 1700 * pitch, to: 1700 * pitch, duration: 0.1, gain: 0.1, delay: 0.05 }, 'square');
  },
  item: synth => {
    synth.notes([76, 81], 0.07, 0.4);
  },
  level: synth => {
    synth.notes([57, 64, 69, 73, 76, 81], 0.08, 0.6);
    synth.tone({ from: 440, to: 880, duration: 0.7, gain: 0.12 });
  },
  quest: synth => {
    synth.notes([69, 73, 76, 81], 0.09, 0.55);
  },
  accept: synth => {
    synth.notes([64, 69], 0.1, 0.5);
  },
  click: synth => {
    synth.tone({ from: 700, to: 520, duration: 0.04, gain: 0.12 }, 'triangle');
  },
  type: (synth, pitch) => {
    synth.tone({ from: 420 * pitch, to: 380, duration: 0.02, gain: 0.05 }, 'triangle');
  },
  open: synth => {
    synth.noiseSweep({ from: 1600, to: 700, duration: 0.09, gain: 0.14 });
  },
  fire: synth => {
    synth.noiseSweep({ from: 400, to: 1400, duration: 0.26, gain: 0.4 }, 0.6);
  },
  boom: synth => {
    synth.noiseSweep({ from: 900, to: 80, duration: 0.4, gain: 0.8 }, 0.5);
    synth.tone({ from: 130, to: 36, duration: 0.36, gain: 0.7 });
  },
  ice: synth => {
    for (const [index, frequency] of [2100, 2700, 3400].entries()) {
      synth.tone({ from: frequency, to: frequency * 0.9, duration: 0.22, gain: 0.12, delay: index * 0.04 });
    }
    synth.noiseSweep({ from: 5200, to: 2500, duration: 0.2, gain: 0.2 });
  },
  thunder: synth => {
    synth.noiseSweep({ from: 3500, to: 90, duration: 0.5, gain: 0.95 }, 0.35);
    synth.tone({ from: 90, to: 32, duration: 0.45, gain: 0.7 }, 'sawtooth');
  },
  sword: (synth, pitch) => {
    synth.tone({ from: 1900 * pitch, to: 2500, duration: 0.16, gain: 0.13 }, 'triangle');
    synth.noiseSweep({ from: 2600, to: 6000, duration: 0.12, gain: 0.26 });
  },
  axe: (synth, pitch) => {
    synth.noiseSweep({ from: 420 * pitch, to: 1500, duration: 0.2, gain: 0.42 }, 0.9);
    synth.tone({ from: 150 * pitch, to: 84, duration: 0.16, gain: 0.22 }, 'triangle');
  },
  bow: (synth, pitch) => {
    synth.tone({ from: 320 * pitch, to: 140, duration: 0.09, gain: 0.3 }, 'triangle');
    synth.noiseSweep({ from: 2400, to: 5200, duration: 0.13, gain: 0.2, delay: 0.03 }, 1.6);
  },
  pluck: (synth, pitch) => {
    synth.tone({ from: 660 * pitch, to: 655 * pitch, duration: 0.34, gain: 0.24 }, 'triangle');
    synth.tone({ from: 1320 * pitch, to: 1310 * pitch, duration: 0.16, gain: 0.1 });
    synth.noiseSweep({ from: 3200, to: 1800, duration: 0.03, gain: 0.12 });
  },
  strum: synth => {
    synth.notes([57, 62, 64, 69, 71, 76, 81], 0.045, 0.42);
    synth.noiseSweep({ from: 1400, to: 4200, duration: 0.16, gain: 0.16 });
  },
  chain: (synth, pitch) => {
    for (const [index, frequency] of [2300, 3100, 2600, 3500, 2900].entries()) {
      const start = frequency * pitch;
      synth.tone({ from: start, to: start * 0.94, duration: 0.05, gain: 0.09, delay: index * 0.035 }, 'triangle');
    }
    synth.noiseSweep({ from: 3000, to: 6200, duration: 0.18, gain: 0.2 }, 1.4);
  },
  reap: synth => {
    synth.noiseSweep({ from: 260, to: 3600, duration: 0.34, gain: 0.6 }, 0.7);
    synth.tone({ from: 98, to: 46, duration: 0.6, gain: 0.5 }, 'sawtooth');
    synth.tone({ from: 740, to: 735, duration: 1.1, gain: 0.1, delay: 0.08 });
  },
  lullaby: synth => {
    synth.notes([81, 76, 72, 69, 64], 0.16, 0.36);
  },
  die: (synth, pitch) => {
    synth.noiseSweep({ from: 1100, to: 160, duration: 0.24, gain: 0.36 }, 0.7);
    synth.tone({ from: 320 * pitch, to: 60, duration: 0.22, gain: 0.24 }, 'triangle');
  },
  ok: synth => {
    synth.tone({ from: 1200, to: 1210, duration: 0.4, gain: 0.2 });
    synth.tone({ from: 2400, to: 2410, duration: 0.3, gain: 0.1 });
    synth.notes([69, 76, 81], 0.06, 0.5);
  },
  fail: synth => {
    synth.tone({ from: 200, to: 70, duration: 0.3, gain: 0.4 }, 'sawtooth');
    synth.noiseSweep({ from: 1800, to: 200, duration: 0.24, gain: 0.4 });
  },
  bell: synth => {
    for (const frequency of [880, 1320, 2217]) {
      synth.tone({ from: frequency, to: frequency * 0.995, duration: 1.3, gain: 0.16 });
    }
  },
  secret: synth => {
    synth.notes([69, 71, 76, 78, 83, 88], 0.1, 0.5);
  },
  portal: synth => {
    synth.noiseSweep({ from: 300, to: 2600, duration: 0.4, gain: 0.34 }, 1.2);
    synth.tone({ from: 220, to: 660, duration: 0.4, gain: 0.12 });
  },
  heal: synth => {
    synth.tone({ from: 520, to: 780, duration: 0.2, gain: 0.15 });
    synth.tone({ from: 780, to: 1040, duration: 0.24, gain: 0.12, delay: 0.1 });
  },
  warn: synth => {
    synth.tone({ from: 210, to: 180, duration: 0.12, gain: 0.2 }, 'square');
  },
  clang: (synth, pitch) => {
    for (const frequency of [1650, 2480, 3710]) {
      synth.tone({ from: frequency * pitch, to: frequency * pitch * 0.98, duration: 0.2, gain: 0.12 }, 'triangle');
    }
    synth.noiseSweep({ from: 4200, to: 2200, duration: 0.08, gain: 0.3 });
  },
  omen: synth => {
    synth.tone({ from: 118, to: 92, duration: 0.6, gain: 0.4 }, 'sawtooth');
    synth.tone({ from: 125, to: 98, duration: 0.6, gain: 0.3 }, 'sawtooth');
  },
  wind: synth => {
    synth.noiseSweep({ from: 300, to: 1500, duration: 0.7, gain: 0.5 }, 0.7);
    synth.noiseSweep({ from: 1400, to: 420, duration: 0.8, gain: 0.34, delay: 0.5 }, 0.9);
  },
  wave: synth => {
    synth.noiseSweep({ from: 180, to: 900, duration: 0.5, gain: 0.7 }, 0.5);
    synth.noiseSweep({ from: 1600, to: 260, duration: 1.3, gain: 0.5, delay: 0.35 }, 0.6);
    synth.tone({ from: 70, to: 40, duration: 0.7, gain: 0.5 }, 'triangle');
  },
  stone: (synth, pitch) => {
    synth.noiseSweep({ from: 700 * pitch, to: 120, duration: 0.18, gain: 0.55 }, 0.6);
    synth.tone({ from: 120 * pitch, to: 48, duration: 0.16, gain: 0.4 }, 'triangle');
  },
  blood: (synth, pitch) => {
    synth.noiseSweep({ from: 500 * pitch, to: 1300, duration: 0.22, gain: 0.42 }, 1.2);
    synth.tone({ from: 90, to: 160, duration: 0.2, gain: 0.3 }, 'sawtooth');
  },
  splash: (synth, pitch) => {
    synth.noiseSweep({ from: 2600 * pitch, to: 420, duration: 0.3, gain: 0.5 }, 0.6);
    synth.noiseSweep({ from: 900, to: 2400, duration: 0.22, gain: 0.2, delay: 0.1 }, 0.9);
  },
  // tiếng bọt: vài nốt ngắn trượt lên
  bubble: (synth, pitch) => {
    for (const [index, frequency] of [320, 470, 390, 610].entries()) {
      const start = frequency * pitch;
      synth.tone({ from: start, to: start * 1.7, duration: 0.07, gain: 0.14, delay: index * 0.05 });
    }
  },
  // rạn nhỏ rồi rạn to, báo trước lúc vỡ
  crackle: (synth, pitch) => {
    for (const [index, delay] of [0, 0.16, 0.28, 0.38, 0.45, 0.51].entries()) {
      synth.noiseSweep(
        { from: (2600 + index * 500) * pitch, to: 900, duration: 0.05, gain: 0.2 + index * 0.05, delay },
        1.8,
      );
    }
    synth.noiseSweep({ from: 1800, to: 140, duration: 0.26, gain: 0.5, delay: 0.6 }, 0.6);
  },
  acid: synth => {
    synth.noiseSweep({ from: 260, to: 1100, duration: 0.9, gain: 0.5 }, 0.8);
    for (let bubble = 0; bubble < 7; bubble++) {
      synth.tone({ from: 170 + bubble * 26, to: 420 + bubble * 40, duration: 0.09, gain: 0.16, delay: bubble * 0.11 });
    }
  },
  powder: (synth, pitch) => {
    for (const [index, frequency] of [2090, 2640, 1760, 3140].entries()) {
      synth.tone({ from: frequency * pitch, to: frequency * 0.96, duration: 0.3, gain: 0.05, delay: index * 0.06 });
    }
    synth.noiseSweep({ from: 5200, to: 3000, duration: 0.4, gain: 0.1 });
  },
  // ò ó o: hai tiếng ngắn đi lên, tiếng cuối kéo dài rồi tụt xuống như cá thở
  crow: synth => {
    synth.tone({ from: 430, to: 640, duration: 0.16, gain: 0.3 }, 'sawtooth');
    synth.tone({ from: 600, to: 860, duration: 0.2, gain: 0.32, delay: 0.2 }, 'sawtooth');
    synth.tone({ from: 940, to: 190, duration: 1.1, gain: 0.36, delay: 0.44 }, 'sawtooth');
    synth.noiseSweep({ from: 1800, to: 200, duration: 1.2, gain: 0.3, delay: 0.44 }, 0.7);
  },
  whale: synth => {
    synth.tone({ from: 92, to: 168, duration: 0.9, gain: 0.5 });
    synth.tone({ from: 168, to: 74, duration: 1.3, gain: 0.45, delay: 0.7 });
    synth.noiseSweep({ from: 500, to: 2600, duration: 0.5, gain: 0.3, delay: 0.1 }, 0.6);
  },
  roar: synth => {
    synth.tone({ from: 150, to: 52, duration: 0.9, gain: 0.7 }, 'sawtooth');
    synth.noiseSweep({ from: 420, to: 110, duration: 0.9, gain: 0.7 }, 0.5);
  },
} satisfies Record<string, Recipe>;
export type SoundName = keyof typeof SOUND_EFFECTS;
