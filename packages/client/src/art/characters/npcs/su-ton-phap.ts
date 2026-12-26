import { ramp, rgb } from '../../drawing/colors';
import { sinTurn } from '../../drawing/math';
import { GOLD, WHITE } from '../../drawing/palette';
import { breatheIdle, NPC_POSE, npcLook, WOOD } from './npc-kit';
import type { NpcArt } from './npc-kit';

/** Diệu Huyền Chân Quân: tóc búi cao cài trâm, áo tím sao, tay nâng quả cầu tinh tú, thư quyển bay quanh. */
export const suTonPhap: NpcArt = {
  clip: {
    pose: t =>
      breatheIdle(
        {
          ...NPC_POSE,
          upperArm: 0.75 + sinTurn(t) * 0.06,
          forearm: -0.55 + sinTurn(t, 0.1) * 0.1,
          backUpperArm: 2.1,
          backForearm: 0.9 + sinTurn(t, 0.3) * 0.12,
          lean: 0.01 + sinTurn(t) * 0.02,
          headX: sinTurn(t) * 0.4,
        },
        t,
        0.7,
      ),
    wind: t => [-120 - 90 * sinTurn(t * 2), -30 * sinTurn(t)],
  },
  look: npcLook(
    ramp('#3c2468', '#6844a4', '#a684e0'),
    ramp('#181226', '#2e2446', '#5a4a80'),
    ramp('#a88438', '#e4c068', '#fff0b8'),
    {
      collar: rgb('#e8c868'),
      loose: 1.7,
      wide: 3.6,
      behind: (r, j, t) => {
        const { x, y } = j.chest;
        for (let k = 0; k < 22; k++) {
          const a = (k / 22) * 6.283 + (t * 6.283) / 22;
          r.dot(
            x - 2 + Math.cos(a) * 17,
            y - 8 + Math.sin(a) * 17,
            rgb(k % 11 ? '#b89af0' : '#ffe8a0', k % 11 ? 0.75 : 1),
          );
        }
        for (let k = 0; k < 5; k++) {
          const a = k * 1.257 - 1.57 + t * 1.257;
          r.box(x - 3 + Math.cos(a) * 12, y - 9 + Math.sin(a) * 12, 2, 2, rgb('#e4d0ff', 0.9));
        }
        r.beginPart().polygon(
          [j.hip.x - 4, j.hip.y - 3, j.hip.x - 14 + sinTurn(t * 2) * 1.8, 57, j.hip.x - 7, 60, j.hip.x - 2, 60],
          ramp('#4c3084', '#8460c4', '#c0a4f0'),
          1.4,
        );
        for (const [a, b] of [
          [-7, 4],
          [-5, 9],
          [-9, 8],
        ]) {
          r.dot(j.hip.x + a, j.hip.y + b, rgb('#ffe8a0'));
        }
      },
      front: (r, j, t) => {
        const { x, y } = j.hand;
        const cy = y - 8 + sinTurn(t * 2) * 0.8;
        r.beginPart().ellipse(x + 1, cy, 4.4, 4.4, ramp('#38288c', '#6c6cf0', '#c8e0ff'));
        r.dot(x, cy - 2, WHITE)
          .dot(x + 2, cy + 1, rgb('#ffe8a0'))
          .dot(x - 1, cy + 1, rgb('#ffb0f0'));
        for (let k = 0; k < 3; k++) {
          const a = (t + k / 3) * 6.283;
          r.dot(x + 1 + Math.cos(a) * 6.6, cy + Math.sin(a) * 2.4, rgb('#ffe8a0'));
        }
        const sx = x + 14 + sinTurn(t) * 2;
        const sy = y - 6 + sinTurn(t * 2, 0.3) * 2;
        r.beginPart()
          .polygon(
            [sx - 4, sy - 5, sx + 3, sy - 6, sx + 4, sy + 4, sx - 3, sy + 5],
            ramp('#b89c6c', '#f0e0b8', '#fffbe8'),
            0.6,
          )
          .capsule(sx - 4, sy - 5, 1, sx + 3, sy - 6, 1, WOOD)
          .capsule(sx - 3, sy + 5, 1, sx + 4, sy + 4, 1, WOOD);
        for (const d of [-2, 0, 2]) {
          r.line(sx - 2, sy + d, sx + 2, sy + d - 0.6, rgb('#7a5a90'));
        }
      },
      face: (r, j, t) => {
        const { x, y } = j.head;
        r.beginPart()
          .ellipse(x - 2, y - 8, 3.6, 3.2, ramp('#181226', '#2e2446', '#5a4a80'))
          .capsule(x - 7, y - 9.6, 0.6, x + 4, y - 7.6, 0.6, GOLD)
          .ellipse(x + 4.4, y - 7.4, 1.2, 1.2, GOLD);
        for (let k = 0; k < 3; k++) {
          r.dot(x - 7 + sinTurn(t * 2, k * 0.1) * 0.5, y - 8 + k * 1.6, rgb(k % 2 ? '#ffd870' : '#c89af0'));
        }
        r.dot(x + 3.4, y - 3.4, rgb('#ff5a86')).dot(x + 3, y + 2.6, rgb('#d0406c'));
      },
    },
  ),
};
