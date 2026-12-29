import { BASE_POSE } from '../characters/pose';
import type { Pose } from '../characters/pose';
import type { BodyLook, Joints } from '../characters/skeleton';
import { ramp, rgb } from '../drawing/colors';
import { sinTurn } from '../drawing/math';
import { CRIMSON, GOLD, WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import { breatheStanding, keyedClip, rigClip } from './humanoid-kit';
import { drawFinEar, drawFishTail, NACRE } from './mermaid-kit';
import type { FishTail } from './mermaid-kit';
import type { MobArt } from './mob-art';

const SKIN = ramp('#7ca4b4', '#c4e4e4', '#f4ffff');
const FIN = ramp('#5c48a0', '#9c84dc', '#e0d0ff');
const TAIL: FishTail = {
  skin: ramp('#1c5470', '#2f8ca0', '#7cdcd0'),
  fin: FIN,
  scales: rgb('#b8fff0'),
  length: 17,
  spread: 12,
};
const HORN = ramp('#a86848', '#f0c898', '#fff4d8');

const LOOK: BodyLook = {
  robe: ramp('#28446c', '#40709c', '#84b8d4'),
  pants: TAIL.skin,
  skin: SKIN,
  hair: ramp('#35246c', '#6448a8', '#ac90ec'),
  sash: GOLD,
  boot: TAIL.skin,
  collar: rgb('#f8e8c0'),
  eye: rgb('#1a2048'),
  glint: true,
  legless: true,
  knot: false,
  loose: 2,
  face: drawHead,
  front: drawConch,
};

/** Bơi sát mặt đất: hông cao hơn người đứng một chút, tay ôm tù và ốc trước ngực. */
const FLOAT: Pose = {
  ...BASE_POSE,
  y: -3,
  lean: 0.06,
  upperArm: 0.95,
  forearm: -0.45,
  backUpperArm: 0.9,
  backForearm: -0.2,
};
/** Tù và kề môi. */
const BLOWING: Partial<Pose> = { upperArm: 0.3, forearm: -1.15, backUpperArm: 0.4, backForearm: -0.75, blink: 1 };

/** Giao Nhân Nhạc Sư: tóc tím, đuôi lam, thổi tù và ốc cho đồng bọn lành vết thương. */
export const giaoNhanNhacSu: MobArt = {
  w: 88,
  h: 74,
  walkDuration: 0.9,
  dissolveColor: '#9cf0ff',
  hasHowl: true,
  rig: (_isLeader, groundY) => ({
    look: {
      ...LOOK,
      behind: (raster, joints, progress) => drawFishTail(raster, joints, groundY, progress, TAIL),
    },
    clips: {
      idle: rigClip(
        t => breatheStanding({ ...FLOAT, y: -3 + sinTurn(t) * 0.8 }, t),
        t => [-60, 60 * sinTurn(t)],
      ),
      walk: rigClip(
        t => ({ ...FLOAT, lean: 0.34, x: 2, y: -3.4 + sinTurn(t) * 1.2 }),
        t => [-420, 90 * sinTurn(t)],
      ),
      wind: keyedClip(FLOAT, [
        [0, {}],
        [0.5, { ...BLOWING, lean: -0.1 }, 'out'],
        [1, { ...BLOWING, lean: -0.24, headX: -0.8, headY: -0.6, glow: 0.6 }],
      ]),
      act: keyedClip(
        FLOAT,
        [
          [0, { ...BLOWING, lean: -0.24, glow: 0.6 }],
          [0.24, { ...BLOWING, lean: 0.3, x: 2, headX: 1, glow: 1 }, 'snap'],
          [0.64, { ...BLOWING, lean: 0.24, x: 1.6, glow: 0.4 }],
          [1, {}],
        ],
        t => [t < 0.4 ? -500 : -60, 0],
      ),
      // ngân một câu: ngửa mặt, tù và chĩa lên trời
      howl: keyedClip(
        FLOAT,
        [
          [0, {}],
          [0.45, { ...BLOWING, forearm: -1.4, lean: -0.16, y: -4.4, headY: -0.8, glow: 1 }, 'out'],
          [1, { ...BLOWING, forearm: -1.5, lean: -0.24, y: -5.4, headX: -0.6, headY: -1, glow: 1.6 }],
        ],
        t => [-80 + 90 * sinTurn(t * 2), -700],
      ),
      hurt: keyedClip(FLOAT, [
        [0, { lean: -0.44, x: -3, headX: -1.4, upperArm: 1.4, forearm: 0.4, blink: 1 }],
        [1, {}],
      ]),
    },
  }),
};

function drawHead(raster: Raster, joints: Joints) {
  drawFinEar(raster, joints, 6, FIN);
  // sao biển cài tóc
  const { x, y } = joints.head;
  raster
    .line(x - 2.4, y - 7.6, x + 1.6, y - 5.2, CRIMSON[2])
    .line(x + 1.4, y - 7.8, x - 1.8, y - 5, CRIMSON[2])
    .dot(x - 0.2, y - 6.4, WHITE)
    .dot(x - 0.2, y - 8.6, CRIMSON[2]);
}

/** Tù và ốc xoắn: miệng loe chĩa ra trước, đuôi xoắn nhọn về phía mặt. */
function drawConch(raster: Raster, { hand, elbow }: Joints, progress: number, { glow }: Pose) {
  const tilt = Math.atan2(hand.y - elbow.y, hand.x - elbow.x);
  const angle = glow > 0 ? Math.min(-0.2, tilt * 0.5) : -0.5;
  const at = (along: number, across: number): [number, number] => [
    hand.x + Math.cos(angle) * along - Math.sin(angle) * across,
    hand.y - 1 + Math.sin(angle) * along + Math.cos(angle) * across,
  ];
  raster
    .beginPart()
    .capsule(...at(-4, 0), 0.8, ...at(1, 0), 2.4, HORN)
    .capsule(...at(1, 0), 2.6, ...at(6, 0), 4, HORN);
  raster.beginPart().ellipse(...at(8.4, 0), 2.4, 4.6, NACRE, angle);
  raster.ellipse(...at(8.8, 0), 1.2, 3, [CRIMSON[0], CRIMSON[1], CRIMSON[2]], angle);
  for (const along of [-1.6, 1.4, 4.4]) {
    raster.line(...at(along, -1.6 - along * 0.3), ...at(along + 1, 1.4 + along * 0.3), HORN[0]);
  }
  raster.beginPart().ellipse(hand.x, hand.y + 0.6, 1.6, 1.5, SKIN);
  if (glow < 0.5) return;
  // hơi thổi ra thành từng vòng sáng
  for (let ring = 0; ring < 3; ring++) {
    const reach = (progress * 2 + ring / 3) % 1;
    for (const side of [-1, 1]) {
      raster.dot(...at(11 + reach * 9, side * (3 + reach * 4)), rgb('#c8fff4', 1 - reach * 0.7));
      raster.dot(...at(12.4 + reach * 9, side * (1.4 + reach * 2)), rgb('#ffffff', 1 - reach * 0.7));
    }
  }
}
