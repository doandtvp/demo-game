import { ramp, rgb } from '../../drawing/colors';
import { sinTurn } from '../../drawing/math';
import { GOLD, WHITE } from '../../drawing/palette';
import type { Raster } from '../../drawing/raster';
import { poseTrack } from '../pose';
import { breatheIdle, drawBeard, NPC_POSE, npcLook, WHITE_HAIR, WOOD } from './npc-kit';
import type { NpcArt } from './npc-kit';

const COAT = ramp('#26364c', '#40587a', '#7894b4');
const FLAME = ramp('#e8641c', '#ffb840', '#fff6c0');
const JAR = ramp('#4c3228', '#80583e', '#b88c62');

/** Lão Giữ Đèn: lưng còng, râu dài tới bụng, tay khum che ngọn đèn dầu. Gật gù mấy cái lại giật mình nhìn đèn. */
export const giuDen: NpcArt = {
  clip: {
    pose: t => {
      const cupped = { upperArm: 0.95, forearm: -0.28, backUpperArm: 0.8, backForearm: -0.42 };
      const pose = poseTrack({ ...NPC_POSE, ...cupped, lean: 0.24, y: 1.2, headY: 1 }, [
        [0, {}],
        [0.3, { headY: 1.4, blink: 1 }],
        [0.44, { headY: 3.4, headX: 1.4, lean: 0.3, blink: 1 }],
        [0.5, { headY: 2.4, headX: 1, lean: 0.28, blink: 1 }],
        [0.62, { headY: 4, headX: 1.8, lean: 0.33, blink: 1 }],
        [0.66, { headY: -0.2, headX: -0.6, lean: 0.16 }, 'snap'],
        [0.82, { headY: 0.4, headX: 0.2, lean: 0.2 }],
        [1, {}],
      ])(t);
      return breatheIdle(pose, t, 0.8);
    },
  },
  look: npcLook(COAT, WHITE_HAIR, ramp('#6c4a2c', '#9c7446', '#d0a870'), {
    skin: ramp('#a87454', '#d4a47e', '#f0cca8'),
    collar: rgb('#c8ccd4'),
    wide: 1.2,
    knot: false,
    behind: r => drawOilJars(r),
    front: (r, j, t) => {
      const { hand, backHand } = j;
      const x = (hand.x + backHand.x) / 2 + 1.6;
      const y = (hand.y + backHand.y) / 2 - 1;
      r.beginPart()
        .ellipse(x, y + 1, 3.6, 1.6, GOLD)
        .capsule(x, y + 2, 1, x, y + 3.6, 1.6, GOLD);
      const flicker = sinTurn(t * 7) * 0.5;
      r.beginPart().polygon([x - 1.8, y - 0.6, x + 1.8, y - 0.6, x + flicker, y - 6.4 - Math.abs(flicker)], FLAME, 0.8);
      r.dot(x, y - 1.6, WHITE).dot(x, y - 2.6, WHITE);

      r.beginPart().ellipse(hand.x + 0.4, hand.y, 1.7, 1.5, ramp('#a87454', '#d4a47e', '#f0cca8'));
    },
    face: (r, { head: { x, y } }, t) => {
      drawBeard(r, x, y + 3.2, 15, sinTurn(t * 2) * 0.8, WHITE_HAIR);
      // lông mày bạc rủ xuống che cả mắt
      r.line(x + 0.6, y - 2, x + 2.8, y - 1.2, WHITE_HAIR[1], 2).line(x + 5, y - 1.8, x + 6, y - 0.6, WHITE_HAIR[2]);
      // mũ len kéo sụp
      r.beginPart().ellipse(x - 0.8, y - 5, 6.8, 4.2, COAT);
      r.beginPart().capsule(x - 6.6, y - 3.4, 1.4, x + 5.4, y - 4, 1.3, ramp('#8c4030', '#bc6448', '#e89c78'));
      r.beginPart().ellipse(x - 2, y - 9.4, 1.8, 1.6, ramp('#8c4030', '#bc6448', '#e89c78'));
    },
  }),
};

/** Hai hũ dầu và cái ghế đẩu cạnh chỗ ông đứng. */
function drawOilJars(r: Raster) {
  const groundY = 61;
  for (const [x, size] of [
    [68, 1],
    [77, 0.74],
  ]) {
    r.beginPart()
      .ellipse(x, groundY - 6 * size, 6 * size, 6 * size, JAR)
      .capsule(x, groundY - 12 * size, 2.6 * size, x, groundY - 13.6 * size, 3 * size, JAR);
    r.line(x - 3 * size, groundY - 13.6 * size, x + 3 * size, groundY - 13.6 * size, WOOD[2], 2);
    r.line(x - 2, groundY - 7 * size, x + 2, groundY - 7 * size, rgb('#ffcf6a'));
  }
}
