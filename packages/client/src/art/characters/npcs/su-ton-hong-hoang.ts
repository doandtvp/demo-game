import { ramp, rgb } from '../../drawing/colors';
import { sinTurn } from '../../drawing/math';
import { WHITE } from '../../drawing/palette';
import { breatheIdle, drawBeard, NPC_POSE, npcLook, WOOD } from './npc-kit';
import type { NpcArt } from './npc-kit';

const FUR = ramp('#4a3628', '#7a5c42', '#b08c64');
const RED_HAIR = ramp('#5c2418', '#94422a', '#cc7444');
const STONE_BLADE = ramp('#5c6470', '#98a4b0', '#e4ecf4');
const TATTOO = rgb('#4a9cb0');

/** Man Tổ Thạch Kình: to như một tảng đá, râu tóc đỏ, choàng da gấu, một tay chống cây rìu đá cao gần bằng người. */
export const suTonHongHoang: NpcArt = {
  clip: {
    pose: t =>
      breatheIdle(
        {
          ...NPC_POSE,
          upperArm: 0.35 + sinTurn(t) * 0.04,
          forearm: 0.1 + sinTurn(t) * 0.05,
          backUpperArm: 2.3,
          backForearm: 0.5,
          frontFootX: 5.4,
          backFootX: -5.6,
          lean: -0.06,
          headY: -0.6,
        },
        t,
        1.3,
      ),
    wind: t => [-90 - 60 * sinTurn(t * 2), 20 * sinTurn(t)],
  },
  look: npcLook(FUR, RED_HAIR, ramp('#7a2a1c', '#b84a2c', '#e88458'), {
    skin: ramp('#a86c48', '#d2946a', '#ecb48c'),
    pants: ramp('#38302c', '#54483e', '#786858'),
    collar: rgb('#d2946a'),
    knot: false,
    loose: 2.4,
    wide: 5.4,
    front: (r, j) => {
      const { x, y } = j.hand;
      const top = y - 19;
      // cán rìu cắm xuống đất, lưỡi đá ở trên
      r.beginPart().capsule(x + 1, 61, 1.2, x + 1, top - 5, 1.2, WOOD);
      r.beginPart().polygon(
        [x + 2, top + 3, x + 9, top + 7, x + 11, top, x + 9, top - 7, x + 2, top - 3],
        STONE_BLADE,
        1.6,
      );
      r.beginPart().polygon([x, top + 2, x - 3.6, top + 3.6, x - 3.6, top - 3.6, x, top - 2], STONE_BLADE, 1);
      r.line(x + 9, top + 6, x + 11, top, WHITE).line(x + 11, top, x + 9, top - 6, WHITE);
      r.beginPart().capsule(x + 1, top - 2, 1.7, x + 1, top + 2, 1.7, ramp('#8a5a1c', '#e0a83c', '#fff0a8'));
      r.dot(x + 5, top, TATTOO)
        .dot(x + 6, top - 2, TATTOO)
        .dot(x + 6, top + 2, TATTOO);
      r.beginPart().ellipse(x, y, 2.1, 2, ramp('#a86c48', '#d2946a', '#ecb48c'));
    },
    face: (r, j, t) => {
      // khăn da gấu trên vai
      const { x: chestX, y: chestY } = j.chest;
      const sway = sinTurn(t * 2) * 0.4;
      r.beginPart()
        .capsule(chestX - 7, chestY - 1 + sway * 0.4, 3.1, chestX - 1, chestY - 2.6, 2.6, FUR)
        .capsule(chestX - 1, chestY - 2.6, 2.4, chestX + 5.4, chestY - 1, 2.4, FUR);
      for (const [dx, dy] of [
        [-9, 1.6],
        [-6, 2.4],
        [-3, 1],
        [3, 1.4],
        [6, 1.6],
      ]) {
        r.line(chestX + dx, chestY + dy, chestX + dx - 0.6, chestY + dy + 2 + sway, FUR[1]);
      }
      r.dot(chestX - 1, chestY + 2, WHITE)
        .dot(chestX + 1, chestY + 2.6, WHITE)
        .dot(chestX + 3, chestY + 2, WHITE);
      const { x, y } = j.head;
      drawBeard(r, x + 0.8, y + 2.8, 12, sinTurn(t * 2, 0.1) * 0.5, RED_HAIR);
      r.beginPart().capsule(x - 3.4, y + 1, 1.6, x + 0.4, y + 4.6, 1.8, RED_HAIR);
      r.line(x + 0.4, y - 2, x + 3, y - 2.2, RED_HAIR[0]).line(x + 4, y - 2.2, x + 5.4, y - 1.8, RED_HAIR[0]);
      // vệt vẽ mặt và băng trán da thú
      r.dot(x + 0.4, y + 2, TATTOO).dot(x + 1.4, y + 2.6, TATTOO);
      r.beginPart().capsule(x - 6, y - 4, 1.2, x + 5.4, y - 3.8, 1.2, FUR);
      r.dot(x + 1, y - 4, WHITE).dot(x + 3, y - 4, WHITE);
    },
  }),
};
