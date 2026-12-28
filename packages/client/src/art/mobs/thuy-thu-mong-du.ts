import { BASE_POSE, runLegs } from '../characters/pose';
import type { Pose } from '../characters/pose';
import type { BodyLook, Joints } from '../characters/skeleton';
import { ramp, rgb } from '../drawing/colors';
import { pulse, sinTurn } from '../drawing/math';
import { WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import { breatheStanding, keyedClip, rigClip } from './humanoid-kit';
import type { MobArt } from './mob-art';

const SHIRT = ramp('#a8b4bc', '#e4ecec', '#ffffff');
const STRIPE = rgb('#38587c');
const CAP = ramp('#24405c', '#3c6890', '#7cb0d0');
const PILLOW = ramp('#b8a890', '#ece0c8', '#fffdf0');
const SKIN = ramp('#8c7480', '#c0a4a4', '#e8d4cc');

const LOOK: BodyLook = {
  robe: SHIRT,
  pants: ramp('#4c5870', '#7484a0', '#a8b8cc'),
  skin: SKIN,
  hair: ramp('#2c2428', '#4c4044', '#746468'),
  sash: ramp('#7c3428', '#b45440', '#e08c70'),
  boot: SKIN,
  collar: STRIPE,
  eye: rgb('#231a2c'),
  glint: false,
  knot: false,
  wide: 1,
  face: drawSleepyHead,
  front: drawStripesAndPillow,
};

/** Hai tay chìa thẳng ra trước, mắt nhắm, đầu ngoẹo. */
const SLEEPWALK: Pose = {
  ...BASE_POSE,
  lean: -0.04,
  headX: 0.8,
  headY: 1.2,
  upperArm: 0.25,
  forearm: 0.1,
  backUpperArm: 0.1,
  backForearm: -0.05,
  frontFootX: 3,
  backFootX: -3,
  blink: 1,
};
const SWUNG: Partial<Pose> = { x: 3, y: 1.4, lean: 0.34, frontFootX: 7, backFootX: -5 };

/** Thủy Thủ Mộng Du: người trên tàu Phúc Lộc, ngủ mà vẫn đi, ôm gối quật người cản đường. */
export const thuyThuMongDu: MobArt = {
  w: 84,
  h: 72,
  walkDuration: 0.98,
  dissolveColor: '#c8f0ff',
  rig: () => ({
    look: LOOK,
    clips: {
      idle: rigClip(t =>
        breatheStanding({ ...SLEEPWALK, headX: 0.8 + sinTurn(t) * 0.6, lean: sinTurn(t) * 0.05 }, t, 1.6),
      ),
      walk: rigClip(
        t => runLegs({ ...SLEEPWALK, lean: 0.05 + sinTurn(t) * 0.05, upperArm: 0.2 + sinTurn(t * 2) * 0.08 }, t, 0.42),
        t => [-90, 30 * sinTurn(t)],
      ),
      wind: keyedClip(SLEEPWALK, [
        [0, {}],
        [0.6, { upperArm: -1.5, forearm: -1.9, backUpperArm: -1.3, backForearm: -1.8, lean: -0.18, y: -0.6 }, 'out'],
        [1, { upperArm: -1.7, forearm: -2.1, backUpperArm: -1.5, backForearm: -2, lean: -0.24, y: -1 }],
      ]),
      act: keyedClip(
        SLEEPWALK,
        [
          [0, { upperArm: -1.6, forearm: -2, backUpperArm: -1.4, backForearm: -1.9, lean: -0.2 }],
          [0.26, { ...SWUNG, upperArm: 0.7, forearm: 0.6, backUpperArm: 0.6, backForearm: 0.5 }, 'snap'],
          [0.62, { ...SWUNG, upperArm: 0.8, forearm: 0.7, backUpperArm: 0.7, backForearm: 0.6 }],
          [1, {}],
        ],
        t => [t < 0.4 ? -700 : -60, 0],
      ),
      hurt: keyedClip(SLEEPWALK, [
        [0, { lean: -0.36, x: -3, headX: -1.6, headY: 0, upperArm: 0.6, forearm: -0.3 }],
        [1, {}],
      ]),
    },
  }),
};

/** Mũ ngủ dài thượt có quả bông, và cái bong bóng phập phồng ở mũi. */
function drawSleepyHead(raster: Raster, { head }: Joints, progress: number) {
  const { x, y } = head;
  const sway = sinTurn(progress) * 1.6;
  raster.beginPart().polygon([x - 6.6, y - 2.6, x - 1, y - 10.4, x + 5.6, y - 3.6], CAP, 1.4);
  raster
    .beginPart()
    .capsule(x - 2, y - 8, 3, x - 9, y - 7.4 + sway * 0.3, 2.2, CAP)
    .capsule(x - 9, y - 7.4 + sway * 0.3, 2.2, x - 13 + sway * 0.4, y - 1.6 + sway * 0.3, 1.4, CAP);
  raster.beginPart().ellipse(x - 13.4 + sway * 0.4, y + sway * 0.3, 2.2, 2.2, PILLOW);
  raster.beginPart().capsule(x - 6.4, y - 3, 1.3, x + 5.6, y - 3.8, 1.3, SHIRT);
  raster
    .line(x + 1, y + 0.8, x + 2.8, y + 1.2, rgb('#3c2c38'))
    .line(x + 4.6, y + 1.1, x + 5.8, y + 0.8, rgb('#3c2c38'));
  raster.dot(x + 3.6, y + 3.8, rgb('#7c4c50'));
  const size = 1 + pulse(progress) * 2.4;
  raster.ellipse(x + 6.6 + size, y + 2.4, size, size, [rgb('#7cc0dc', 0.75), rgb('#c0ecfc', 0.7), rgb('#ffffff', 0.9)]);
}

function drawStripesAndPillow(raster: Raster, { chest, hip, hand, backHand, elbow }: Joints) {
  for (const along of [0.06, 0.36, 0.66, 0.96]) {
    const x = chest.x + (hip.x - chest.x) * along;
    const y = chest.y + (hip.y - chest.y) * along;
    raster.line(x - 4, y + 0.6, x + 4, y, STRIPE);
  }
  raster.line(elbow.x - 1, elbow.y - 1.6, elbow.x + 0.4, elbow.y + 1.6, STRIPE);
  // gối kẹp giữa hai tay
  const x = (hand.x + backHand.x) / 2 + (hand.x - elbow.x) * 0.9;
  const y = (hand.y + backHand.y) / 2 + (hand.y - elbow.y) * 0.9;
  const angle = Math.atan2(hand.y - elbow.y, hand.x - elbow.x) + Math.PI / 2;
  raster.beginPart().ellipse(x, y, 7.4, 4.8, PILLOW, angle);
  for (const side of [-1, 1]) {
    const cornerX = x + Math.cos(angle) * side * 7;
    const cornerY = y + Math.sin(angle) * side * 7;
    raster.box(cornerX - 1, cornerY - 1, 2, 2, PILLOW[2]);
  }
  raster.dot(x, y, PILLOW[0]).dot(x + 1, y - 1, WHITE);
  raster.beginPart().ellipse(hand.x, hand.y, 1.7, 1.6, SKIN);
}
