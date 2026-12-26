import { ramp, rgb } from '../../drawing/colors';
import { sinTurn, smooth } from '../../drawing/math';
import { breatheIdle, drawBeard, NPC_POSE, npcLook, WHITE_HAIR } from './npc-kit';
import type { NpcArt } from './npc-kit';

/** Chống sào trúc, gật gù rồi giật mình. */
export const trucOng: NpcArt = {
  clip: {
    pose: t => {
      const nod = t < 0.7 ? smooth(t / 0.62) : 1 - smooth((t - 0.7) / 0.05);
      return breatheIdle(
        {
          ...NPC_POSE,
          upperArm: 0.8,
          forearm: 0.1,
          backUpperArm: 1.9,
          backForearm: 2.3,
          lean: 0.1 + nod * 0.12,
          headX: nod * 1.2,
          headY: nod * 1.8,
          blink: nod > 0.45 ? 1 : 0,
        },
        t,
      );
    },
  },
  look: npcLook(ramp('#41562f', '#62804a', '#94b46e'), WHITE_HAIR, ramp('#a08a54', '#ccb67e', '#ecdcae'), {
    knot: false,
    front: (r, j) => {
      const x = j.hand.x;
      r.beginPart().capsule(x, 61, 1.1, x - 1, 14, 0.9, ramp('#4f8a3c', '#7cb858', '#b8e088'));
      for (let y = 20; y < 60; y += 9) {
        r.line(x - 1.6, y, x + 1.4, y, rgb('#3f6a2f'));
      }
      for (const [a, b] of [
        [-6, 13],
        [5, 11],
        [-4, 19],
        [5, 18],
      ]) {
        r.beginPart().polygon([x - 1.4, 15, x - 0.4, 17, x + a, b], ramp('#3f8a38', '#68b84e', '#a8e078'));
      }
      r.ellipse(x, j.hand.y, 1.5, 1.5, ramp('#d6a07e', '#f2cfae', '#ffe4cc'));
    },
    face: (r, j, t) => {
      const { x, y } = j.head;
      drawBeard(r, x + 0.6, y + 3, 7, sinTurn(t * 2) * 0.6, WHITE_HAIR);
      r.beginPart().polygon(
        [x - 12, y - 1.6, x - 1, y - 10.4, x + 12, y - 2.4, x + 6, y - 1, x - 6, y - 0.4],
        ramp('#96763e', '#cfae6c', '#f0d8a0'),
        3,
      );
      r.line(x - 1, y - 10, x - 6, y - 1.4, rgb('#a8884c'))
        .line(x - 1, y - 10, x + 1, y - 1.4, rgb('#a8884c'))
        .line(x - 1, y - 10, x + 7, y - 2, rgb('#a8884c'));
    },
  }),
};
