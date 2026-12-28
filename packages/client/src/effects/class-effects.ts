/** Hình riêng của mỗi phái khi đánh thường. Hình của từng chiêu nằm ở cast-effects.ts. */
import type { ClassId } from '@ctl/shared';
import type { Point } from '../art/drawing/math';
import { GOLD, SKY, VIOLET } from './colors';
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

interface ClassEffects {
  /** Màu chung của phái, dùng khi đông người quá phải vẽ gọn. */
  color: number;
  swing: (spells: SpellEffects, swing: Swing) => void;
}

export const CLASS_EFFECTS: Record<ClassId, ClassEffects> = {
  // nhát thứ ba quét một vòng lớn
  kiem: {
    color: SKY,
    swing(spells, { combo, origin, face, isMine, onGround }) {
      if (combo !== 2) return;
      const { x, y } = origin;
      const alpha = isMine ? 1 : 0.6;
      spells.stage.effects.play('swordSweep', x + face * 10, y - 17, {
        tint: GOLD,
        scaleX: face,
        delay: 0.09,
        duration: 0.2,
        alpha,
      });
      if (isMine && onGround) {
        spells.dust(x + face * 4, y, -face);
      }
    },
  },
  // linh quang lóe ở đầu trượng
  phap: {
    color: VIOLET,
    swing(spells, { follow, face, isMine }) {
      if (!isMine) return;
      spells.stage.effects.play('hit', face * 20, -20, { follow, tint: VIOLET, scale: 0.55, delay: 0.08 });
    },
  },
};
