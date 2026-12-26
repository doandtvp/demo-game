import { ramp, rgb } from '../../drawing/colors';
import { sinTurn } from '../../drawing/math';
import { GOLD } from '../../drawing/palette';
import { breatheIdle, NPC_POSE, npcLook, WOOD } from './npc-kit';
import type { NpcArt } from './npc-kit';

/** Lâm Tịch: thủ môn bí cảnh, áo choàng lam thẫm, tay cầm đèn lồng, che nửa mặt. */
export const lamTich: NpcArt = {
  clip: {
    pose: t =>
      breatheIdle(
        {
          ...NPC_POSE,
          upperArm: 0.5 + sinTurn(t) * 0.03,
          forearm: 0.05 + sinTurn(t) * 0.05,
          backUpperArm: 1.9,
          backForearm: 1.7,
          lean: 0.03,
          headX: t > 0.3 && t < 0.5 ? -0.8 : 0,
        },
        t,
        0.6,
      ),
    wind: t => [-110 - 60 * sinTurn(t * 2), 0],
  },
  look: npcLook(
    ramp('#16283c', '#26425e', '#4a7090'),
    ramp('#0e1420', '#1c2638', '#3a4c68'),
    ramp('#1f6a78', '#3aa4b0', '#a0f0ec'),
    {
      collar: rgb('#58d0d0'),
      loose: 1.1,
      behind: (r, j, t) => {
        const { x, y } = j.chest;
        const q = sinTurn(t * 2) * 1.4;
        r.beginPart()
          .polygon(
            [x - 6, y - 4, x + 4, y - 4, x + 3, 58, x - 3 + q, 60, x - 9 + q, 57, x - 13 + q * 1.4, 60, x - 11, y + 8],
            ramp('#101c2c', '#1c3248', '#34546e'),
            2.4,
          )
          .line(x - 7, y + 6, x - 8 + q, 56, rgb('#101c2c'));
      },
      front: (r, j, t) => {
        const { x, y } = j.hand;
        const sw = sinTurn(t * 2) * 1;
        r.beginPart().capsule(x - 3, y + 1, 0.8, x + 8, y - 3, 0.8, WOOD);
        r.line(x + 8, y - 3, x + 8 + sw, y + 3, rgb('#c8b890'));
        const lx = x + 8 + sw;
        const ly = y + 8;
        r.beginPart().ellipse(lx, ly, 4.6, 5.2, ramp('#1f7a88', '#5ce0dc', '#e8ffff'));
        r.box(lx - 2, ly - 6.4, 5, 2, GOLD[1])
          .box(lx - 2, ly + 4.6, 5, 2, GOLD[1])
          .line(lx, ly + 6.6, lx + sw, ly + 11, rgb('#d03048'))
          .line(lx - 2.6, ly - 3, lx - 2.6, ly + 3, rgb('#1f7a88'))
          .line(lx + 2.4, ly - 3, lx + 2.4, ly + 3, rgb('#1f7a88'));
        for (let k = 0; k < 3; k++) {
          const v = (t * 2 + k / 3) % 1;
          r.dot(lx - 3 + k * 3 + sinTurn(v + k) * 2, ly - 6 - v * 10, rgb('#a0fff4', 1 - v));
        }
      },
      face: (r, j) => {
        const { x, y } = j.head;
        r.beginPart().polygon(
          [x - 3, y + 0.6, x + 6, y + 0.4, x + 5, y + 5, x + 1, y + 6.6, x - 3, y + 4],
          ramp('#16283c', '#2c4c6a', '#4a7090'),
          1,
        );
        r.line(x - 1, y + 1, x + 5.4, y + 0.8, rgb('#58d0d0'));
        r.beginPart().polygon(
          [
            x - 8,
            y + 3,
            x - 7.4,
            y - 5,
            x - 3,
            y - 9,
            x + 3,
            y - 8.4,
            x + 5.6,
            y - 4,
            x + 2,
            y - 5.4,
            x - 3,
            y - 4.6,
            x - 4.6,
            y + 1,
            x - 4.4,
            y + 5,
          ],
          ramp('#101c2c', '#223c56', '#3c6080'),
          1.4,
        );
      },
    },
  ),
};
