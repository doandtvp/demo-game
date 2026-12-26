import { ramp } from '../../drawing/colors';
import { sinTurn } from '../../drawing/math';
import { poseTrack } from '../pose';
import { breatheIdle, drawBeard, NPC_POSE, npcLook, WHITE_HAIR, WOOD } from './npc-kit';
import type { NpcArt } from './npc-kit';

/** Vuốt râu, tay chống gậy. */
export const mocLao: NpcArt = {
  clip: {
    pose: t => {
      const pose = poseTrack(NPC_POSE, [
        [0, { upperArm: 0.62, forearm: 0.2, backUpperArm: 1.8, backForearm: 1.4 }],
        [0.3, { upperArm: 0.62, forearm: 0.2, backUpperArm: 1.8, backForearm: 1.4 }],
        [0.42, { upperArm: 0.62, forearm: 0.2, backUpperArm: 0.75, backForearm: -0.45 }],
        [0.55, { upperArm: 0.62, forearm: 0.2, backUpperArm: 0.85, backForearm: 0.2 }],
        [0.68, { upperArm: 0.62, forearm: 0.2, backUpperArm: 0.75, backForearm: -0.45 }],
        [0.8, { upperArm: 0.62, forearm: 0.2, backUpperArm: 0.95, backForearm: 0.35 }],
        [0.92, { upperArm: 0.62, forearm: 0.2, backUpperArm: 1.8, backForearm: 1.4 }],
        [1, { upperArm: 0.62, forearm: 0.2, backUpperArm: 1.8, backForearm: 1.4 }],
      ])(t);
      return breatheIdle({ ...pose, lean: 0.16, headX: 1 }, t);
    },
  },
  look: npcLook(ramp('#4c3f2f', '#6f5d44', '#9c8662'), WHITE_HAIR, ramp('#2f5540', '#45765a', '#6fa684'), {
    front: (r, j) => {
      r.beginPart()
        .capsule(j.hand.x, 61, 0.9, j.hand.x + 0.6, j.hand.y - 14, 1, WOOD)
        .capsule(j.hand.x + 0.6, j.hand.y - 14, 1.6, j.hand.x + 4, j.hand.y - 16, 1.2, WOOD)
        .ellipse(j.hand.x - 0.6, j.hand.y - 15, 2.2, 1.8, WOOD);
      r.ellipse(j.hand.x, j.hand.y, 1.5, 1.5, ramp('#d6a07e', '#f2cfae', '#ffe4cc'));
    },
    face: (r, j, t) => {
      drawBeard(r, j.head.x + 0.4, j.head.y + 3, 11, sinTurn(t * 2, 0.1) * 0.8, WHITE_HAIR);
      r.line(j.head.x + 0.4, j.head.y - 2, j.head.x + 3, j.head.y - 1.6, WHITE_HAIR[1]);
    },
  }),
};
