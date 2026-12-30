/** Hình riêng của mỗi phái khi đánh thường. Hình của từng chiêu nằm ở cast-effects.ts. */
import type { ClassId } from '@ctl/shared';
import type { Point } from '../art/drawing/math';
import type { EffectId } from '../art/effects/effect-library';
import { AMBER, GOLD, LEAF, ROSE, SHADE, SKY, VIOLET } from './colors';
import { scatterPetals } from './music-effects';
import type { SpellEffects } from './spell-effects';

interface Swing {
  /** Nhịp thứ mấy trong ba nhịp liên hoàn, từ 0. */
  combo: number;
  /** Chỗ ra đòn, và chỗ đứng hiện giờ để hình đi theo người. */
  origin: Point;
  follow: () => Point;
  face: number;
  /** Đòn của chính mình thì vẽ đủ, của người khác vẽ nhạt hoặc bỏ bớt. */
  isMine: boolean;
  onGround: boolean;
}

/** Hình bao quanh người trong lúc hộ thân hay hóa thân. */
export interface Aura {
  /** Màu quả cầu khí; bỏ trống thì không vẽ cầu. */
  bubble?: number;
  /** Thứ bay quanh người và tia sáng nó để lại. */
  orbiter: EffectId;
  spark: number;
  /** Màu phủ lên thân người. */
  bodyTint?: number;
  /** Tượng dựng sau lưng; mỗi khung một mức rạn nứt, chịu đòn càng nhiều càng nứt. */
  statue?: EffectId;
}

interface ClassEffects {
  /** Màu chung của phái, dùng khi đông người quá phải vẽ gọn. */
  color: number;
  guard?: Aura;
  /** Phái có chiêu hóa thân (`form` trong bảng chiêu) thì có dòng này. */
  form?: Aura;
  swing: (spells: SpellEffects, swing: Swing) => void;
}

export const CLASS_EFFECTS: Record<ClassId, ClassEffects> = {
  // bổ chéo, đâm thẳng, rồi bật lên bổ dọc tới tận đất
  kiem: {
    color: SKY,
    guard: { bubble: 0xffffff, orbiter: 'orbitingSword', spark: SKY },
    swing(spells, { combo, origin, follow, face, isMine, onGround }) {
      const { effects, after, pressGrass } = spells.stage;
      const { x, y } = origin;
      const alpha = isMine ? 1 : 0.6;
      if (combo === 1) {
        effects.play('swordThrust', face * 12, -17, {
          follow,
          scaleX: face,
          scale: 0.86,
          delay: 0.08,
          depth: 34,
          alpha,
        });
        return;
      }
      if (combo !== 2) return;
      effects.play('swordSweep', x + face * 13, y - 20, {
        tint: 0xcdf0ff,
        scaleX: face,
        scale: 1.06,
        rotation: face * 0.35,
        delay: 0.13,
        alpha,
      });
      if (!isMine || !onGround) return;
      after(200, () => {
        const landX = x + face * 34;
        effects.play('swordImpact', landX, y + 1, { scale: 0.46, duration: 0.3, depth: 40 });
        effects.play('groundScar', landX, y + 2, { tint: SKY, scale: 0.8, depth: 9 });
        spells.dust(landX, y, face, 0.9);
        pressGrass(landX, y, 34, face);
      });
    },
  },
  // linh quang lóe ở đầu trượng
  phap: {
    color: VIOLET,
    swing(spells, { combo, follow, face, isMine }) {
      if (!isMine) return;
      const { effects } = spells.stage;
      effects.play('hit', face * 20, -20, { follow, tint: VIOLET, scale: 0.55, delay: 0.08 });
      // nhịp ba phất ra một lá bùa rồi mới bắn quả cầu lớn
      effects.play('talismanSlip', face * 14, -22, {
        follow,
        tint: 0xe8d4ff,
        vx: face * (combo === 2 ? 190 : 90),
        vy: combo === 2 ? 0 : -40,
        spin: face * 8,
        scale: combo === 2 ? 1.1 : 0.6,
        delay: 0.06,
        duration: combo === 2 ? 0.3 : 0.24,
        depth: 41,
      });
    },
  },
  // nhát thứ ba bổ thẳng xuống; đất vỡ thì luật chơi báo riêng bằng 'quake'
  the: {
    color: AMBER,
    guard: { bubble: 0xc8d8f0, orbiter: 'orbitingRock', spark: AMBER, bodyTint: 0xb0bcd4 },
    form: { orbiter: 'orbitingPlate', spark: GOLD, bodyTint: 0xffe08c, statue: 'goldenStatue' },
    swing(spells, { combo, origin, face, isMine, onGround }) {
      const { x, y } = origin;
      if (isMine && onGround) {
        spells.dust(x - face * 8, y, -face, 0.8);
      }
      if (combo !== 2) return;
      spells.stage.effects.play('axeCleave', x, y, {
        scaleX: face,
        scale: 0.58,
        delay: 0.1,
        alpha: isMine ? 0.9 : 0.5,
      });
    },
  },
  // dây cung bật; phát thứ ba dội ra một vòng khí
  cung: {
    color: LEAF,
    swing(spells, { combo, follow, face, isMine }) {
      if (!isMine) return;
      const { effects } = spells.stage;
      effects.play('hit', face * 18, -17, { follow, tint: LEAF, scale: 0.42, delay: 0.11 });
      if (combo === 2) {
        effects.play('cloudRing', face * 26, -17, {
          follow,
          tint: 0xe0ffd0,
          scaleX: face * 0.55,
          scaleY: 0.55,
          delay: 0.12,
          depth: 36,
        });
      }
    },
  },
  // mặt đàn lóe sáng; nhịp quét thứ ba bật ra một vòng sóng
  cam: {
    color: ROSE,
    swing(spells, { combo, follow, face, isMine }) {
      if (!isMine) return;
      const { effects } = spells.stage;
      effects.play('hit', face * 12, -17, { follow, tint: ROSE, scale: 0.4, delay: 0.09 });
      if (combo === 2) {
        scatterPetals(spells, follow().x + face * 14, follow().y - 10, 4, face);
        effects.play('shockwave', face * 14, -17, {
          follow,
          tint: ROSE,
          rotation: Math.PI / 2,
          scale: 0.32,
          duration: 0.26,
          delay: 0.1,
        });
      }
    },
  },
  // nhát thứ ba phóng cả hai lưỡi theo xích nên vệt chém dài ra
  anh: {
    color: SHADE,
    form: { orbiter: 'orbitingGhost', spark: SHADE, bodyTint: 0xd0b8ff },
    swing(spells, { combo, origin, face, isMine }) {
      if (combo !== 2) return;
      const { effects, kick } = spells.stage;
      const alpha = isMine ? 1 : 0.5;
      effects.play('moonSlash', origin.x + face * 34, origin.y - 18, {
        scaleX: face * 0.42,
        scaleY: 0.46,
        rotation: face * 0.24,
        delay: 0.05,
        duration: 0.3,
        depth: 41,
        alpha,
      });
      effects.play('moonSlash', origin.x + face * 34, origin.y - 12, {
        scaleX: face * 0.42,
        scaleY: -0.4,
        rotation: -face * 0.2,
        delay: 0.11,
        duration: 0.3,
        depth: 41,
        alpha: alpha * 0.8,
      });
      if (isMine) kick(face * 2, 0);
    },
  },
};
