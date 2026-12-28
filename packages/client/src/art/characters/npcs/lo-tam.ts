import { ramp, rgb } from '../../drawing/colors';
import { GOLD, WHITE } from '../../drawing/palette';
import type { Raster } from '../../drawing/raster';
import { poseTrack } from '../pose';
import { breatheIdle, NPC_POSE, npcLook, WOOD } from './npc-kit';
import type { NpcArt } from './npc-kit';

const HAIR = ramp('#1c1a22', '#38343e', '#66606c');
const IRON = ramp('#2e3642', '#525e70', '#98a6b8');
const LEATHER = ramp('#4a2e1e', '#7a4e30', '#a87848');
const ANCHOR = { x: 67, groundY: 61 };
/** Mỗi nhịp giũa đẩy tới ở những mốc này, tia lửa bắn theo. */
const STROKES = [0.08, 0.24, 0.4, 0.56];

/** Lò Tám: thợ rèn vai u, đeo phao gỗ quanh cổ vì sợ nước, giũa cái mỏ neo cao gần bằng người. */
export const loTam: NpcArt = {
  clip: {
    pose: t => {
      const push = { upperArm: 0.55, forearm: 0.1, lean: 0.22, x: 1 };
      const pull = { upperArm: 1.35, forearm: 0.25, lean: 0.1, x: 0 };
      const pose = poseTrack({ ...NPC_POSE, frontFootX: 5, backFootX: -5, backUpperArm: 0.9, backForearm: 0.2 }, [
        [0, pull],
        ...STROKES.flatMap((at): [number, typeof push][] => [
          [at + 0.04, push],
          [at + 0.13, pull],
        ]),
        [0.76, { upperArm: 1.1, forearm: -0.9, headX: 1, headY: 0.6 }],
        [0.9, { upperArm: 1.1, forearm: -0.9, headX: 1, headY: 0.6, blink: 1 }],
        [1, pull],
      ])(t);
      return breatheIdle(pose, t, 0.7);
    },
  },
  look: npcLook(ramp('#31505a', '#4e7a82', '#84b0b0'), HAIR, ramp('#7a5a2c', '#b48c48', '#e4c480'), {
    wide: 3,
    skin: ramp('#9c6242', '#cc8e64', '#ecb68c'),
    collar: rgb('#9c6242'),
    front: (r, j, t) => {
      const { x, y } = j.chest;
      // tạp dề da và chuỗi phao gỗ
      r.beginPart().polygon([x - 4, y + 1, x + 5, y + 1, x + 6, y + 15, x - 5, y + 15], LEATHER, 1.6);
      for (const [offsetX, offsetY] of [
        [-5, -2],
        [-2.6, 1.4],
        [1, 2.6],
        [4.4, 1],
      ]) {
        r.beginPart().ellipse(x + offsetX, y + offsetY, 2.1, 1.7, ramp('#b0522c', '#e08448', '#ffc48c'));
      }
      drawAnchor(r);
      const { hand } = j;
      r.beginPart().capsule(hand.x - 3, hand.y + 0.6, 1.3, hand.x + 1, hand.y, 1.3, WOOD);
      r.beginPart().capsule(hand.x + 2, hand.y, 0.9, hand.x + 11, hand.y - 1, 0.8, IRON);
      for (const at of STROKES) {
        drawSparks(r, hand.x + 11, hand.y - 1, (t - at) / 0.08);
      }
    },
    face: (r, j) => {
      const { x, y } = j.head;
      r.beginPart().polygon(
        [x - 3.4, y + 1.6, x + 0.4, y + 3.4, x + 5.6, y + 2, x + 4.8, y + 6.4, x + 0.6, y + 8, x - 3, y + 5.6],
        HAIR,
        1.2,
      );
      r.line(x + 1.2, y + 4, x + 4, y + 3.8, rgb('#b87a54'));
      // khăn thấm mồ hôi
      r.beginPart().capsule(x - 6, y - 4, 1.3, x + 5.6, y - 4, 1.3, ramp('#c8c0a8', '#ece6d0', '#ffffff'));
      r.line(x + 1.6, y - 1.8, x + 5, y - 1.6, HAIR[0], 2);
    },
  }),
};

/** Mỏ neo dựng đứng, thừng quấn quanh thân. */
function drawAnchor(r: Raster) {
  const { x, groundY } = ANCHOR;
  r.beginPart().capsule(x, groundY - 4, 1.8, x, groundY - 30, 1.5, IRON);
  r.beginPart().capsule(x - 7, groundY - 25, 1.2, x + 7, groundY - 25, 1.2, IRON);
  r.beginPart()
    .ellipse(x, groundY - 33, 3.4, 3.4, IRON)
    .ellipse(x, groundY - 33, 1.5, 1.5, WOOD);
  r.beginPart()
    .capsule(x - 11, groundY - 11, 1.2, x - 7, groundY - 4, 1.8, IRON)
    .capsule(x - 7, groundY - 4, 1.8, x, groundY - 1.6, 2.2, IRON)
    .capsule(x, groundY - 1.6, 2.2, x + 7, groundY - 4, 1.8, IRON)
    .capsule(x + 7, groundY - 4, 1.8, x + 11, groundY - 11, 1.2, IRON);
  for (const side of [-1, 1]) {
    r.beginPart().polygon(
      [x + side * 14.6, groundY - 8, x + side * 11, groundY - 17, x + side * 7, groundY - 9],
      IRON,
      1.4,
    );
  }
  for (let k = 0; k < 3; k++) {
    r.line(x - 2.4, groundY - 12 - k * 2.6, x + 2.4, groundY - 13.4 - k * 2.6, rgb('#d8bc84'), 2);
  }
}

function drawSparks(r: Raster, x: number, y: number, progress: number) {
  if (progress <= 0 || progress >= 1) return;
  for (let k = 0; k < 6; k++) {
    const angle = -2.4 + k * 0.42;
    const distance = 2 + progress * (6 + (k % 3) * 3);
    r.dot(
      x + Math.cos(angle) * distance,
      y + Math.sin(angle) * distance + progress * progress * 5,
      progress < 0.4 ? WHITE : GOLD[1],
    );
  }
}
