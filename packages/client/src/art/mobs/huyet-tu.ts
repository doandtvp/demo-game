import { BASE_POSE, runLegs } from '../characters/pose';
import type { Pose } from '../characters/pose';
import type { BodyLook, Joints } from '../characters/skeleton';
import { flatRamp, ramp, rgb } from '../drawing/colors';
import { sinTurn, TAU } from '../drawing/math';
import { CRIMSON, GOLD, INK } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import { breatheStanding, keyedClip, rigClip, SPEAR_SHAFT, weaponAxis } from './humanoid-kit';
import type { MobArt } from './mob-art';

const HOOD = ramp('#280810', '#4c1220', '#7c2838');
const PORCELAIN = ramp('#c0b0a8', '#f4ece4', '#ffffff');
const BLOOD_ORB = ramp('#c81430', '#ff5068', '#ffe0e4');
const RED_EYE = rgb('#ff3a50');

const LOOK: BodyLook = {
  robe: ramp('#360c18', '#6c1a2c', '#a83a4c'),
  pants: flatRamp('#1c0a12'),
  skin: ramp('#b49a94', '#e0ccc4', '#fff2ec'),
  hair: HOOD,
  sash: GOLD,
  boot: ramp('#180a10', '#30161e', '#4c2830'),
  collar: GOLD[1],
  eye: RED_EYE,
  glint: false,
  bald: true,
  knot: false,
  wide: 1.2,
  behind: drawCape,
  face: drawHoodedMask,
  front: drawCrescentStaff,
};

const STANCE: Pose = {
  ...BASE_POSE,
  lean: 0.05,
  upperArm: 0.8,
  forearm: 0.1,
  weaponAngle: -1.5,
  backUpperArm: 1.5,
  backForearm: 0.2,
  frontFootX: 3,
  backFootX: -3.4,
};
const AFTER_SWING: Partial<Pose> = {
  x: 3,
  y: 1.6,
  frontFootX: 7,
  backFootX: -6,
  backUpperArm: 2.7,
  backForearm: 3,
};

/** Huyết Tu: giáo đồ áo trùm đỏ thẫm, mặt nạ sứ vẽ trăng khuyết, trượng lưỡi liềm. */
export const huyetTu: MobArt = {
  w: 92,
  h: 74,
  walkDuration: 0.62,
  dissolveColor: '#ff5a70',
  rig: () => ({
    look: LOOK,
    clips: {
      idle: rigClip(t => breatheStanding({ ...STANCE, upperArm: 0.8 + sinTurn(t) * 0.05 }, t)),
      walk: rigClip(
        t => runLegs({ ...STANCE, lean: 0.14 }, t, 0.6),
        t => [-300, 40 * sinTurn(t)],
      ),
      wind: keyedClip(
        STANCE,
        [
          [0, {}],
          [
            0.5,
            {
              ...{ upperArm: -1.05, forearm: -1.3, weaponAngle: -1.57, backUpperArm: -0.2, backForearm: -0.9 },
              ...{ y: -0.4, headY: -0.6, glow: 0.7 },
            },
            'out',
          ],
          [
            1,
            {
              ...{ upperArm: -1.2, forearm: -1.4, weaponAngle: -1.52, backUpperArm: -0.5, backForearm: -1.1 },
              ...{ y: -1, headY: -0.8, glow: 1.3 },
            },
          ],
        ],
        () => [-60, -700],
      ),
      act: keyedClip(
        STANCE,
        [
          [0, { upperArm: -1.1, forearm: -1.3, weaponAngle: -1.5, glow: 1.2 }],
          [0.25, { ...AFTER_SWING, upperArm: 0.3, forearm: 0.1, weaponAngle: -0.35, lean: 0.34, glow: 0.4 }, 'snap'],
          [0.6, { ...AFTER_SWING, upperArm: 0.35, forearm: 0.15, weaponAngle: -0.4, lean: 0.3 }],
          [1, {}],
        ],
        t => [t < 0.4 ? -900 : -80, 0],
      ),
      hurt: keyedClip(STANCE, [
        [0, { lean: -0.4, x: -3, headX: -1.4, upperArm: 0.5, forearm: 0 }],
        [1, {}],
      ]),
    },
  }),
};

