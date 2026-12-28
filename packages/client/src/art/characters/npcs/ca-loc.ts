import { ramp, rgb } from '../../drawing/colors';
import { sinTurn } from '../../drawing/math';
import type { Raster } from '../../drawing/raster';
import { poseTrack } from '../pose';
import type { Joints } from '../skeleton';
import { breatheIdle, NPC_POSE, npcLook, WOOD } from './npc-kit';
import type { NpcArt } from './npc-kit';

const HAIR = ramp('#3a2c2a', '#6a5450', '#9c8478');
const ROPE = ramp('#8a6a38', '#c8a45c', '#f0d898');
const VEST = ramp('#5c2a22', '#8f4433', '#cc7a58');
const POST_HEIGHT = 41;
const GROUND_Y = 61;

/** Cả Lộc: lái tàu tự trói mình vào cọc buộc thuyền để khỏi đi theo đám mộng du, cứ gục xuống lại giật mình tỉnh. */
export const caLoc: NpcArt = {
  clip: {
    pose: t => {
      const tied = { upperArm: 2.05, forearm: 2.5, backUpperArm: 2.2, backForearm: 2.7 };
      const pose = poseTrack({ ...NPC_POSE, ...tied, frontFootX: 4, backFootX: -2.4 }, [
        [0, { headX: 0.4 }],
        [0.34, { headX: 1, headY: 0.8 }],
        [0.56, { headX: 2.6, headY: 2.6, lean: 0.12, blink: 1 }],
        [0.66, { headX: 2.8, headY: 3, lean: 0.14, blink: 1 }],
        [0.69, { headX: -0.8, headY: -0.6, lean: -0.05 }, 'snap'],
        [0.8, { headX: -0.4, headY: 0, lean: -0.02 }],
        [1, { headX: 0.4 }],
      ])(t);
      return breatheIdle(pose, t, 0.8);
    },
  },
  look: npcLook(ramp('#c2b28e', '#e6dabc', '#fffbea'), HAIR, ramp('#2c4c5c', '#467488', '#84b4c0'), {
    wide: 1.8,
    skin: ramp('#a06a48', '#d09a70', '#f0c49c'),
    collar: VEST[1],
    knot: false,
    behind: (r, j) => drawPost(r, j.chest.x - 6),
    front: (r, j, t) => {
      const { x, y } = j.chest;
      // áo gi lê hở ngực
      r.beginPart().polygon([x - 5, y - 2, x - 1.4, y - 2, x - 0.6, y + 11, x - 5.4, y + 11], VEST, 1.2);
      r.beginPart().polygon([x + 3, y - 2, x + 4.8, y - 1, x + 5.6, y + 11, x + 3, y + 11], VEST, 1.2);
      drawRopes(r, j, t);
    },
    face: (r, { head: { x, y } }) => {
      // ria mép rậm, quầng mắt thâm vì ba năm không ngủ
      r.line(x + 1, y + 3.4, x + 5, y + 3.2, HAIR[1])
        .dot(x + 0.4, y + 4.4, HAIR[1])
        .dot(x + 5.4, y + 4.2, HAIR[1]);
      r.line(x + 1.2, y + 1.6, x + 2.6, y + 1.8, rgb('#7c5068', 0.8)).dot(x + 5, y + 1.7, rgb('#7c5068', 0.8));
      // khăn buộc đầu của dân đi tàu
      r.beginPart().capsule(x - 6, y - 4.4, 1.9, x + 5.4, y - 5, 1.7, VEST);
      r.beginPart().polygon([x - 7, y - 5, x - 11, y - 3.4, x - 10, y + 0.6, x - 6.4, y - 2.4], VEST, 1);
    },
  }),
};

function drawPost(r: Raster, x: number) {
  r.beginPart().capsule(x, GROUND_Y - 1, 3.4, x, GROUND_Y - POST_HEIGHT, 3.2, WOOD);
  r.beginPart().ellipse(x, GROUND_Y - POST_HEIGHT - 1, 4.4, 2.2, WOOD);
  for (const height of [8, 19, 30]) {
    r.line(x - 1, GROUND_Y - height, x - 0.4, GROUND_Y - height - 6, WOOD[0]);
  }
}
/** Bốn vòng thừng quấn chặt cả người lẫn cọc, đầu thừng thừa đung đưa. */
function drawRopes(r: Raster, { chest, hip }: Joints, t: number) {
  const top = chest.y + 0.5;
  for (let turn = 0; turn < 4; turn++) {
    const y = top + turn * ((hip.y - top) / 3.4);
    r.beginPart().capsule(chest.x - 9, y + 0.8, 1, chest.x + 5.4, y - (turn % 2 ? 0.6 : -0.4), 1, ROPE);
    for (let strand = 0; strand < 4; strand++) {
      r.dot(chest.x - 6 + strand * 3.2, y + 0.4, ROPE[0]);
    }
  }
  const knotX = chest.x + 1.6;
  const knotY = top + 6.4;
  const swing = sinTurn(t) * 1.2;
  r.beginPart().ellipse(knotX, knotY, 2, 1.8, ROPE);
  r.line(knotX, knotY + 1, knotX - 1.4 + swing, knotY + 6.6, ROPE[1]).line(
    knotX + 0.6,
    knotY + 1,
    knotX + 2 + swing,
    knotY + 5.4,
    ROPE[2],
  );
}
