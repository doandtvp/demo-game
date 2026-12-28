import { ramp, rgb } from '../../drawing/colors';
import { sinTurn } from '../../drawing/math';
import type { Raster } from '../../drawing/raster';
import { poseTrack } from '../pose';
import { breatheIdle, NPC_POSE, npcLook, WOOD } from './npc-kit';
import type { NpcArt } from './npc-kit';

const APRON = ramp('#b8bcae', '#e8eadc', '#ffffff');
const CLAY = ramp('#6a4030', '#a0684a', '#d49c72');
const STONE = ramp('#4c5060', '#747a8c', '#a4acbc');
const STOVE = { x: 68, groundY: 61 };

/** Thẩm Sương: thầy thuốc, mẹ của Tô Linh. Tóc điểm bạc, mắt thâm quầng, tay không rời cái muôi nồi thuốc. */
export const thamSuong: NpcArt = {
  clip: {
    pose: t => {
      const stir = [0, 0.14, 0.28, 0.42].flatMap((at): [number, { upperArm: number; forearm: number }][] => [
        [at, { upperArm: 0.72, forearm: 0.28 }],
        [at + 0.07, { upperArm: 0.55, forearm: 0.02 }],
      ]);
      const pose = poseTrack({ ...NPC_POSE, lean: 0.1, backUpperArm: 1.35, backForearm: 0.5 }, [
        ...stir,
        // đưa tay áo lên quệt mắt
        [0.6, { upperArm: 0.72, forearm: 0.28, backUpperArm: 0.5, backForearm: -1.5, headY: 0.8, blink: 1 }],
        [0.74, { upperArm: 0.72, forearm: 0.28, backUpperArm: 0.4, backForearm: -1.6, headY: 0.8, blink: 1 }],
        [0.86, { upperArm: 0.72, forearm: 0.28 }],
        [1, { upperArm: 0.72, forearm: 0.28 }],
      ])(t);
      return breatheIdle(pose, t);
    },
    wind: t => [-60 - 40 * sinTurn(t * 2), 0],
  },
  look: npcLook(
    ramp('#2c5a64', '#4a848a', '#8ac0bc'),
    ramp('#322630', '#54424e', '#8a7680'),
    ramp('#a87888', '#d8a8b4', '#f4d4da'),
    {
      loose: 0.3,
      front: (r, j, t) => {
        const { chest, hip, hand } = j;
        r.beginPart().polygon(
          [chest.x - 2, chest.y + 2, chest.x + 4.4, chest.y + 2, hip.x + 6, hip.y + 9, hip.x - 3, hip.y + 9],
          APRON,
          1.4,
        );
        r.line(hip.x + 0.6, hip.y + 3, hip.x + 3.4, hip.y + 3, rgb('#7aa858')).dot(hip.x + 2, hip.y + 5, APRON[0]);
        drawStove(r, t);
        // muôi gỗ cắm vào nồi
        r.beginPart().capsule(hand.x, hand.y, 0.9, STOVE.x - 2 + (hand.x - 58) * 0.4, STOVE.groundY - 17, 0.9, WOOD);
      },
      face: (r, { head: { x, y } }) => {
        // hai lọn tóc bạc và một bông đào, giống bông trên tóc con gái
        r.line(x - 5, y - 5.6, x - 6, y + 0.6, rgb('#cfc8cc')).line(x + 2, y - 6.4, x + 4.6, y - 3.4, rgb('#cfc8cc'));
        for (const [dx, dy] of [
          [-5, -7],
          [-3.4, -7.6],
          [-4.2, -6],
        ]) {
          r.dot(x + dx, y + dy, rgb('#ff9cb4'));
        }
        r.line(x + 1.4, y + 1.7, x + 2.6, y + 1.9, rgb('#a87c8c', 0.8)).dot(x + 5, y + 1.8, rgb('#a87c8c', 0.8));
        r.dot(x + 3, y + 3.4, rgb('#b4605c'));
      },
    },
  ),
};

/** Bếp đá và nồi thuốc sôi, hơi bốc màu xanh. */
function drawStove(r: Raster, t: number) {
  const { x, groundY } = STOVE;
  r.beginPart().polygon([x - 9, groundY, x - 8, groundY - 9, x + 8, groundY - 9, x + 9, groundY], STONE, 1.8);
  r.beginPart().ellipse(x, groundY - 3.6, 4.2, 3, ramp('#c84818', '#ff9c34', '#ffec9c'));
  r.beginPart().ellipse(x, groundY - 12, 8, 5, CLAY);
  r.beginPart().ellipse(x, groundY - 16, 6.8, 1.8, ramp('#2c5a3c', '#5c9c5c', '#a4dc88'));
  for (let puff = 0; puff < 4; puff++) {
    const rise = (t * 3 + puff / 4) % 1;
    const width = 1.4 + rise * 2.6;
    r.ellipse(x - 2 + ((puff * 5) % 7) + sinTurn(rise + puff * 0.3) * 2, groundY - 19 - rise * 17, width, width * 0.8, [
      rgb('#b8e8c0', 0.5 - rise * 0.45),
      rgb('#d4f4d8', 0.5 - rise * 0.45),
      rgb('#f0fff0', 0.5 - rise * 0.45),
    ]);
  }
}
