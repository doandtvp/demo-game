import { ramp, rgb } from '../../drawing/colors';
import { WHITE } from '../../drawing/palette';
import { poseTrack } from '../pose';
import { NPC_POSE, npcLook, WOOD } from './npc-kit';
import type { NpcArt } from './npc-kit';

/** Nện búa lên đe. */
export const daiNguu: NpcArt = {
  clip: {
    pose: poseTrack({ ...NPC_POSE, frontFootX: 5, backFootX: -5, backUpperArm: 1.2, backForearm: 0.35 }, [
      [0, { upperArm: 0.9, forearm: 0.4 }],
      [0.12, { upperArm: -1.4, forearm: -2.1, lean: -0.12, y: -0.5 }],
      [0.2, { upperArm: 0.75, forearm: 0.35, lean: 0.24, y: 1.6, blink: 2 }, 'in'],
      [0.25, { upperArm: 0.5, forearm: 0, lean: 0.18, y: 1 }],
      [0.36, { upperArm: -1.4, forearm: -2.1, lean: -0.12, y: -0.5 }],
      [0.44, { upperArm: 0.75, forearm: 0.35, lean: 0.24, y: 1.6, blink: 2 }, 'in'],
      [0.5, { upperArm: 0.6, forearm: 0.2, lean: 0.16, y: 1 }],
      [0.62, { upperArm: 1.4, forearm: 0.9, backUpperArm: 0.4, backForearm: -1.4, headY: -0.4 }],
      [0.78, { upperArm: 1.4, forearm: 0.9, backUpperArm: 0.3, backForearm: -1.5, blink: 1 }],
      [1, { upperArm: 0.9, forearm: 0.4 }],
    ]),
  },
  look: npcLook(
    ramp('#5c2e22', '#8a4a36', '#b8694c'),
    ramp('#1e1512', '#33241e', '#5a4236'),
    ramp('#2a2220', '#453834', '#66564e'),
    {
      wide: 3,
      skin: ramp('#a86c48', '#d2946a', '#ecb48c'),
      collar: rgb('#5c2e22'),
      front: (r, j, t) => {
        const a = Math.atan2(j.hand.y - j.elbow.y, j.hand.x - j.elbow.x) - 0.5;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const { x, y } = j.hand;
        r.beginPart().capsule(x - c * 2, y - s * 2, 0.9, x + c * 8, y + s * 8, 0.9, WOOD);
        r.beginPart().capsule(
          x + c * 9 - s * -3.4,
          y + s * 9 + c * -3.4,
          2.6,
          x + c * 9 + s * -3.4,
          y + s * 9 - c * -3.4,
          2.6,
          ramp('#5a6472', '#8a96a6', '#c8d2de'),
        );
        const anvilX = 65;
        const anvilY = 61;
        r.beginPart().polygon(
          [
            anvilX - 4,
            anvilY,
            anvilX - 2.4,
            anvilY - 5,
            anvilX - 7,
            anvilY - 7,
            anvilX - 7,
            anvilY - 10,
            anvilX + 8,
            anvilY - 10,
            anvilX + 4,
            anvilY - 7,
            anvilX + 2.4,
            anvilY - 5,
            anvilX + 4,
            anvilY,
          ],
          ramp('#343a46', '#535c6c', '#8a94a6'),
        );
        const heat = 0.5 + 0.5 * Math.max(0, 1 - Math.min(Math.abs(t - 0.21), Math.abs(t - 0.45)) * 7);
        r.box(anvilX - 4, anvilY - 11.6, 7, 2, rgb(heat > 0.8 ? '#fff0b0' : heat > 0.6 ? '#ffb040' : '#e86830'));
        for (const h of [0.2, 0.44]) {
          const q = (t - h) / 0.09;
          if (q > 0 && q < 1) {
            for (let i = 0; i < 9; i++) {
              const g = -2.9 + i * 0.33;
              const d = 4 + q * (9 + (i % 3) * 3);
              r.dot(
                anvilX + Math.cos(g) * d,
                anvilY - 12 + Math.sin(g) * d + q * q * 7,
                q < 0.4 ? WHITE : rgb('#ffc050'),
              );
            }
          }
        }
      },
      face: (r, j) => {
        const { x, y } = j.head;
        r.beginPart().polygon(
          [x - 3, y + 2, x + 5.6, y + 1.4, x + 5, y + 6, x + 1, y + 8, x - 3, y + 6],
          ramp('#1e1512', '#33241e', '#5a4236'),
          1,
        );
        r.line(x + 1, y + 3.4, x + 4, y + 3.4, rgb('#b87a54'));
        r.beginPart().capsule(x - 6, y - 4.4, 1.2, x + 5.4, y - 4, 1.2, ramp('#8f2f2c', '#cf4a40', '#f0806c'));
      },
    },
  ),
};
