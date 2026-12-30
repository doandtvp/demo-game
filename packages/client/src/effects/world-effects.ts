import type { WorldEffectName } from '@ctl/shared';
import type { Point } from '../art/drawing/math';
import { ABYSS_EFFECTS } from './abyss-effects';
import { TEAL } from './colors';
import { ARCHERY_EFFECTS } from './archery-effects';
import { EARTH_EFFECTS } from './earth-effects';
import { ELEMENTAL_EFFECTS } from './elemental-effects';
import { MUSIC_EFFECTS } from './music-effects';
import { SEA_EFFECTS } from './sea-effects';
import { SHADOW_EFFECTS } from './shadow-effects';
import type { SpellEffects } from './spell-effects';
import { SWORD_EFFECTS } from './sword-effects';

/**
 * Hình của các sự kiện 'effect' do luật chơi báo ra: vùng nổ của chiêu, đòn của quái và trùm.
 * Thêm hiệu ứng mới: thêm tên vào WorldEffectName rồi thêm một dòng vào WORLD_EFFECTS.
 */
type WorldEffect = (spells: SpellEffects, x: number, y: number, radius: number, from?: Point) => void;
const UPWARD = -Math.PI / 2;

export const WORLD_EFFECTS: Record<WorldEffectName, WorldEffect> = {
  ...ELEMENTAL_EFFECTS,
  blast() {}, // con quái tự nổ đã báo kèm 'boom'
  puff({ stage: { effects } }, x, y) {
    effects.play('hit', x, y, { tint: 0xd8c8ff, scale: 0.6 });
    effects.burst('dot', x, y, 4, 70, { tint: 0xd8c8ff, duration: 0.3, scale: 0.6 });
  },
  slam(spells, x, y, radius) {
    const { effects, shake } = spells.stage;
    shake(radius > 42 ? 0.85 : 0.5);
    effects.play('groundSlam', x, y + 2, { depth: 27, scale: radius / 46 });
    spells.wave(x, y, radius * 2.2, 0xe8d8ff, 0.5);
    spells.spray(x, y, 4, 60);
  },
  shadowSwing: ({ stage }, x, y, direction) =>
    stage.effects.play('swordSweep', x, y, { scaleX: direction, tint: 0xff4a6a, scale: 0.7 }),

  // rìu và cung
  ...EARTH_EFFECTS,
  ...ARCHERY_EFFECTS,

  // kiếm, đàn và nguyệt nha
  ...SWORD_EFFECTS,
  ...MUSIC_EFFECTS,
  ...SHADOW_EFFECTS,

  // quái, thủ lĩnh, trùm
  guard({ stage: { effects } }, x, y, direction) {
    effects.play('shieldBlock', x, y, { scaleX: Math.sign(direction) || 1, depth: 36, scale: 0.8 });
    effects.burst('spark', x, y, 6, 150, {
      tint: 0xffe4a0,
      additive: true,
      direction: direction > 0 ? 0 : Math.PI,
      spread: 1.6,
      lift: 10,
      gravity: 160,
      duration: 0.3,
    });
  },
  smoke({ stage: { effects } }, x, y) {
    effects.play('smoke', x, y, { depth: 36, scale: 0.72, tint: 0xffd8e8 });
    effects.burst('dot', x, y, 6, 60, { tint: 0xffb0cc, gravity: -20, duration: 0.6, scale: 0.6 });
  },
  omen({ stage }, x, y) {
    stage.effects.play('attackOmen', x, y - 14, { depth: 47 });
    stage.shake(0.16);
  },
  spike: raiseSpike,
  blood({ stage }, x, y, radius) {
    const height = stage.findHazard('blood', x)?.h ?? 70;
    stage.effects.play('bloodSpout', x, y + 2, { depth: 36, scaleX: radius / 24, scaleY: height / 138 });
    stage.effects.burst('dot', x, y - 10, 5, 140, {
      tint: 0xd02040,
      duration: 0.5,
      gravity: 300,
      scale: 0.6,
      lift: 60,
    });
    stage.shake(0.18);
  },
  sword: dropAncientSword,

  // biển và đảo Dạ Minh
  ...SEA_EFFECTS,

  // Trầm Thiên Cung
  ...ABYSS_EFFECTS,
};

/** Bụi đổi bên theo tọa độ để một dãy gai không tung bụi cùng một phía. */
const alternateSide = (x: number) => (x % 2 ? 1 : -1);

// ---------- Kiếm cổ ----------
function dropAncientSword(spells: SpellEffects, x: number, y: number) {
  const { effects, shake } = spells.stage;
  effects.play('fallingSword', x, y + 2, { depth: 27, duration: 0.6 });
  spells.dust(x, y, alternateSide(x), 1);
  spells.wave(x, y, 34, TEAL, 0.35);
  effects.burst('spark', x, y - 6, 6, 160, {
    tint: 0xc8fff4,
    additive: true,
    direction: UPWARD,
    spread: 2,
    lift: 0,
    gravity: 260,
    duration: 0.4,
  });
  shake(0.22);
}

// ---------- Thổ ----------
function raiseSpike(spells: SpellEffects, x: number, y: number, radius: number) {
  const { effects, shake, findHazard } = spells.stage;
  const height = findHazard('spike', x)?.h ?? 50;
  effects.play('stoneSpikes', x, y + 2, { depth: 27, scaleX: radius / 20, scaleY: height / 52 });
  spells.dust(x, y, alternateSide(x), 1);
  effects.burst('dot', x, y - 6, 5, 130, { tint: 0xa89cb8, duration: 0.5, gravity: 320, scale: 0.7 });
  shake(0.16);
}
