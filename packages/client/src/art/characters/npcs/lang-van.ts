import { ramp, rgb } from '../../drawing/colors';
import { sinTurn } from '../../drawing/math';
import { breatheIdle, NPC_POSE, npcLook, WOOD } from './npc-kit';
import type { NpcArt } from './npc-kit';

/** Chắp tay sau lưng, áo tung trong gió, kiếm đeo lưng. */
export const langVan: NpcArt = {
  clip: {
    pose: t =>
      breatheIdle(
        { ...NPC_POSE, upperArm: 2.5, forearm: 2.9, backUpperArm: 2.3, backForearm: 2.7, lean: -0.05, headY: -0.4 },
        t,
        0.7,
      ),
    wind: t => [-420 - 160 * sinTurn(t * 2), -120 + 120 * sinTurn(t * 3)],
  },
  look: npcLook(
    ramp('#a4b8da', '#e4ecf8', '#ffffff'),
    ramp('#141726', '#262b42', '#4a5272'),
    ramp('#345aa8', '#5283d4', '#9cc0f4'),
    {
      collar: rgb('#5d86c8'),
      loose: 0.4,
      behind: (r, j) => {
        const { x, y } = j.chest;
        r.beginPart()
          .capsule(x - 9, y + 13, 1.4, x + 5, y - 7, 1.4, ramp('#3a4a78', '#5b6ea0', '#8c9fd0'))
          .capsule(x + 6, y - 8.6, 0.9, x + 9, y - 13, 0.9, WOOD)
          .line(x + 3.4, y - 9, x + 8, y - 6, rgb('#e8bc54'), 2);
      },
      face: (r, j) =>
        r.dot(j.head.x + 3, j.head.y - 3.4, rgb('#4f8fe0')).dot(j.head.x + 3, j.head.y - 4.4, rgb('#a8d0ff')),
    },
  ),
};
