import { BASE_POSE, runLegs } from '../characters/pose';
import type { Pose, PoseClip } from '../characters/pose';
import type { BodyLook, Joints } from '../characters/skeleton';
import { ramp, rgb } from '../drawing/colors';
import { sinTurn, TAU } from '../drawing/math';
import type { Point } from '../drawing/math';
import { CRIMSON, GOLD, STEEL, WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import { breatheStanding, keyedClip, rigClip, SPEAR_SHAFT, weaponAxis } from './humanoid-kit';
import type { OnWeapon } from './humanoid-kit';
import type { MobArt, MobClip } from './mob-art';
import { drawFlame } from './mob-parts';

const BLACK = ramp('#1a1018', '#33202c', '#5a3a48');
const MOON = ramp('#c02840', '#f4707c', '#ffc8c0');
const CUIRASS = ramp('#4a0e1c', '#8a2034', '#d0485c');
const PALM_FIRE = ramp('#c01028', '#ff4a60', '#ffd0d0');

const LOOK: BodyLook = {
  robe: BLACK,
  pants: ramp('#4a0e1c', '#7e1c30', '#b83c50'),
  skin: ramp('#b89c98', '#ecd8d0', '#fff6f0'),
  hair: ramp('#a8a4b8', '#e6e4f0', '#ffffff'),
  sash: CRIMSON,
  boot: ramp('#1a0c12', '#3a1c26', '#5c3440'),
  collar: GOLD[1],
  eye: rgb('#ff2a44'),
  glint: false,
  knot: false,
  loose: 1.6,
  wide: 2.4,
  face(raster, joints) {
    drawCuirass(raster, joints);
    drawSkirtPlates(raster, joints.hip);
    drawHornedMask(raster, joints.head);
  },
  front(raster, joints, progress, { glow }) {
    drawGlaive(raster, joints, progress, glow);
    raster.beginPart().ellipse(joints.hand.x, joints.hand.y, 1.8, 1.8, LOOK.skin);
    drawShoulderPlate(raster, joints.chest);
    if (glow > 0.2) {
      const { x, y } = joints.backHand;
      drawFlame(raster, x, y - 2, 1.4 + glow * 2.6, PALM_FIRE, progress * 2);
    }
  },
};

const STANCE: Pose = {
  ...BASE_POSE,
  lean: 0.04,
  upperArm: 1.05,
  forearm: 0.3,
  weaponAngle: -0.62,
  backUpperArm: 2.3,
  backForearm: 2.5,
  frontFootX: 5,
  backFootX: -5,
};
const AFTER_SWING: Partial<Pose> = {
  x: 6,
  y: 2.8,
  frontFootX: 10,
  backFootX: -9,
  backUpperArm: 2.7,
  blink: 2,
};
const CASTING: Partial<Pose> = { upperArm: 1.9, forearm: 1.4, weaponAngle: 0.9, blink: 2 };

const CLIPS: Partial<Record<MobClip, PoseClip>> = {
  idle: rigClip(
    t => breatheStanding(STANCE, t, 0.9),
    t => [-90 - 60 * sinTurn(t), -20],
  ),
  walk: rigClip(
    t => runLegs({ ...STANCE, lean: 0.16, upperArm: 1.7, forearm: 1, weaponAngle: -0.6 }, t, 0.7),
    t => [-420, -60 * sinTurn(t)],
  ),
  wind: keyedClip(
    STANCE,
    [
      [0, {}],
      [
        1,
        {
          ...{ upperArm: -2.2, forearm: -2.7, weaponAngle: -3.5, backUpperArm: 0.4, backForearm: 0 },
          ...{ lean: -0.24, x: -3, y: 0.6, frontFootX: 6, backFootX: -7, blink: 2, glow: 0.5 },
        },
        'out',
      ],
    ],
    () => [160, -200],
  ),
  act: keyedClip(
    STANCE,
    [
      [0, { upperArm: -1.9, forearm: -2.3, weaponAngle: -2.8, blink: 2, glow: 0.6 }],
      [
        0.26,
        { ...AFTER_SWING, upperArm: 0.6, forearm: 0.4, weaponAngle: 0.75, lean: 0.48, backForearm: 3.1, glow: 0.8 },
        'snap',
      ],
      [0.62, { ...AFTER_SWING, upperArm: 0.8, forearm: 0.7, weaponAngle: 1.05, lean: 0.42, backForearm: 3 }],
      [1, {}],
    ],
    t => [t < 0.4 ? -1500 : -120, 0],
  ),
  rush: rigClip(
    t => ({
      ...STANCE,
      ...{ lean: 0.92, x: 4, y: 3.4 + sinTurn(t) * 0.4, headX: 1 },
      ...{ frontFootX: 10, frontFootY: -2, backFootX: -13, backFootY: -1 },
      ...{ upperArm: 0.3, forearm: 0.1, weaponAngle: -0.1, backUpperArm: 2.9, backForearm: 3.1 },
      ...{ blink: 2, glow: 0.8 },
    }),
    () => [-2400, -100],
  ),
  howl: keyedClip(
    STANCE,
    [
      [0, {}],
      [0.4, { ...CASTING, backUpperArm: -1.7, backForearm: -1.5, y: -1, headY: -1, lean: -0.1, glow: 1.2 }, 'out'],
      [1, { ...CASTING, backUpperArm: -1.8, backForearm: -1.55, y: -2, headY: -1.2, lean: -0.14, glow: 1.8 }],
    ],
    t => [-60 + 90 * sinTurn(t * 2), -1000],
  ),
  hurt: keyedClip(STANCE, [
    [0, { lean: -0.3, x: -3, headX: -1, blink: 1 }],
    [1, {}],
  ]),
};

/** Huyết Nguyệt Hộ Pháp: tóc trắng, mặt nạ sừng, giáp vai lưỡi trăng, sau lưng treo vầng huyết nguyệt. */
export const huyetPhap: MobArt = {
  w: 142,
  h: 100,
  walkDuration: 0.6,
  dissolveColor: '#ff4a62',
  scale: 1.5,
  rushDuration: 0.36,
  hasHowl: true,
  rig: (_isLeader, groundY) => ({
    look: {
      ...LOOK,
      behind(raster, joints, progress, { glow }) {
        drawBloodMoon(raster, joints.chest, progress, glow);
        drawCape(raster, joints, progress, groundY);
      },
    },
    clips: CLIPS,
  }),
};

function drawBloodMoon(raster: Raster, chest: Point, progress: number, glow: number) {
  const x = chest.x - 7;
  const y = chest.y - 10 + sinTurn(progress) * 1.2;
  const radius = 14 + glow * 2.4;
  const crater: typeof MOON = [MOON[0], MOON[0], MOON[0]];
  raster
    .beginPart()
    .ellipse(x, y, radius, radius, MOON)
    .ellipse(x - 3, y - 4, 3, 2.4, crater)
    .ellipse(x + 5, y + 4, 2, 1.8, crater)
    .ellipse(x + 2, y - 8, 1.4, 1.2, crater);
  for (let k = 0; k < 26; k++) {
    const angle = (k / 26) * TAU + (progress * TAU) / 26;
    raster.dot(x + Math.cos(angle) * (radius + 2.6), y + Math.sin(angle) * (radius + 2.6), rgb('#ff8a96', 0.8));
  }
}
/** Áo choàng dài sát đất, gấu xẻ hai đuôi. */
function drawCape(raster: Raster, { chest, hip }: Joints, progress: number, groundY: number) {
  const sway = sinTurn(progress);
  raster
    .beginPart()
    .polygon(
      [
        ...[chest.x - 6, chest.y - 3],
        ...[chest.x + 4, chest.y - 3],
        ...[hip.x, groundY - 3],
        ...[hip.x - 8 + sway * 2, groundY - 1],
        ...[hip.x - 14 + sinTurn(progress + 0.1) * 3, groundY - 5],
        ...[hip.x - 19 + sway * 4, groundY - 1.6],
        ...[hip.x - 18 + sway * 3, groundY - 13],
        ...[chest.x - 11, chest.y + 6],
      ],
      CRIMSON,
      3.4,
    );
  raster
    .line(chest.x - 7, chest.y + 6, hip.x - 13 + sway * 2, groundY - 6, CRIMSON[0])
    .line(chest.x - 3, chest.y + 6, hip.x - 6 + sway, groundY - 4, CRIMSON[0]);
}

function drawCuirass(raster: Raster, { chest, hip }: Joints) {
  raster
    .beginPart()
    .polygon(
      [
        ...[chest.x - 6, chest.y - 2.6],
        ...[chest.x + 6.4, chest.y - 2.6],
        ...[hip.x + 5, hip.y - 1],
        ...[hip.x - 5, hip.y - 1],
      ],
      CUIRASS,
      1.8,
    )
    .polygon([chest.x - 2, chest.y - 2, chest.x + 4.4, chest.y - 2, chest.x + 1, chest.y + 5], GOLD, 1)
    .ellipse(chest.x + 1.2, chest.y + 1, 1.6, 1.6, MOON);
}
/** Ba tấm giáp hông nhọn đầu, viền vàng. */
function drawSkirtPlates(raster: Raster, { x: hipX, y }: Point) {
  raster.beginPart();
  for (const offset of [-5, 0.4, 5]) {
    const x = hipX + offset;
    raster
      .polygon(
        [...[x - 2.4, y - 1], ...[x + 2.4, y - 1], ...[x + 1.4, y + 8], ...[x, y + 10], ...[x - 1.8, y + 8]],
        BLACK,
        1,
      )
      .line(x - 1.8, y + 7.6, x, y + 9.6, GOLD[1])
      .line(x + 1.4, y + 7.6, x, y + 9.6, GOLD[1]);
  }
  raster.line(hipX - 5, y - 1, hipX + 5, y - 1, GOLD[1], 2);
}
function drawHornedMask(raster: Raster, { x, y }: Point) {
  raster
    .beginPart()
    .capsule(x + 0.6, y - 5.4, 1.9, x + 5, y - 11, 1.5, BLACK)
    .capsule(x + 5, y - 11, 1.5, x + 4, y - 17, 0.5, GOLD);
  raster
    .beginPart()
    .capsule(x - 4, y - 5, 1.7, x - 7.6, y - 10, 1.3, BLACK)
    .capsule(x - 7.6, y - 10, 1.3, x - 8, y - 15.6, 0.5, GOLD);
  raster
    .beginPart()
    .polygon(
      [
        ...[x - 3.4, y - 3.6],
        ...[x + 6, y - 4],
        ...[x + 6.4, y + 0.8],
        ...[x + 4, y + 2.4],
        ...[x + 0.6, y + 2],
        ...[x - 3, y + 0.4],
      ],
      BLACK,
      1.2,
    );
  raster
    .line(x + 0.6, y - 1.2, x + 3, y - 0.2, rgb('#ff3048'), 1)
    .line(x + 6, y - 1.2, x + 4.6, y - 0.4, rgb('#ff3048'))
    .dot(x + 2, y - 0.6, WHITE)
    .dot(x + 5, y - 0.6, WHITE)
    .line(x - 2, y - 3.2, x + 5.6, y - 3.6, GOLD[1])
    .dot(x + 3.4, y - 5, MOON[1])
    .dot(x + 3.4, y - 4.2, MOON[2])
    .line(x + 2, y + 4, x + 4.4, y + 3.8, rgb('#8a2030'));
}

/** Đại đao lưỡi trăng khuyết. */
function drawGlaive(raster: Raster, joints: Joints, progress: number, glow: number) {
  const at = weaponAxis(joints, joints.hand);
  raster
    .beginPart()
    .capsule(...at(-14), 1, ...at(17), 1.1, SPEAR_SHAFT)
    .line(...at(-12, -0.7), ...at(16, -0.7), SPEAR_SHAFT[2]);
  raster.beginPart().capsule(...at(-14), 1.4, ...at(-17), 0.8, GOLD);
  drawCrescentBlade(raster, at, glow > 0.4 ? rgb('#ffd0d4') : WHITE);
  raster
    .beginPart()
    .ellipse(...at(17), 2.6, 2.6, GOLD)
    .ellipse(...at(17), 1.3, 1.3, MOON);
  const [tasselX, tasselY] = at(15);
  raster.line(tasselX, tasselY, tasselX - 2 + sinTurn(progress) * 1.4, tasselY + 7, CRIMSON[1], 2);
}
function drawCrescentBlade(raster: Raster, at: OnWeapon, edgeColor: number) {
  const angleAt = (k: number) => -2.1 + (k / 26) * 3.5;
  raster.beginPart();
  for (let k = 0; k <= 26; k++) {
    const angle = angleAt(k);
    const thickness = 0.5 + 2.5 * Math.sin((k / 26) * Math.PI) ** 0.8;
    raster.ellipse(...at(22 + Math.cos(angle) * 9 - 7, Math.sin(angle) * 12 - 1), thickness, thickness, STEEL);
  }
  for (let k = 3; k < 25; k++) {
    const angle = angleAt(k);
    raster
      .dot(...at(22 + Math.cos(angle) * 11 - 7, Math.sin(angle) * 13.8 - 1), edgeColor)
      .dot(...at(22 + Math.cos(angle) * 7.4 - 7, Math.sin(angle) * 10.6 - 1), rgb('#d03048'));
  }
}
function drawShoulderPlate(raster: Raster, { x, y }: Point) {
  raster
    .beginPart()
    .polygon(
      [
        ...[x - 4, y + 1],
        ...[x - 2, y - 5],
        ...[x + 4, y - 6],
        ...[x + 9, y - 11],
        ...[x + 7.6, y - 3],
        ...[x + 5, y + 1.6],
      ],
      BLACK,
      1.4,
    )
    .line(x - 2, y - 4, x + 7, y - 7, GOLD[1])
    .line(x - 3, y + 0.6, x + 5, y + 1, GOLD[1]);
}
