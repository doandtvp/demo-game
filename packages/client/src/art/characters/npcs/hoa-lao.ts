import { ramp, rgb } from '../../drawing/colors';
import { sinTurn } from '../../drawing/math';
import { GOLD } from '../../drawing/palette';
import { poseTrack } from '../pose';
import { breatheIdle, NPC_POSE, npcLook, WOOD } from './npc-kit';
import type { NpcArt } from './npc-kit';

/** Hỏa Lão: thợ rèn già râu đỏ, kính đồng trên trán, quạt lò. */
export const hoaLao: NpcArt = {
  clip: {
    pose: t => {
      const pose = poseTrack({ ...NPC_POSE, frontFootX: 5, backFootX: -5, lean: 0.12 }, [
        [0, { upperArm: 0.95, forearm: 0.35 }],
        [0.1, { upperArm: 0.3, forearm: -0.5 }],
        [0.2, { upperArm: 0.95, forearm: 0.35 }],
        [0.3, { upperArm: 0.3, forearm: -0.5 }],
        [0.4, { upperArm: 0.95, forearm: 0.35 }],
        [0.55, { upperArm: 1.2, forearm: 0.8, backUpperArm: 0.5, backForearm: -1.3 }],
        [0.68, { upperArm: 1.2, forearm: 0.8, backUpperArm: 0.45, backForearm: -1.4, blink: 1 }],
        [0.8, { upperArm: 0.95, forearm: 0.35 }],
        [0.9, { upperArm: 0.3, forearm: -0.5 }],
        [1, { upperArm: 0.95, forearm: 0.35 }],
      ])(t);
      return breatheIdle(pose, t);
    },
  },
  look: npcLook(
    ramp('#2c3440', '#465466', '#74869a'),
    ramp('#6c1e14', '#b43c22', '#f07a48'),
    ramp('#8a5a24', '#c88a3c', '#f0c070'),
    {
      bald: true,
      wide: 2.6,
      skin: ramp('#a4603c', '#d08c60', '#f0b888'),
      collar: rgb('#ffcf70'),
      knot: false,
      front: (r, j, t) => {
        const { x, y } = j.hand;
        r.beginPart().capsule(x, y, 0.9, x + 4, y - 3, 0.9, WOOD);
        r.beginPart()
          .ellipse(x + 8, y - 6, 5.4, 4.6, ramp('#a8803c', '#dcb868', '#fbe6a8'), -0.7)
          .line(x + 5, y - 3.4, x + 11, y - 9, rgb('#a8803c'))
          .line(x + 5, y - 3.4, x + 12, y - 5, rgb('#a8803c'))
          .line(x + 5, y - 3.4, x + 6.6, y - 10, rgb('#a8803c'));
        const furnaceX = 68;
        const furnaceY = 61;
        const f = 0.6 + 0.4 * Math.abs(sinTurn(t * 5));
        r.beginPart().polygon(
          [
            furnaceX - 8,
            furnaceY,
            furnaceX - 9,
            furnaceY - 9,
            furnaceX - 6,
            furnaceY - 14,
            furnaceX + 7,
            furnaceY - 14,
            furnaceX + 10,
            furnaceY - 9,
            furnaceX + 9,
            furnaceY,
          ],
          ramp('#4a3c3c', '#6e5c58', '#9a8680'),
          1.6,
        );
        r.ellipse(furnaceX, furnaceY - 6, 4.6, 4, ramp('#e04818', '#ffa030', '#fff0a0'));
        r.line(furnaceX - 8, furnaceY - 13.4, furnaceX + 8, furnaceY - 13.4, GOLD[1], 2);
        for (let k = 0; k < 6; k++) {
          const v = (t * 4 + k / 6) % 1;
          r.box(
            furnaceX - 4 + ((k * 3.7) % 9) + sinTurn(v + k * 0.2) * 1.4,
            furnaceY - 15 - v * 14 * f,
            2,
            2,
            rgb(v < 0.35 ? '#fff0a0' : v < 0.7 ? '#ff9a30' : '#d03a18', 1 - v * 0.7),
          );
        }
      },
      face: (r, j, t) => {
        const { x, y } = j.head;
        const brick = ramp('#5c1810', '#a83420', '#e87040');
        r.beginPart().polygon(
          [
            x - 3.6,
            y + 3.4,
            x + 0.6,
            y + 4.6,
            x + 5.6,
            y + 3.6,
            x + 5,
            y + 7,
            x + 2.6 + sinTurn(t * 2) * 0.6,
            y + 13,
            x - 0.6,
            y + 9.6,
            x - 3.4,
            y + 7,
          ],
          brick,
          1.6,
        );
        r.line(x + 0.4, y + 2.6, x + 5.8, y + 2.2, brick[1], 2)
          .line(x + 1.6, y + 4.6, x + 4, y + 4.4, rgb('#4a1810'))
          .line(x + 1, y + 7, x + 1.6, y + 10, brick[0])
          .line(x + 3.4, y + 6.4, x + 3, y + 10, brick[2])
          .ellipse(x + 4.8, y + 1, 1.2, 1, ramp('#c06848', '#e89878', '#ffc0a0'));
        r.beginPart().capsule(x - 5.6, y - 5.2, 1, x + 5.6, y - 5.6, 1, WOOD);
        for (const d of [0.6, 4.6]) {
          r.beginPart()
            .ellipse(x + d, y - 6, 1.9, 1.9, GOLD)
            .ellipse(x + d, y - 6, 0.9, 0.9, ramp('#38a0c0', '#8ae8ff', '#ffffff'));
        }
        r.beginPart()
          .polygon([x - 6.4, y - 3, x - 2.6, y - 3.4, x - 3, y + 1, x - 4, y + 5, x - 7, y + 4], brick, 1.4)
          .line(x + 1, y - 2.6, x + 5, y - 2.4, brick[1]);
      },
    },
  ),
};
