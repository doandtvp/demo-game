import { BASE_POSE, runLegs } from '../characters/pose';
import type { Pose, PoseClip } from '../characters/pose';
import type { BodyLook, Joints } from '../characters/skeleton';
import { ramp, rgb } from '../drawing/colors';
import { sinTurn } from '../drawing/math';
import { CRIMSON, GOLD, INK } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import { breatheStanding, keyedClip, rigClip, weaponAxis } from './humanoid-kit';
import type { MobArt, MobClip } from './mob-art';

const NIGHT = ramp('#1c1432', '#382a58', '#6a5494');
const STRAW = ramp('#4c1828', '#8c2c40', '#cc5c64');
const VEIL = ramp('#6c1830', '#b83850', '#f08c98');
const MOON = ramp('#d8485c', '#ff98a0', '#fff0e8');
const FLUTE = ramp('#4c3820', '#a88848', '#f0dca0');

const LOOK: BodyLook = {
  robe: NIGHT,
  pants: ramp('#140e22', '#241a38', '#443460'),
  skin: ramp('#a89498', '#e4d4d4', '#fff8f4'),
  hair: ramp('#0e0a18', '#1e1830', '#40345c'),
  sash: CRIMSON,
  boot: ramp('#160e1c', '#2e2038', '#54405c'),
  collar: GOLD[1],
  eye: rgb('#ff4058'),
  glint: false,
  knot: false,
  loose: 1.4,
  wide: 0.8,
  face: drawMoonHat,
  front: drawFlute,
};

/** Đứng như một thư sinh: một tay chắp sau lưng, tay kia cầm sáo chếch xuống. */
const STANCE: Pose = {
  ...BASE_POSE,
  lean: -0.02,
  upperArm: 1.35,
  forearm: 0.7,
  weaponAngle: 0.7,
  backUpperArm: 2.4,
  backForearm: 1.5,
  frontFootX: 2.6,
  backFootX: -3,
};
const LUNGE: Partial<Pose> = {
  x: 5,
  y: 2.2,
  frontFootX: 9,
  backFootX: -8,
  backUpperArm: 2.8,
  backForearm: 3,
  blink: 2,
};
/** Sáo kề môi, hai tay bấm lỗ. */
const PLAYING: Partial<Pose> = {
  upperArm: 0.35,
  forearm: -0.95,
  weaponAngle: 0.12,
  backUpperArm: 0.7,
  backForearm: -0.7,
  blink: 1,
};
/** Ảo ảnh vỡ: khuỵu gối, chống sáo xuống đất. */
const KNEELING: Partial<Pose> = {
  y: 5.4,
  lean: 0.42,
  headX: 1.4,
  headY: 1.6,
  frontFootX: 6,
  backFootX: -8,
  upperArm: 0.9,
  forearm: 0.7,
  weaponAngle: 1.35,
  backUpperArm: 1.7,
  backForearm: 1.3,
  blink: 1,
};

const CLIPS: Partial<Record<MobClip, PoseClip>> = {
  idle: rigClip(
    t => breatheStanding({ ...STANCE, weaponAngle: 0.7 + sinTurn(t) * 0.12 }, t, 0.8),
    t => [-120 - 60 * sinTurn(t), 0],
  ),
  walk: rigClip(
    t => runLegs({ ...STANCE, lean: 0.12, upperArm: 1.7, forearm: 1.3, weaponAngle: 1.5 }, t, 0.55),
    t => [-420, 50 * sinTurn(t)],
  ),
  wind: keyedClip(
    STANCE,
    [
      [0, {}],
      [
        1,
        {
          ...{ upperArm: -2, forearm: -2.5, weaponAngle: -3, backUpperArm: 0.5, backForearm: 0.2 },
          ...{ lean: -0.2, x: -2, frontFootX: 5, backFootX: -5, blink: 2, glow: 0.7 },
        },
        'out',
      ],
    ],
    () => [140, -160],
  ),
  act: keyedClip(
    STANCE,
    [
      [0, { upperArm: -1.8, forearm: -2.2, weaponAngle: -2.6, blink: 2, glow: 0.8 }],
      [0.24, { ...LUNGE, upperArm: 0.4, forearm: 0.2, weaponAngle: 0.3, lean: 0.42, glow: 1 }, 'snap'],
      [0.6, { ...LUNGE, upperArm: 0.55, forearm: 0.4, weaponAngle: 0.5, lean: 0.36, glow: 0.3 }],
      [1, {}],
    ],
    t => [t < 0.4 ? -1400 : -120, 0],
  ),
  howl: keyedClip(
    STANCE,
    [
      [0, {}],
      [0.35, { ...PLAYING, lean: 0.06, glow: 0.8 }, 'out'],
      [0.7, { ...PLAYING, lean: -0.06, headY: -0.5, glow: 1.4 }],
      [1, { ...PLAYING, lean: 0, headY: -0.3, glow: 1.6 }],
    ],
    t => [-200 + 120 * sinTurn(t * 2), -420],
  ),
  tail: keyedClip(STANCE, [
    [0, { lean: -0.36, x: -4, headX: -1, blink: 1 }],
    [0.45, KNEELING, 'out'],
    [0.75, { ...KNEELING, y: 5.8, lean: 0.48 }],
    [1, { ...KNEELING, y: 5.2, lean: 0.4 }],
  ]),
  hurt: keyedClip(STANCE, [
    [0, { lean: -0.32, x: -3, headX: -1, blink: 1 }],
    [1, {}],
  ]),
};