function drawCape(raster: Raster, { head, chest, hip }: Joints, progress: number) {
  raster
    .beginPart()
    .polygon(
      [
        ...[head.x - 5, head.y - 1],
        ...[chest.x + 1, chest.y - 1],
        ...[hip.x - 3, hip.y + 6],
        ...[hip.x - 10 + sinTurn(progress) * 1.4, hip.y + 9],
        ...[chest.x - 8, chest.y + 4],
      ],
      HOOD,
      2,
    );
}

/** Mũ trùm và mặt nạ sứ: mắt xếch, trăng khuyết trên trán, vệt máu chảy từ mắt. */
function drawHoodedMask(raster: Raster, { head }: Joints) {
  const { x, y } = head;
  raster
    .beginPart()
    .ellipse(x - 1.4, y - 1, 7.6, 7.8, HOOD)
    .polygon([x - 4, y - 7, x - 11, y - 9, x - 7, y - 1], HOOD, 1)
    .polygon([x - 7, y + 4, x + 5, y + 4.6, x + 3, y + 8.6, x - 6, y + 9], HOOD, 1.4);
  raster.beginPart().ellipse(x + 1.8, y + 0.6, 4.7, 5.6, PORCELAIN);
  raster
    .line(x + 0.4, y - 0.6, x + 2.4, y + 0.4, INK, 2)
    .line(x + 6, y - 0.6, x + 4.6, y + 0.4, INK, 1)
    .dot(x + 1.6, y + 0.4, RED_EYE)
    .dot(x + 5, y + 0.4, RED_EYE);
  for (let k = 0; k < 8; k++) {
    const angle = 0.6 + k * 0.28;
    raster.dot(x + 3 + Math.cos(angle) * 2.2, y - 5 + Math.sin(angle) * 1.8, CRIMSON[1]);
  }
  raster
    .line(x + 2.6, y + 3.6, x + 4.6, y + 3.4, CRIMSON[1])
    .dot(x + 1.6, y + 2.4, CRIMSON[1])
    .dot(x + 1.6, y + 3.6, CRIMSON[1])
    .line(x - 6, y - 5, x + 1, y - 7.6, GOLD[1])
    .line(x + 1, y - 7.6, x + 5, y - 6, GOLD[1]);
}

/** Trượng lưỡi liềm, giữa liềm là viên huyết châu phình to khi vận công. */
function drawCrescentStaff(raster: Raster, joints: Joints, progress: number, { glow }: Pose) {
  const { hand } = joints;
  const at = weaponAxis(joints, hand);
  raster
    .beginPart()
    .capsule(...at(-15), 0.9, ...at(15), 0.9, SPEAR_SHAFT)
    .line(...at(-14, -0.6), ...at(14, -0.6), SPEAR_SHAFT[2]);
  raster.beginPart();
  for (let k = 0; k <= 12; k++) {
    const angle = -1.9 + (k / 12) * 3.8;
    const thickness = 0.6 + 1.5 * Math.sin((k / 12) * Math.PI);
    const color = k < 5 ? CRIMSON : GOLD;
    raster.ellipse(...at(21 - Math.cos(angle) * 5.6, Math.sin(angle) * 6), thickness, thickness, color);
  }
  raster.ellipse(hand.x, hand.y, 1.6, 1.6, LOOK.skin);
  const [orbX, orbY] = at(21);
  const orbSize = 1.4 + glow * 3;
  raster.beginPart().ellipse(orbX, orbY, orbSize, orbSize, BLOOD_ORB);
  if (glow <= 0.3) return;
  // máu tụ xoáy vào huyết châu
  for (let k = 0; k < 5; k++) {
    const angle = (progress * 2 + k / 5) * TAU;
    const distance = 9 - ((progress * 5 + k) % 1) * 4;
    raster.dot(orbX + Math.cos(angle) * distance, orbY + Math.sin(angle) * distance, rgb('#ff8a98'));
  }
}
