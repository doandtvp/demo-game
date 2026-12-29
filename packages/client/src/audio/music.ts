import type { Synth } from './synth';

const PENTATONIC = [0, 2, 4, 7, 9];
const HIGHEST_DEGREE = 13;
/** Xếp trước bấy nhiêu giây nhạc, đủ để không hụt khi một khung hình bị chậm. */
const LOOKAHEAD_SECONDS = 0.25;

interface Mood {
  rootNote: number;
  noteGap: number;
  loudness: number;
}
/** Không khí nhạc nền theo phong cảnh của bản đồ. */
const MOODS: Record<string, Mood> = {
  village: { rootNote: 57, noteGap: 0.46, loudness: 1 },
  field: { rootNote: 60, noteGap: 0.4, loudness: 1 },
  bamboo: { rootNote: 55, noteGap: 0.62, loudness: 1 },
  cave: { rootNote: 45, noteGap: 1.05, loudness: 0.6 },
  storm: { rootNote: 43, noteGap: 0.34, loudness: 0.7 },
  clouds: { rootNote: 62, noteGap: 0.55, loudness: 1 },
  sect: { rootNote: 64, noteGap: 0.5, loudness: 1 },
  maple: { rootNote: 52, noteGap: 0.42, loudness: 0.95 },
  ruin: { rootNote: 41, noteGap: 0.78, loudness: 0.75 },
  crystal: { rootNote: 48, noteGap: 0.5, loudness: 0.7 },
  harbor: { rootNote: 59, noteGap: 0.52, loudness: 0.95 },
  sea: { rootNote: 50, noteGap: 0.58, loudness: 0.85 },
  isle: { rootNote: 47, noteGap: 0.7, loudness: 0.8 },
  abyss: { rootNote: 46, noteGap: 0.86, loudness: 0.7 },
  memory: { rootNote: 60, noteGap: 0.95, loudness: 0.6 },
  title: { rootNote: 57, noteGap: 0.6, loudness: 1 },
};

/** Nhạc nền ngẫu hứng trên thang ngũ cung: giai điệu lang thang, bè trầm giữ nhịp. */
export class Music {
  private nextNoteAt: number;
  private step = 0;
  private degree = 5;

  constructor(private synth: Synth) {
    this.nextNoteAt = synth.now + 0.3;
  }

  /** Gọi mỗi khung hình để xếp trước vài nốt. */
  schedule(moodName: string) {
    const { synth } = this;
    const mood = MOODS[moodName] ?? MOODS.title;
    if (this.nextNoteAt < synth.now - 1) {
      this.nextNoteAt = synth.now + 0.1;
    }
    while (this.nextNoteAt < synth.now + LOOKAHEAD_SECONDS) {
      this.playStep(mood);
      this.nextNoteAt += mood.noteGap * (0.94 + Math.random() * 0.12);
      this.step++;
    }
  }

  private playStep({ rootNote, loudness }: Mood) {
    const play = (note: number, gain: number) => this.synth.pluck(note, this.nextNoteAt, gain, this.synth.music);
    const isDownbeat = this.step % 4 === 0;
    if (Math.random() < (isDownbeat ? 0.9 : 0.55)) {
      const wander = Math.floor(Math.random() * 5) - 2;
      this.degree = Math.max(0, Math.min(HIGHEST_DEGREE, this.degree + wander));
      const octave = Math.floor(this.degree / 5);
      play(rootNote + PENTATONIC[this.degree % 5] + 12 * octave, 0.34 * loudness + Math.random() * 0.12);
    }
    if (this.step % 8 === 0) {
      play(rootNote - 12, 0.4);
    }
    if (this.step % 16 === 12) {
      play(rootNote - 5, 0.28);
    }
  }
}
