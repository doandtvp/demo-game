import { ramp, rgb } from '../../drawing/colors';
import { sinTurn } from '../../drawing/math';
import { GOLD, WHITE } from '../../drawing/palette';
import { breatheIdle, drawBeard, NPC_POSE, npcLook, WHITE_HAIR, WOOD } from './npc-kit';
import type { NpcArt } from './npc-kit';

/** Kiếm Tôn Vô Trần: tóc bạc, áo trắng viền lam, một tay chắp sau lưng, tay kia dựng kiếm chỉ; ba thanh kiếm lượn sau lưng. */
export const suTonKiem: NpcArt = {
  clip: {
    pose: t =>
      breatheIdle(
        {
          ...NPC_POSE,
          upperArm: 1.05 + sinTurn(t) * 0.05,
          forearm: -0.95 + sinTurn(t, 0.1) * 0.08,
          backUpperArm: 2.4,
          backForearm: 2.8,
          lean: -0.05,
          headY: -0.4,
        },
        t,
        0.6,
      ),
    wind: t => [-260 - 130 * sinTurn(t * 2), -60 + 80 * sinTurn(t * 3)],
  },
  look: npcLook(ramp('#a8b8d4', '#eaf0fa', '#ffffff'), WHITE_HAIR, ramp('#2a4a90', '#4470c4', '#94b8f4'), {
    collar: rgb('#3f68b8'),
    loose: 1.5,
    wide: 3.4,
    behind: (r, j, t) => {
      const { x, y } = j.chest;
      for (let k = 0; k < 3; k++) {
        const a = -1.57 + (k - 1) * 0.42 + sinTurn(t) * 0.03;
        const bx = x - 4 + (k - 1) * 9;
        const by = y - 1 + sinTurn(t * 2, k * 0.25) * 1.6;
        const c = Math.cos(a);
        const s = Math.sin(a);
        r.beginPart()
          .polygon(
            [
              bx - s * 1.3,
              by + c * 1.3,
              bx + s * 1.3,
              by - c * 1.3,
              bx + c * 21 + s * 0.8,
              by + s * 21 - c * 0.8,
              bx + c * 24,
              by + s * 24,
              bx + c * 21 - s * 0.8,
              by + s * 21 + c * 0.8,
            ],
            ramp('#5a86b8', '#a8dcf8', '#ffffff'),
            0.7,
          )
          .line(bx, by, bx + c * 21, by + s * 21, WHITE);
        r.beginPart()
          .capsule(bx - s * 3, by + c * 3, 0.9, bx + s * 3, by - c * 3, 0.9, GOLD)
          .capsule(bx, by, 0.9, bx - c * 5, by - s * 5, 0.8, WOOD);
      }
      r.beginPart().polygon(
        [j.hip.x - 4, j.hip.y - 3, j.hip.x - 13 + sinTurn(t * 2) * 1.6, 58, j.hip.x - 4, 60],
        ramp('#8ea4c8', '#d4e0f2', '#ffffff'),
        1.4,
      );
    },
    front: (r, j, t) => {
      const { x, y } = j.hand;
      r.line(x, y, x + 0.4, y - 4, rgb('#f2cfae'), 2);
      const q = (t * 2) % 1;
      for (let k = 0; k < 4; k++) {
        const v = (q + k / 4) % 1;
        r.dot(x + sinTurn(v * 2 + k) * 3, y - 5 - v * 9, rgb('#a8e8ff', 1 - v));
      }
    },
    face: (r, j, t) => {
      const { x, y } = j.head;
      r.line(x + 1, y - 2, x + 3.4, y - 2.6, rgb('#d8d4cc'));
      drawBeard(r, x + 1.4, y + 3.4, 8, sinTurn(t * 2, 0.1) * 0.7, WHITE_HAIR);
      r.beginPart()
        .polygon([x - 4, y - 6, x - 2, y - 10.6, x + 0.6, y - 7, x + 1.4, y - 5.6], GOLD, 0.6)
        .dot(x - 1.4, y - 7, rgb('#8af0ff'));
      r.dot(x + 4, y - 3.6, rgb('#4f8fe0'));
    },
  }),
};
