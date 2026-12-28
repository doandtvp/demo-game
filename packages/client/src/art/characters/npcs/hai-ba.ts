import { ramp, rgb } from '../../drawing/colors';
import { sinTurn } from '../../drawing/math';
import { GOLD } from '../../drawing/palette';
import type { Raster } from '../../drawing/raster';
import { poseTrack } from '../pose';
import { breatheIdle, NPC_POSE, npcLook, WOOD } from './npc-kit';
import type { NpcArt } from './npc-kit';

const SCARF = ramp('#1f5a68', '#2f8a94', '#7ccac8');
const FISH = ramp('#8a5a34', '#c8965a', '#f2d49c');
const STRAW = ramp('#a8843c', '#dcbc6c', '#f8e6a8');

/** Hải Bà: chủ quán trọ vấn khăn chàm, nón đeo sau lưng, tay xách đèn, chốc chốc che mắt ngóng ra khơi. */
export const haiBa: NpcArt = {
  clip: {
    pose: t => {
      const pose = poseTrack({ ...NPC_POSE, upperArm: 1.25, forearm: 0.5, lean: 0.1 }, [
        [0, { backUpperArm: 1.75, backForearm: 1.2 }],
        [0.42, { backUpperArm: 1.75, backForearm: 1.2 }],
        [0.52, { backUpperArm: 0.1, backForearm: -1.35, headX: 0.8, lean: 0.16 }],
        [0.78, { backUpperArm: 0.05, backForearm: -1.4, headX: 1, lean: 0.16 }],
        [0.88, { backUpperArm: 1.75, backForearm: 1.2, headY: 0.8 }],
        [1, { backUpperArm: 1.75, backForearm: 1.2 }],
      ])(t);
      return breatheIdle(pose, t);
    },
  },
  look: npcLook(
    ramp('#2c3a5c', '#46598a', '#7288ba'),
    ramp('#8c8a8c', '#bcb8b6', '#eae6de'),
    ramp('#a04a24', '#d87838', '#f8b46c'),
    {
      wide: 1.6,
      skin: ramp('#b87c58', '#dca67c', '#f4caa0'),
      collar: rgb('#f0dcb0'),
      behind: (r, j) => {
        // nón lá đeo sau lưng
        const { x, y } = j.chest;
        r.beginPart().polygon([x - 13, y + 11, x - 12.4, y - 5, x - 4, y + 1.4, x - 6, y + 9], STRAW, 2);
        r.line(x - 11.6, y + 7, x - 8, y - 2, STRAW[0]).line(x - 9.4, y + 9, x - 6, y, STRAW[0]);
      },
      front: (r, j, t) => {
        // đèn lồng xách tay, đung đưa theo gió
        const { x, y } = j.hand;
        const swing = sinTurn(t * 2) * 1.4;
        r.line(x, y, x + 1 + swing * 0.4, y + 5, WOOD[0]);
        const lampX = x + 1 + swing;
        const lampY = y + 9.4;
        r.beginPart().ellipse(lampX, lampY, 4, 4.8, ramp('#d8602c', '#ffb050', '#fff2b8'));
        r.line(lampX - 2.4, lampY - 4.4, lampX + 2.4, lampY - 4.4, GOLD[1], 2)
          .line(lampX - 2.4, lampY + 4.4, lampX + 2.4, lampY + 4.4, GOLD[1], 2)
          .line(lampX, lampY - 3, lampX, lampY + 3, rgb('#ffe28a'));
        drawFishPole(r, 69, 61, t);
      },
      face: (r, j) => {
        const { x, y } = j.head;
        // khăn vấn hai vòng, vài sợi tóc bạc lọt ra
        r.beginPart().capsule(x - 6, y - 4.6, 2.2, x + 4.8, y - 5.2, 2, SCARF);
        r.beginPart().capsule(x - 5, y - 7.4, 1.8, x + 2.6, y - 7.8, 1.6, SCARF);
        r.beginPart().polygon([x - 7, y - 5, x - 10.6, y - 1, x - 8.6, y + 3, x - 6, y - 2], SCARF, 1.2);
        r.line(x + 4.6, y - 2.6, x + 5.4, y - 0.4, rgb('#eae6de'));
        // nếp nhăn khóe mắt và nụ cười
        r.dot(x + 5.6, y + 1.4, rgb('#b87c58')).line(x + 1.4, y + 3.6, x + 3.8, y + 3.2, rgb('#8c4a38'));
      },
    },
  ),
};

/** Sào phơi ba con cá khô trước quán. */
function drawFishPole(r: Raster, x: number, groundY: number, t: number) {
  r.beginPart().capsule(x, groundY, 1.2, x, groundY - 33, 1, WOOD);
  r.beginPart().capsule(x - 9, groundY - 31, 0.9, x + 10, groundY - 31.6, 0.9, WOOD);
  for (const [k, offset] of [-6.2, 6.4].entries()) {
    const fishX = x + offset + sinTurn(t + k * 0.3) * 0.8;
    const top = groundY - 30;
    r.line(x + offset, top, fishX, top + 3, WOOD[2]);
    r.beginPart()
      .polygon([fishX, top + 10, fishX + 3.6, top + 17, fishX, top + 14.6, fishX - 3.6, top + 17], FISH, 1)
      .ellipse(fishX, top + 7.4, 2.6, 4.6, FISH);
    r.dot(fishX + 1, top + 5, rgb('#33303c')).line(fishX - 1.6, top + 8, fishX + 1.6, top + 8, FISH[0]);
  }
}
