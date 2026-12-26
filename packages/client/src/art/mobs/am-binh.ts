import { BASE_POSE, runLegs } from '../characters/pose';
import type { Pose, PoseClip } from '../characters/pose';
import type { BodyLook, Joints } from '../characters/skeleton';
import { flatRamp, ramp, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { lerp, sinTurn } from '../drawing/math';
import type { Point } from '../drawing/math';
import { CRIMSON, GOLD, INK, STEEL, WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import { breatheStanding, keyedClip, rigClip, SPEAR_SHAFT, weaponAxis } from './humanoid-kit';
import type { OnWeapon } from './humanoid-kit';
import type { MobArt, MobClip } from './mob-art';
import { drawTail } from './mob-parts';

interface Colors {
  armor: Ramp;
  trim: Ramp;
}
const NORMAL: Colors = {
  armor: ramp('#2e3a4a', '#53647a', '#8a9eb4'),
  trim: ramp('#5a5038', '#9a8a5c', '#d4c48c'),
};
const LEADER: Colors = { armor: ramp('#3a1420', '#6e2834', '#a84c54'), trim: GOLD };
const SOUL = rgb('#7ce8cc');
const CAPE = ramp('#5a1020', '#98203a', '#d04a60');

/** Dáng thủ sau khiên: tay trước cầm khiên, tay sau cầm giáo. */
const STANCE: Pose = {
  ...BASE_POSE,
  lean: 0.07,
  upperArm: 0.95,
  forearm: 0.15,
  backUpperArm: 2.2,
  backForearm: 0.5,
  weaponAngle: -0.07,
  frontFootX: 5,
  backFootX: -5.4,
};
const THRUST: Partial<Pose> = {
  upperArm: 1.6,
  forearm: 1,
  y: 1.8,
  frontFootX: 9,
  backFootX: -9,
  weaponAngle: 0.02,
};
const CHARGE: Pose = {
  ...STANCE,
  lean: 0.55,
  x: 3,
  upperArm: 0.25,
  forearm: -0.05,
  backUpperArm: 2.6,
  backForearm: 1.6,
};

const CLIPS: Partial<Record<MobClip, PoseClip>> = {
  idle: rigClip(t => breatheStanding(STANCE, t)),
  walk: rigClip(
    t => runLegs({ ...STANCE, lean: 0.12, backUpperArm: 2.2 + sinTurn(t) * 0.05 }, t, 0.62),
    t => [-260, -40 * sinTurn(t)],
  ),
  wind: keyedClip(STANCE, [
    [0, {}],
    [
      1,
      {
        ...{ backUpperArm: 2.95, backForearm: 2.5, upperArm: 1.2, forearm: 0.5, weaponAngle: -0.12 },
        ...{ lean: -0.1, x: -3, frontFootX: 6, backFootX: -6 },
      },
      'out',
    ],
  ]),
  act: keyedClip(
    STANCE,
    [
      [0, { backUpperArm: 2.6, backForearm: 1.8, x: -1 }],
      [0.24, { ...THRUST, backUpperArm: 0.35, backForearm: 0, lean: 0.46, x: 7 }, 'snap'],
      [0.6, { ...THRUST, backUpperArm: 0.4, backForearm: 0.05, lean: 0.42, x: 6 }],
      [1, {}],
    ],
    t => [t < 0.4 ? -900 : -80, 0],
  ),
  rush: rigClip(
    t => runLegs(CHARGE, t, 0.95),
    () => [-1100, -60],
  ),
  hurt: keyedClip(STANCE, [
    [0, { lean: -0.36, x: -3, upperArm: 0.5, forearm: 0.4, headX: -1 }],
    [1, {}],
  ]),
};

/** Âm Binh: lính trận chết đã ba trăm năm, khiên mặt thú và giáo dài. Thủ lĩnh là Âm Tướng Quân: mũ sừng, áo choàng, cờ lệnh, đại đao. */
export const amBinh: MobArt = {
  w: 144,
  h: 72,
  walkDuration: 0.7,
  dissolveColor: '#8affe0',
  scale: 1.08,
  rushDuration: 0.3,
  rig: isLeader => ({ look: createLook(isLeader), clips: CLIPS }),
};

function createLook(isLeader: boolean): BodyLook {
  const colors = isLeader ? LEADER : NORMAL;
  return {
    robe: isLeader ? ramp('#24141c', '#40242e', '#663c46') : ramp('#222a38', '#3a465a', '#5c6c84'),
    pants: flatRamp('#1c2430'),
    skin: ramp('#3a8a80', '#78cfba', '#c8fff0'),
    hair: ramp('#10181c', '#1e2a30', '#3a4c54'),
    sash: isLeader ? CRIMSON : ramp('#4c3a28', '#7c6244', '#b09068'),
    boot: ramp('#1a1e28', '#343c4c', '#566074'),
    collar: colors.trim[1],
    eye: rgb('#eafff8'),
    glint: false,
    knot: false,
    loose: 0.3,
    wide: isLeader ? 2.2 : 1.4,
    behind(raster, joints, progress) {
      if (isLeader) {
        drawCape(raster, joints, progress);
        drawWarBanner(raster, joints.chest, -5, -2.05, 26, progress);
        drawWarBanner(raster, joints.chest, -3, -1.8, 31, progress);
      }
      const at = weaponAxis(joints, joints.backHand);
      raster.beginPart().capsule(...at(-17), 0.8, ...at(26), 0.9, SPEAR_SHAFT);
      if (isLeader) {
        drawGlaiveHead(raster, at);
      } else {
        drawSpearHead(raster, at);
      }
    },
    face(raster, joints, progress) {
      drawScaleArmor(raster, joints, colors, isLeader ? 6.4 : 5.4);
      drawHelmet(raster, joints.head, colors, isLeader, progress);
      drawGhostFace(raster, joints.head, progress);
    },
    front(raster, joints, progress) {
      drawShoulderPlate(raster, joints.chest, colors, isLeader);
      drawBeastShield(raster, joints.hand, colors, isLeader);
      drawSoulMist(raster, joints.hip, progress);
    },
  };
}

// ---------- Sau lưng ----------
function drawCape(raster: Raster, { chest, hip }: Joints, progress: number) {
  const sway = sinTurn(progress);
  raster
    .beginPart()
    .polygon(
      [
        ...[chest.x - 5, chest.y - 3],
        ...[chest.x + 3, chest.y - 3],
        ...[hip.x - 2, 66],
        ...[hip.x - 13 + sway * 2, 65 + sinTurn(progress + 0.2)],
        ...[hip.x - 17 + sway * 3, 58],
        ...[chest.x - 9, chest.y + 6],
      ],
      CAPE,
      3,
    );
}
/** Cờ lệnh cắm sau lưng tướng quân. */
function drawWarBanner(raster: Raster, chest: Point, offset: number, angle: number, height: number, progress: number) {
  const x = chest.x + offset;
  const y = chest.y + 2;
  const tipX = x + Math.cos(angle) * height;
  const tipY = y + Math.sin(angle) * height;
  const flap = sinTurn(progress + offset);
  raster.beginPart().capsule(x, y, 0.7, tipX, tipY, 0.6, SPEAR_SHAFT);
  raster
    .beginPart()
    .polygon(
      [
        ...[tipX, tipY],
        ...[tipX - 12 - flap * 1.4, tipY + 3 + sinTurn(progress + 0.2) * 1.6],
        ...[tipX - 11 - flap * 2, tipY + 11],
        ...[lerp(x, tipX, 0.66), lerp(y, tipY, 0.66)],
      ],
      CRIMSON,
      1.4,
    )
    .ellipse(tipX - 5, tipY + 6, 2, 2, GOLD);
}

// ---------- Vũ khí ----------
function drawGlaiveHead(raster: Raster, at: OnWeapon) {
  raster
    .beginPart()
    .polygon([...at(24, -1.6), ...at(29, -7), ...at(40, -6), ...at(46, 0), ...at(37, 2.6), ...at(25, 2)], STEEL, 1.4)
    .line(...at(29, -5.4), ...at(40, -4.6), WHITE);
  raster.beginPart().ellipse(...at(24), 2.2, 2.2, GOLD);
  const [tasselX, tasselY] = at(23);
  raster.line(...at(23, 2), tasselX - 2, tasselY + 7, CRIMSON[1], 2);
}
function drawSpearHead(raster: Raster, at: OnWeapon) {
  raster
    .beginPart()
    .polygon([...at(25, -2), ...at(29, -2.8), ...at(38, 0), ...at(29, 2.8), ...at(25, 2)], STEEL, 0.9)
    .line(...at(27), ...at(36), WHITE);
  const [tasselX, tasselY] = at(25);
  raster.line(...at(25, 1), tasselX - 1.4, tasselY + 5, CRIMSON[1], 2);
}

// ---------- Giáp và mũ ----------
/** Giáp vảy trên ngực, ba tấm giáp hông. */
function drawScaleArmor(raster: Raster, { chest, hip }: Joints, { armor, trim }: Colors, halfWidth: number) {
  raster
    .beginPart()
    .polygon(
      [
        ...[chest.x - halfWidth, chest.y - 2.4],
        ...[chest.x + halfWidth, chest.y - 2.4],
        ...[hip.x + halfWidth - 0.8, hip.y - 1],
        ...[hip.x - halfWidth + 0.6, hip.y - 1],
      ],
      armor,
      1.6,
    );
  const slope = (hip.x - chest.x) / 9;
  for (let row = 0; row < 4; row++) {
    const y = chest.y - 1.4 + row * 2.4;
    for (let column = -2; column <= 2; column++) {
      const x = chest.x + slope * row * 2.4 + column * 2.2 + (row % 2);
      raster.line(x - 0.5, y, x + 0.4, y, armor[row % 2 ? 0 : 2]);
    }
  }
  raster.beginPart();
  for (const offset of [-4.4, -0.4, 3.6]) {
    const x = hip.x + offset;
    raster
      .polygon(
        [...[x - 2, hip.y - 0.6], ...[x + 2.4, hip.y - 0.6], ...[x + 2.8, hip.y + 6], ...[x - 2.2, hip.y + 6]],
        armor,
        1,
      )
      .line(x - 2, hip.y + 5.6, x + 2.4, hip.y + 5.6, trim[1]);
  }
  raster.line(hip.x - halfWidth + 0.6, hip.y - 1, hip.x + halfWidth - 0.8, hip.y - 1, trim[1], 2);
}
/** Mũ trụ có chùm lông; mũ tướng quân thêm hai sừng. */
function drawHelmet(raster: Raster, { x, y }: Point, { armor, trim }: Colors, isLeader: boolean, progress: number) {
  const plumeWave = (joint: number) => sinTurn(progress - joint * 0.12) * 0.2 - 0.14;
  drawTail(raster, x - 1.4, y - (isLeader ? 13 : 12), Math.PI + 0.5, 6, 2.6, 2, 0.7, CRIMSON, plumeWave);
  raster
    .beginPart()
    .polygon([x - 7.4, y - 1.6, x + 7, y - 2, x + 4.6, y - 7, x - 0.4, y - 11.4, x - 5.6, y - 7], armor, 2);
  raster
    .beginPart()
    .capsule(x - 7.6, y - 1.8, 1.2, x + 7.6, y - 2.2, 1, trim)
    .capsule(x - 0.6, y - 11, 1.2, x - 0.8, y - 13.4, 0.7, trim);
  raster.beginPart().polygon([x - 7, y - 1, x - 2.8, y - 1, x - 2.6, y + 5, x - 5.4, y + 6.4], armor, 1);
  raster.line(x + 1, y - 9, x + 2, y - 3, trim[1]);
  if (!isLeader) return;
  for (const side of [-1, 1]) {
    raster
      .beginPart()
      .capsule(x + side * 5, y - 5, 1.9, x + side * 9, y - 9, 1.4, GOLD)
      .capsule(x + side * 9, y - 9, 1.4, x + side * 8.6, y - 15, 0.5, GOLD);
  }
}
/** Mắt hồn hỏa, có vệt sáng kéo về sau. */
function drawGhostFace(raster: Raster, { x, y }: Point, progress: number) {
  const eye: Ramp = [SOUL, WHITE, WHITE];
  raster
    .ellipse(x + 1.8, y + 0.8, 1.6, 1.5, eye)
    .ellipse(x + 5, y + 0.8, 1.1, 1.4, eye)
    .line(x + 2, y - 0.8, x - 2 - sinTurn(progress * 2), y - 2.4, SOUL)
    .line(x + 1, y + 4.4, x + 4.6, y + 4.2, INK);
}
function drawShoulderPlate(raster: Raster, { x, y }: Point, { armor, trim }: Colors, isLeader: boolean) {
  raster
    .beginPart()
    .ellipse(x + 1, y - 1, isLeader ? 4.4 : 3.6, 3, armor)
    .line(x - 2, y + 1, x + 4, y + 1, trim[1]);
  if (isLeader) {
    raster.polygon([x, y - 3, x + 2, y - 8, x + 5, y - 2], GOLD, 0.8);
  }
}

// ---------- Khiên và âm khí ----------
function drawBeastShield(raster: Raster, hand: Point, { armor, trim }: Colors, isLeader: boolean) {
  const x = hand.x + 2.6;
  const y = hand.y + 1.5;
  const [halfWidth, halfHeight] = isLeader ? [6.4, 15] : [5.4, 12.6];
  raster
    .beginPart()
    .polygon(
      [
        ...[x - halfWidth, y - halfHeight * 0.7],
        ...[x - halfWidth * 0.3, y - halfHeight],
        ...[x + halfWidth * 0.7, y - halfHeight * 0.86],
        ...[x + halfWidth, y - halfHeight * 0.4],
        ...[x + halfWidth, y + halfHeight * 0.5],
        ...[x + halfWidth * 0.4, y + halfHeight],
        ...[x - halfWidth * 0.5, y + halfHeight * 0.9],
        ...[x - halfWidth, y + halfHeight * 0.5],
      ],
      trim,
      1.2,
    );
  raster
    .beginPart()
    .polygon(
      [
        ...[x - halfWidth + 1.4, y - halfHeight * 0.62],
        ...[x, y - halfHeight + 2],
        ...[x + halfWidth - 1.3, y - halfHeight * 0.4],
        ...[x + halfWidth - 1.3, y + halfHeight * 0.46],
        ...[x, y + halfHeight - 2],
        ...[x - halfWidth + 1.4, y + halfHeight * 0.46],
      ],
      armor,
      2,
    );
  drawBeastFace(raster, x, y, trim[1]);
}
/** Mặt thú khắc trên khiên: mắt hồn hỏa, mũi, miệng ba răng, đôi mày vàng. */
function drawBeastFace(raster: Raster, x: number, y: number, trim: number) {
  raster
    .line(x - 3, y - 4, x - 0.6, y - 2.6, SOUL, 2)
    .line(x + 3.4, y - 4, x + 1.6, y - 2.6, SOUL, 2)
    .box(x - 0.4, y - 1.4, 2, 2.4, trim)
    .polygon([x - 3.4, y + 2.4, x + 4, y + 2.4, x + 2.6, y + 5.6, x - 2, y + 5.6], flatRamp('#120c14'), 0);
  for (const tooth of [-2, 0, 2]) {
    raster.box(x + tooth + 0.2, y + 2.4, 1, 1.6, WHITE);
  }
  raster.line(x - 3.4, y - 6.4, x + 0.4, y - 7.6, trim).line(x + 4, y - 6.4, x + 0.4, y - 7.6, trim);
}
function drawSoulMist(raster: Raster, hip: Point, progress: number) {
  for (let k = 0; k < 9; k++) {
    const rise = (progress + k * 0.37) % 1;
    const x = hip.x - 9 + ((k * 5) % 19) + sinTurn(rise + k) * 1.6;
    raster.box(x, 68 - rise * 9, 2 + (1 - rise) * 2, 1.6, rgb('#7ce8cc', 0.42 * (1 - rise)));
  }
}
