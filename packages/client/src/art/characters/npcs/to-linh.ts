import { ramp, rgb } from '../../drawing/colors';
import { sinTurn } from '../../drawing/math';
import { breatheIdle, NPC_POSE, npcLook, WOOD } from './npc-kit';
import type { NpcArt } from './npc-kit';

/** Nâng nhành linh thảo, tà áo và tóc mềm. */
export const toLinh: NpcArt = {
  clip: {
    pose: t =>
      breatheIdle(
        {
          ...NPC_POSE,
          upperArm: 0.95 + sinTurn(t) * 0.06,
          forearm: -0.35 + sinTurn(t, 0.1) * 0.12,
          backUpperArm: 1.3,
          backForearm: 0.2,
          lean: 0.02 + sinTurn(t) * 0.025,
          headX: sinTurn(t) * 0.4,
        },
        t,
      ),
    wind: t => [-90 - 70 * sinTurn(t * 2), -20 * sinTurn(t)],
  },
  look: npcLook(
    ramp('#3f8a74', '#66b89c', '#b4ead2'),
    ramp('#2a1c26', '#463242', '#6e5468'),
    ramp('#d89cae', '#f4ccd8', '#fff0f4'),
    {
      loose: 0.8,
      front: (r, j, t) => {
        const { x, y } = j.hand;
        const s = sinTurn(t * 2) * 0.6;
        r.line(x, y, x + 1 + s, y - 8, rgb('#4f8a46'));
        for (const [a, b] of [
          [-3, -5],
          [3, -6],
          [-2, -8],
        ]) {
          r.line(x + 0.6 + s * 0.6, y + b + 2, x + a + 0.6 + s, y + b, rgb('#6fd05a'), 2);
        }
        r.ellipse(x + 1 + s, y - 10, 2.2, 2, ramp('#5fb8d8', '#9fe8ff', '#ffffff'));
        const q = (t * 3) % 1;
        r.dot(x + 1 + s + sinTurn(q) * 3, y - 12 - q * 8, rgb('#c8f8ff', 1 - q));
      },
      face: (r, j) => {
        const { x, y } = j.head;
        for (const [a, b] of [
          [-5, -5],
          [-3, -6],
          [-4, -7.4],
          [-6, -7],
        ]) {
          r.dot(x + a, y + b, rgb('#ff9cb4'));
        }
        r.dot(x - 4.4, y - 6, rgb('#ffe8a0')).dot(x + 3, y + 2.6, rgb('#d0504c'));
      },
      behind: (r, j) => {
        r.beginPart()
          .ellipse(j.hip.x - 6, j.hip.y + 2, 4.6, 3.8, WOOD)
          .line(j.hip.x - 9, j.hip.y, j.hip.x - 3, j.hip.y, rgb('#a87e54'));
        for (const d of [-8, -6, -4]) {
          r.ellipse(j.hip.x + d, j.hip.y - 1.6, 1.6, 1.4, ramp('#3f8a38', '#68b84e', '#a8e078'));
        }
      },
    },
  ),
};
