import { BASE_POSE } from '../characters/pose';
import type { Pose, PoseClip } from '../characters/pose';
import type { BodyLook, Joints } from '../characters/skeleton';
import { ramp, rgb } from '../drawing/colors';
import { sinTurn } from '../drawing/math';
import type { Point } from '../drawing/math';
import { GOLD, WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import { breatheStanding, keyedClip, rigClip } from './humanoid-kit';
import { drawFinEar, drawFishTail, NACRE } from './mermaid-kit';
import type { FishTail } from './mermaid-kit';
import type { MobArt, MobClip } from './mob-art';

const CORAL_CROWN = ramp('#a83c54', '#f07c84', '#ffd0c4');
const VEIL = ramp('#7c94c4', '#b8cced', '#f0f8ff');
const TEAR = rgb('#c8f4ff');
const SKIN = ramp('#a4a8c4', '#e8ecf4', '#ffffff');
const TAIL: FishTail = {
  skin: ramp('#5c4080', '#9c78b8', '#e8c4e4'),
  fin: ramp('#a86c9c', '#f0b4cc', '#fff0f4'),
  scales: rgb('#fff0ff'),
  length: 23,
  spread: 18,
};

const LOOK: BodyLook = {
  robe: ramp('#6c4c88', '#a880bc', '#ecd0ec'),
  pants: TAIL.skin,
  skin: SKIN,
  hair: ramp('#8c98b8', '#d8e0f0', '#ffffff'),
  sash: NACRE,
  boot: TAIL.skin,
  collar: GOLD[2],
  eye: rgb('#3c2c6c'),
  glint: true,
  legless: true,
  knot: false,
  loose: 2.8,
  wide: 0.6,
  face: drawCrown,
  front: drawSleevesAndPearl,
};

const FLOAT: Pose = {
  ...BASE_POSE,
  y: -5,
  lean: 0.03,
  upperArm: 1.2,
  forearm: 0.2,
  backUpperArm: 1.9,
  backForearm: 1.2,
};
const RAISED: Partial<Pose> = { upperArm: -1.5, forearm: -1.9, backUpperArm: -1.8, backForearm: -2.2 };
/** Hai tay úp mặt. */
const WEEPING: Partial<Pose> = {
  upperArm: -0.1,
  forearm: -1.75,
  backUpperArm: 0.1,
  backForearm: -1.6,
  headX: 0.8,
  headY: 1.4,
  blink: 1,
};
/** Ôm viên ngọc vừa nhận lại vào lòng. */
const HOLDING: Partial<Pose> = {
  upperArm: 1.35,
  forearm: -0.3,
  backUpperArm: 1.1,
  backForearm: 0.1,
  headX: 1,
  headY: 1.2,
  blink: 1,
};

const CLIPS: Partial<Record<MobClip, PoseClip>> = {
  idle: rigClip(
    t => breatheStanding({ ...FLOAT, y: -5 + sinTurn(t) * 0.8, forearm: 0.2 + sinTurn(t) * 0.12 }, t),
    t => [-70, 60 * sinTurn(t)],
  ),
  walk: rigClip(
    t => ({ ...FLOAT, lean: 0.26, x: 2, y: -5.4 + sinTurn(t) * 1.2, upperArm: 2, forearm: 1.8 }),
    t => [-460, 80 * sinTurn(t)],
  ),
  wind: keyedClip(
    FLOAT,
    [
      [0, {}],
      [0.55, { ...RAISED, lean: -0.16, y: -6.4 }, 'out'],
      [1, { ...RAISED, lean: -0.26, y: -7.4, headY: -0.8, blink: 2 }],
    ],
    () => [60, -500],
  ),
  act: keyedClip(
    FLOAT,
    [
      [0, { ...RAISED, lean: -0.24, y: -7, blink: 2 }],
      [0.26, { upperArm: 0.4, forearm: 0.3, backUpperArm: 0.5, backForearm: 0.4, lean: 0.42, x: 5, blink: 2 }, 'snap'],
      [0.62, { upperArm: 0.7, forearm: 0.6, backUpperArm: 0.8, backForearm: 0.7, lean: 0.36, x: 4, blink: 2 }],
      [1, {}],
    ],
    t => [t < 0.4 ? -1100 : -80, 0],
  ),
  howl: keyedClip(
    FLOAT,
    [
      [0, {}],
      [0.4, { ...WEEPING, lean: 0.2 }, 'out'],
      [0.7, { ...WEEPING, lean: 0.3, y: -4 }],
      [1, { ...WEEPING, lean: 0.24, y: -4.4 }],
    ],
    t => [-40 + 60 * sinTurn(t), 80],
  ),
  tail: keyedClip(FLOAT, [
    [0, {}],
    [0.5, { ...HOLDING, lean: 0.14, y: -3.4, glow: 1 }, 'out'],
    [0.75, { ...HOLDING, lean: 0.18, y: -2.8, glow: 1 }],
    [1, { ...HOLDING, lean: 0.12, y: -3.4, glow: 1.3 }],
  ]),
  hurt: keyedClip(FLOAT, [
    [0, { lean: -0.34, x: -3, headX: -1.2, upperArm: 0.6, forearm: -0.4, blink: 1 }],
    [1, {}],
  ]),
};

/** Giao Nhân Hậu: vương miện san hô, tóc bạc dài, khăn voan; khóc thì lệ thành ngọc. */
export const giaoNhanHau: MobArt = {
  w: 112,
  h: 84,
  walkDuration: 1,
  dissolveColor: '#ffd8f4',
  hasHowl: true,
  hasTail: true,
  rig: (_isLeader, groundY) => ({
    look: {
      ...LOOK,
      behind(raster, joints, progress) {
        drawVeil(raster, joints, progress);
        drawFishTail(raster, joints, groundY, progress, TAIL);
      },
    },
    clips: CLIPS,
  }),
};

/** Khăn voan hai lớp bay sau lưng như vây lưng. */
function drawVeil(raster: Raster, { head, chest, hip }: Joints, progress: number) {
  for (const [offset, reach] of [
    [0.3, 21],
    [0, 15],
  ]) {
    const wave = sinTurn(progress + offset) * 2.4;
    raster
      .beginPart()
      .polygon(
        [
          ...[head.x - 3, head.y - 4],
          ...[head.x - reach * 0.6, head.y + 2 + wave * 0.4],
          ...[chest.x - reach, chest.y + 3 + wave],
          ...[hip.x - reach * 0.94, hip.y + 4 - wave],
          ...[hip.x - reach * 0.5, hip.y + 1 + wave * 0.5],
          ...[chest.x - 2, chest.y + 2],
        ],
        VEIL,
        1.6,
      )
      .line(chest.x - 3, chest.y, chest.x - reach + 1.6, chest.y + 3.4 + wave, VEIL[0])
      .line(chest.x - 3, chest.y + 3, hip.x - reach * 0.86, hip.y + 2.6 - wave, VEIL[2]);
  }
}

/** Vương miện là năm nhánh san hô, giữa gắn ngọc. */
function drawCrown(raster: Raster, joints: Joints) {
  drawFinEar(raster, joints, 7, TAIL.fin);
  const { x, y } = joints.head;
  raster.beginPart();
  for (const [offset, height, slant] of [
    [-4.6, 6, -2.4],
    [-2, 9, -1.4],
    [1, 11, 0.4],
    [3.8, 7, 1.8],
  ]) {
    const rootY = y - 5.4 + Math.abs(offset) * 0.18;
    raster
      .capsule(x + offset, rootY, 1.2, x + offset + slant, rootY - height, 0.7, CORAL_CROWN)
      .capsule(
        x + offset + slant * 0.5,
        rootY - height * 0.5,
        0.8,
        x + offset + slant * 0.5 + 2.2,
        rootY - height * 0.86,
        0.6,
        CORAL_CROWN,
      );
  }
  raster.beginPart().capsule(x - 5.4, y - 4.6, 1.1, x + 5, y - 5, 1.1, GOLD);
  raster.beginPart().ellipse(x + 1.6, y - 5.6, 1.9, 1.9, NACRE);
  raster.dot(x + 1, y - 6.4, WHITE);
}

/** Tay áo mềm như vây; úp mặt thì lệ rơi, lặng đi thì trong lòng có viên ngọc sáng. */
function drawSleevesAndPearl(raster: Raster, joints: Joints, progress: number, { blink, glow }: Pose) {
  const { hand, elbow, head } = joints;
  const flutter = sinTurn(progress) * 1.2;
  raster
    .beginPart()
    .polygon(
      [
        ...[elbow.x, elbow.y],
        ...[hand.x - 1, hand.y],
        ...[hand.x - 4 + flutter, hand.y + 9],
        ...[elbow.x - 5 + flutter, elbow.y + 6],
      ],
      VEIL,
      1.2,
    )
    .line(hand.x - 1.4, hand.y + 1, hand.x - 4 + flutter, hand.y + 8, VEIL[2]);
  raster.beginPart().ellipse(hand.x, hand.y, 1.6, 1.6, SKIN);
  if (glow > 0.3) return drawPearl(raster, { x: hand.x + 1, y: hand.y - 2.4 }, glow);
  if (blink !== 1) return;
  for (let drop = 0; drop < 5; drop++) {
    const fall = (progress * 2 + drop / 5) % 1;
    const x = head.x + 2 + (drop % 3) * 2;
    const y = head.y + 4 + fall * fall * 26;
    raster.dot(x, y, TEAR).dot(x, y - 1, rgb('#ffffff', 0.7));
  }
}
function drawPearl(raster: Raster, { x, y }: Point, glow: number) {
  const size = 2.6 + glow * 0.6;
  raster.beginPart().ellipse(x, y, size, size, [rgb('#7cc8f0'), rgb('#d4f4ff'), WHITE]);
  for (let ray = 0; ray < 8; ray++) {
    const angle = (ray / 8) * Math.PI * 2;
    raster.dot(x + Math.cos(angle) * (size + 2.6), y + Math.sin(angle) * (size + 2.6), rgb('#e8fcff', 0.9));
  }
}
