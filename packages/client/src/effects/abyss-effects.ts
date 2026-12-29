/** Hình của Trầm Thiên Cung: quái sắp vỡ, câu hát chữa lành, lệ rơi xuống vỏ sò. */
import type { SpellEffects } from './spell-effects';

const UPWARD = -Math.PI / 2;
/** Khoảng tối đa mà một câu hát lan tới, đúng bằng nửa bề ngang hình vẽ. */
const SONG_ART_RADIUS = 80;
const SONG_TINT = 0x8cf0dc;

export const ABYSS_EFFECTS = {
  /** Thân đã ngã nhưng còn đang rạn: vòng sáng dưới đất báo tầm mảnh văng để kịp lùi. */
  crackle(spells: SpellEffects, x: number, y: number, height: number) {
    const { effects, after, shake } = spells.stage;
    const duration = 0.6;
    effects.play('crackle', x, y + 2, { scale: Math.max(0.8, height / 34), duration, depth: 36 });
    effects.play('runeCircle', x, y, { tint: 0xff7a50, duration, fade: 'in', scale: 0.7, depth: 26 });
    after(duration * 1000, () => {
      shake(0.24);
      spells.wave(x, y - 8, 40, 0xffc0a0, 0.3);
      effects.burst('dot', x, y - height / 2, 14, 190, { tint: 0xe8645c, gravity: 340, duration: 0.6, scale: 0.8 });
    });
  },
  song(spells: SpellEffects, x: number, y: number, radius: number) {
    const { effects } = spells.stage;
    effects.play('healingSong', x, y, { scale: radius / SONG_ART_RADIUS, depth: 36 });
    for (let note = 0; note < 4; note++) {
      effects.play('musicNote', x + (note - 1.5) * 16, y - 14, {
        scale: 0.5,
        tint: SONG_TINT,
        vy: -30 - note * 5,
        duration: 0.9,
        delay: note * 0.08,
        fade: 'late',
        depth: 41,
      });
    }
  },
  /** Dịu xuống: ánh ngọc tỏa ra rồi những đốm sáng bay lên. */
  soothe(spells: SpellEffects, x: number, y: number) {
    const { effects } = spells.stage;
    spells.glow(x, y, 1.6, 0xa8f4ff, 0.5);
    spells.wave(x, y, 30, 0xc8fcff, 0.5);
    for (let mote = 0; mote < 10 * effects.amount; mote++) {
      effects.sprite('spark', x + (Math.random() - 0.5) * 30, y + (Math.random() - 0.3) * 30, {
        tint: mote % 2 ? 0xd8fcff : SONG_TINT,
        additive: true,
        vy: -26 - Math.random() * 34,
        duration: 0.9,
        delay: Math.random() * 0.3,
      });
    }
  },
  tear(spells: SpellEffects, x: number, y: number) {
    const { effects, shake } = spells.stage;
    effects.play('tearSplash', x, y + 2, { depth: 36 });
    spells.glow(x, y - 12, 2, 0x9fe8ff, 0.5);
    effects.burst('dot', x, y - 8, 7, 130, {
      tint: 0xd8f6ff,
      direction: UPWARD,
      spread: 2,
      gravity: 320,
      duration: 0.5,
      scale: 0.7,
    });
    shake(0.14);
  },
};
