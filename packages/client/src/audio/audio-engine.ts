import { Music } from './music';
import { SOUND_EFFECTS } from './sound-effects';
import type { SoundName } from './sound-effects';
import { Synth } from './synth';

/** Cùng một tiếng lặp lại nhanh hơn mức này thì bỏ, nhiều con trúng đòn cùng lúc sẽ không bị chói. */
const MIN_REPEAT_SECONDS = 0.045;

/** Âm thanh của trò chơi. Tất cả được tổng hợp tại chỗ, không dùng file ngoài. */
export class AudioEngine {
  private synth: Synth | null = null;
  private music: Music | null = null;
  musicVolume = 0.5;
  effectsVolume = 0.7;
  /** Phong cảnh hiện tại, quyết định không khí nhạc nền. */
  mood = 'title';
  private lastPlayedAt = new Map<SoundName, number>();

  /** Trình duyệt chỉ cho phát tiếng sau thao tác đầu tiên của người chơi. */
  unlock() {
    if (!this.synth) {
      this.synth = new Synth();
      this.music = new Music(this.synth);
      this.setVolume(this.musicVolume, this.effectsVolume);
    } else if (this.synth.context.state === 'suspended') {
      void this.synth.context.resume();
    }
  }

  setVolume(music: number, effects: number) {
    this.musicVolume = music;
    this.effectsVolume = effects;
    if (this.synth) {
      this.synth.music.gain.value = music * 0.5;
      this.synth.effects.gain.value = effects * 0.6;
    }
  }

  /** Gọi mỗi khung hình để nhạc nền không bị ngắt. */
  scheduleMusic() {
    if (this.synth?.context.state === 'running' && this.musicVolume > 0) {
      this.music!.schedule(this.mood);
    }
  }

  play(name: SoundName) {
    const { synth } = this;
    if (!synth || this.effectsVolume <= 0) return;
    if (synth.now - (this.lastPlayedAt.get(name) ?? -1) < MIN_REPEAT_SECONDS) return;
    this.lastPlayedAt.set(name, synth.now);
    SOUND_EFFECTS[name](synth, 0.92 + Math.random() * 0.16);
  }
}
