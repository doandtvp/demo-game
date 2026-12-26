import { ramp, rgb } from '../../drawing/colors';
import { sinTurn } from '../../drawing/math';
import { breatheIdle, drawBeard, NPC_POSE, npcLook, SKIN } from './npc-kit';
import type { NpcArt } from './npc-kit';

/** Tô Mộc: hái thuốc gầy gò vừa thoát ngục, áo vá, tay ôm gùi rách. */
export const toMoc: NpcArt = {
  clip: {
    pose: t =>
      breatheIdle(
        {
          ...NPC_POSE,
          upperArm: 1.2,
          forearm: 0.3 + sinTurn(t) * 0.05,
          backUpperArm: 1.5,
          backForearm: 0.6,
          lean: 0.2,
          headX: 0.6,
          headY: 0.6 + (t > 0.55 && t < 0.7 ? sinTurn((t - 0.55) * 13) * 0.6 : 0),
          blink: t > 0.55 && t < 0.7 ? 1 : 0,
        },
        t,
        1.2,
      ),
  },
  look: npcLook(
    ramp('#3f5a4c', '#5f8068', '#8cac90'),
    ramp('#4c4648', '#7a7274', '#aaa2a2'),
    ramp('#6a5a3c', '#968258', '#c4b084'),
    {
      loose: 1.3,
      knot: false,
      behind: (r, j) => {
        const x = j.hip.x - 7;
        const y = j.hip.y - 6;
        r.beginPart().polygon(
          [x - 5, y - 6, x + 5, y - 6, x + 4, y + 6, x - 4, y + 6],
          ramp('#6a4a28', '#9a7444', '#c8a468'),
          1.4,
        );
        for (const d of [-3, 0, 3]) {
          r.line(x + d, y - 5, x + d * 0.8, y + 5, rgb('#6a4a28'));
        }
        r.line(x - 5, y - 1, x + 5, y - 1, rgb('#6a4a28'));
        for (const d of [-3, 0, 3]) {
          r.beginPart().ellipse(x + d, y - 7.4, 1.8, 1.8, ramp('#3f8a38', '#68b84e', '#a8e078'));
        }
      },
      front: (r, j) => {
        const point = j.chest;
        for (const [a, b, k] of [
          [-2, 3, '#8a6a4a'],
          [2, 6, '#7a8ca0'],
        ] as const) {
          r.box(point.x + a, point.y + b, 3, 3, rgb(k))
            .dot(point.x + a, point.y + b, rgb('#d8ccb0'))
            .dot(point.x + a + 2, point.y + b + 2, rgb('#d8ccb0'));
        }
        r.line(j.hand.x - 2, j.hand.y - 1, j.hand.x - 2, j.hand.y + 2, rgb('#8a8c98'), 2).ellipse(
          j.hand.x,
          j.hand.y,
          1.4,
          1.4,
          SKIN,
        );
        for (let k = 0; k < 3; k++) {
          r.dot(j.hand.x - 2, j.hand.y + 3 + k * 1.6, rgb('#a4a8b4'));
        }
      },
      face: (r, j, t) => {
        const { x, y } = j.head;
        drawBeard(r, x + 0.8, y + 3, 5, sinTurn(t * 2) * 0.4, ramp('#4c4648', '#7a7274', '#aaa2a2'));
        r.line(x - 6, y - 3.8, x + 5.4, y - 4, rgb('#d8ccb0'), 2);
        r.line(x + 1, y + 0.8, x + 3, y + 1, rgb('#c08a78'));
      },
    },
  ),
};