/** Huyết Nguyệt Tả Sứ: nón rộng treo trăng lưỡi liềm, mạng che mặt, tay cầm sáo ngọc. */
export const taSu: MobArt = {
  w: 124,
  h: 92,
  walkDuration: 0.7,
  dissolveColor: '#ff7a90',
  scale: 1.3,
  hasHowl: true,
  hasTail: true,
  rig: (_isLeader, groundY) => ({
    look: { ...LOOK, behind: (raster, joints, progress) => drawSplitCloak(raster, joints, progress, groundY) },
    clips: CLIPS,
  }),
};

/** Áo choàng xẻ làm nhiều dải mỏng như khói. */
function drawSplitCloak(raster: Raster, { chest, hip }: Joints, progress: number, groundY: number) {
  for (const [offset, reach, drop] of [
    [0.4, 17, -8],
    [0.2, 12, -2.4],
    [0, 7, 0],
  ]) {
    const wave = sinTurn(progress + offset) * 2.6;
    raster
      .beginPart()
      .polygon(
        [
          ...[chest.x - 4, chest.y - 3],
          ...[chest.x + 1, chest.y - 2],
          ...[hip.x - reach * 0.4 + 3, groundY - 6 + drop],
          ...[hip.x - reach + wave, groundY - 1.4 + drop],
          ...[hip.x - reach * 0.7, hip.y + 3],
        ],
        NIGHT,
        2,
      )
      .line(chest.x - 3, chest.y + 3, hip.x - reach + 1 + wave, groundY - 3 + drop, VEIL[1]);
  }
}

/** Nón rộng vành sụp xuống mắt, đỉnh nón cắm trăng lưỡi liềm; mạng đỏ rủ trước cằm. */
function drawMoonHat(raster: Raster, { head }: Joints, progress: number) {
  const { x, y } = head;
  const sway = sinTurn(progress) * 0.8;
  raster
    .beginPart()
    .polygon(
      [x - 1, y + 1.6, x + 6.4, y + 1.2, x + 6 + sway, y + 8, x + 2.6 + sway, y + 11, x - 1.6 + sway, y + 8.4],
      VEIL,
      1.2,
    )
    .line(x + 2.4, y + 2.4, x + 2.4 + sway, y + 9.6, VEIL[0]);
  drawCrescentCrest(raster, x + 0.4, y - 15.6);
  raster
    .beginPart()
    .polygon(
      [x - 13.6, y - 1.4, x - 5, y - 7, x + 0.4, y - 11.6, x + 6, y - 7, x + 14, y - 2, x + 8, y - 0.6],
      STRAW,
      2,
    );
  raster.beginPart().polygon([x - 14, y - 1.6, x + 14.4, y - 2, x + 7, y + 0.4, x - 7, y + 0.8], STRAW, 2);
  raster
    .line(x - 9, y - 3.6, x + 0.4, y - 10, STRAW[0])
    .line(x + 0.4, y - 10, x + 9.6, y - 3.8, STRAW[2])
    .line(x - 2, y - 3, x + 0.4, y - 10, STRAW[0])
    .line(x - 12, y - 1, x + 12, y - 1.2, GOLD[1]);
  raster
    .dot(x + 2, y + 1.4, LOOK.eye)
    .dot(x + 5, y + 1.4, LOOK.eye)
    .dot(x + 3.4, y + 1.6, INK);
  for (const [cordX, length] of [
    [-11.6, 9],
    [11.6, 7],
  ]) {
    raster
      .line(x + cordX, y - 0.6, x + cordX + sway, y + length, CRIMSON[1])
      .box(x + cordX + sway - 1, y + length, 2, 3, GOLD[1]);
  }
}
function drawCrescentCrest(raster: Raster, x: number, y: number) {
  raster.beginPart().capsule(x, y + 5, 0.9, x, y + 2, 0.9, GOLD);
  raster.beginPart();
  for (let k = 0; k <= 14; k++) {
    const angle = 0.35 + (k / 14) * (Math.PI - 0.7);
    const thickness = 0.5 + 1.3 * Math.sin((k / 14) * Math.PI);
    raster.ellipse(x + Math.cos(angle) * 6, y - 3 + Math.sin(angle) * 5.4, thickness, thickness, MOON);
  }
}

/** Sáo ngọc vàng khảm vòng, đuôi treo tua đỏ. */
function drawFlute(raster: Raster, joints: Joints, progress: number, { glow }: Pose) {
  const at = weaponAxis(joints, joints.hand);
  raster.beginPart().capsule(...at(-6), 1.2, ...at(19), 1.2, FLUTE);
  for (const along of [-4, 4, 16]) {
    raster.line(...at(along, -1.2), ...at(along, 1.2), CRIMSON[1]);
  }
  for (const along of [6.6, 9, 11.4, 13.8]) {
    raster.dot(...at(along, -0.4), INK);
  }
  const [endX, endY] = at(19);
  raster.line(endX, endY, endX + sinTurn(progress) * 1.4, endY + 7, CRIMSON[1], 2).dot(endX, endY + 1, GOLD[2]);
  raster.beginPart().ellipse(joints.hand.x, joints.hand.y, 1.6, 1.6, LOOK.skin);
  if (glow < 0.5) return;
  for (let grain = 0; grain < 7; grain++) {
    const drift = (progress * 2 + grain / 7) % 1;
    const [x, y] = at(19 + drift * 13, sinTurn(drift + grain * 0.31) * 4);
    raster.dot(x, y, rgb(grain % 2 ? '#ffd8a0' : '#ff8c98', 1 - drift * 0.6));
  }
}
