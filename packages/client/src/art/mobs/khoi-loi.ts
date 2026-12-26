import { darkenRamp, ramp, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { lerp, pulse, sinTurn, smooth, TAU } from '../drawing/math';
import { BRIGHT_STEEL, CRIMSON, GOLD, INK, WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import type { MobArt, MobPose } from './mob-art';
import { drawLimb, footStep } from './mob-parts';

interface Colors {
  wood: Ramp;
  darkWood: Ramp;
  metal: Ramp;
  cloth: Ramp;
  core: Ramp;
  eye: string;
}
const NORMAL: Colors = {
  wood: ramp('#6b4526', '#a06e3e', '#d8a86a'),
  darkWood: ramp('#3e2818', '#64422a', '#8e6440'),
  metal: ramp('#5a4a3c', '#8a7460', '#baa288'),
  cloth: ramp('#33294a', '#544670', '#82709e'),
  core: ramp('#a03018', '#ff7a3a', '#ffe0a0'),
  eye: '#c83020',
};
const LEADER: Colors = {
  wood: ramp('#4e3420', '#7e5836', '#b48650'),
  darkWood: ramp('#33221a', '#54392a', '#7e5836'),
  metal: GOLD,
  cloth: ramp('#5c1826', '#9c2c3c', '#dc6468'),
  core: ramp('#1f8aa0', '#5ce8f0', '#e8ffff'),
  eye: '#38c8e0',
};
const HAIR = ramp('#1c1420', '#34283c', '#5a4a64');
const PORCELAIN = ramp('#b8a890', '#f0e4d0', '#ffffff');

/** Một khung hình của con rối: hông ở (x, y), ngực ở (chestX, chestY). */
interface Puppet {
  raster: Raster;
  pose: MobPose;
  colors: Colors;
  groundY: number;
  x: number;
  y: number;
  chestX: number;
  chestY: number;
  /** Lúc lao tới, con rối xoay tròn như chong chóng. */
  isSpinning: boolean;
  spinAngle: number;
}

/** Mộc Khôi Lỗi: rối gỗ khớp cầu, mặt nạ sứ, tay lắp đao. Thủ lĩnh bốn tay, giáp đồng và bánh răng sau lưng. */
export const khoiLoi: MobArt = {
  w: 104,
  h: 68,
  walkDuration: 0.66,
  dissolveColor: '#ffd08a',
  rushDuration: 0.32,
  draw(raster, pose, centerX, groundY) {
    const x = centerX - pose.wind * 3 + pulse(pose.act) * 5 - pose.hurt * 3;
    const bob = Math.abs(sinTurn(pose.stride)) * pose.strideStrength * 1.8;
    const y = groundY - 17 - bob + pose.breath * 0.5 + pose.wind * 2;
    const lean = pose.strideStrength * 0.06 + pulse(pose.act) * 0.2 - pose.wind * 0.16 - pose.hurt * 0.2;
    const puppet: Puppet = {
      raster,
      pose,
      colors: pose.isLeader ? LEADER : NORMAL,
      groundY,
      x,
      y,
      chestX: x + lean * 14,
      chestY: y - 13,
      isSpinning: !!pose.rush,
      spinAngle: pose.time * TAU,
    };
    if (pose.isLeader) {
      drawGear(puppet);
    }
    drawStrings(puppet);
    drawLegs(puppet);
    drawBackArms(puppet);
    drawRobe(puppet);
    drawTorso(puppet);
    drawHead(puppet);
    if (puppet.isSpinning) {
      drawSpinningFrontArms(puppet);
    } else {
      drawFrontArms(puppet);
    }
  },
};

/** Bánh răng quay sau lưng thủ lĩnh. */
function drawGear({ raster, pose, chestX, chestY }: Puppet) {
  const x = chestX - 3;
  const y = chestY - 6;
  const tooth = darkenRamp(GOLD, 0.8);
  for (let k = 0; k < 12; k++) {
    const angle = (k / 12) * TAU + (pose.time * TAU) / 12;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    raster.beginPart().capsule(x + cos * 14, y + sin * 14, 1.5, x + cos * 17.5, y + sin * 17.5, 1.2, tooth);
  }
  raster.beginPart();
  for (let k = 0; k < 44; k++) {
    const angle = (k / 44) * TAU;
    raster.box(x + Math.cos(angle) * 13.4 - 1, y + Math.sin(angle) * 13.4 - 1, 2, 2, GOLD[k % 11 < 5 ? 1 : 0]);
  }
  for (let k = 0; k < 3; k++) {
    const angle = k * 2.094 - (pose.time * TAU) / 3;
    raster.line(x, y, x + Math.cos(angle) * 12, y + Math.sin(angle) * 12, GOLD[0], 1);
  }
}
/** Ba sợi dây rối kéo từ trên trời xuống. */
function drawStrings({ raster, chestX, chestY }: Puppet) {
  const color = rgb('#ffffff', 0.16);
  raster
    .line(chestX - 9, 0, chestX - 9, chestY, color)
    .line(chestX, 0, chestX, chestY - 14, color)
    .line(chestX + 9, 0, chestX + 9, chestY, color);
}

function drawLegs(puppet: Puppet) {
  const { x, colors } = puppet;
  drawLeg(puppet, x + 3, x + 5, 0.5, colors.darkWood);
  drawLeg(puppet, x - 3, x - 4, 0, colors.wood);
}
function drawLeg({ raster, pose, colors, groundY, y }: Puppet, hipX: number, restX: number, phase: number, wood: Ramp) {
  const [footX, footY] = footStep(restX, groundY - 1.5, pose.stride + phase, pose.strideStrength * 6.5, 6);
  const knee = drawLimb(raster, hipX, y, footX, footY - 1, -1.8, 2.1, 1.7, wood);
  raster.beginPart().ellipse(knee[0], knee[1], 2.1, 2.1, colors.metal);
  raster.beginPart().capsule(footX - 1, footY, 1.8, footX + 3.4, footY + 0.2, 1.5, wood);
  if (pose.isLeader) {
    raster.line(footX - 2, footY - 2, footX + 2, footY - 2, GOLD[1]);
  }
}

interface Arm {
  x: number;
  y: number;
  upperAngle: number;
  foreAngle: number;
  bladeAngle: number;
  bladeLength: number;
  wood: Ramp;
  /** Tay đang xoay ra xa hay lại gần người xem thì ngắn bớt: 1 là thấy hết chiều dài. */
  facing?: number;
}
/** Cánh tay hai đốt có khớp cầu, cuối tay là lưỡi đao cong. */
function drawArm({ raster, colors }: Puppet, arm: Arm) {
  const { x, y, upperAngle, foreAngle, bladeAngle, bladeLength: length, wood, facing = 1 } = arm;
  const elbowX = x + Math.cos(upperAngle) * 7.5 * facing;
  const elbowY = y + Math.sin(upperAngle) * 7.5;
  const handX = elbowX + Math.cos(foreAngle) * 7 * facing;
  const handY = elbowY + Math.sin(foreAngle) * 7;
  const dx = Math.cos(bladeAngle) * facing;
  const dy = Math.sin(bladeAngle);
  /** Điểm trên lưỡi đao: đi dọc `along` rồi lệch ngang `across`. */
  const onBlade = (along: number, across: number) => [
    handX + dx * along - dy * across,
    handY + dy * along + dx * across,
  ];
  raster.beginPart().capsule(x, y, 1.9, elbowX, elbowY, 1.7, wood);
  raster
    .beginPart()
    .polygon(
      [
        ...onBlade(0, 1.6),
        ...onBlade(length * 0.6, 2.8),
        ...onBlade(length, 0),
        ...onBlade(length * 0.5, -0.8),
        ...onBlade(0, -1.4),
      ],
      BRIGHT_STEEL,
      0.9,
    )
    .line(handX, handY, handX + dx * length * 0.86, handY + dy * length * 0.86, WHITE);
  raster.beginPart().capsule(elbowX, elbowY, 1.7, handX, handY, 2, wood).ellipse(handX, handY, 2.2, 2.2, colors.metal);
  raster.beginPart().ellipse(elbowX, elbowY, 2.2, 2.2, colors.metal);
}
const armSwing = ({ strideStrength, stride }: MobPose) => strideStrength * sinTurn(stride) * 0.5;

function drawBackArms(puppet: Puppet) {
  const { pose, colors, chestX, chestY, spinAngle } = puppet;
  const wood = colors.darkWood;
  if (puppet.isSpinning) {
    const straight = { x: chestX - 4, upperAngle: Math.PI, foreAngle: Math.PI, wood };
    const facing = Math.cos(spinAngle);
    drawArm(puppet, { ...straight, y: chestY + 1, bladeAngle: Math.PI - 0.05, bladeLength: 21, facing });
    if (pose.isLeader) {
      const lowerFacing = Math.sin(spinAngle);
      drawArm(puppet, {
        ...straight,
        y: chestY + 5,
        bladeAngle: Math.PI + 0.1,
        bladeLength: 17,
        facing: lowerFacing,
      });
    }
    return;
  }
  const idle = pose.breath * 0.06;
  drawArm(puppet, {
    x: chestX - 5,
    y: chestY + 1,
    upperAngle: 2.2 - armSwing(pose) + idle - pose.wind * 0.6,
    foreAngle: 1.4 - pose.wind * 0.8,
    bladeAngle: 1.1 - pose.wind * 1.6,
    bladeLength: 17,
    wood,
  });
  if (pose.isLeader) {
    drawArm(puppet, {
      x: chestX - 4,
      y: chestY - 1,
      upperAngle: -2.4 + idle,
      foreAngle: -1.7 + sinTurn(pose.time) * 0.1,
      bladeAngle: -1.1 + pose.act * 2,
      bladeLength: 16,
      wood,
    });
  }
}
function drawFrontArms(puppet: Puppet) {
  const { pose, colors, chestX, chestY } = puppet;
  const { wood } = colors;
  const idle = pose.breath * 0.06;
  const chop = smooth(pose.act * 2.6);
  const isChopping = !!pose.act;
  const upperAngle = isChopping ? lerp(-2.2, 0.55, chop) : lerp(1.2 + armSwing(pose) - idle, -2.2, smooth(pose.wind));
  drawArm(puppet, {
    x: chestX + 5,
    y: chestY + 1,
    upperAngle,
    foreAngle: upperAngle - 0.35 * pose.wind + (isChopping ? 0.15 : -0.5 + 0.5 * pose.wind),
    bladeAngle: upperAngle + (isChopping ? 0.1 : -0.9 + 0.4 * pose.wind),
    bladeLength: 19,
    wood,
  });
  if (pose.isLeader) {
    drawArm(puppet, {
      x: chestX + 5,
      y: chestY - 1,
      upperAngle: isChopping ? lerp(-1.6, 0.1, chop) : -0.7 - pose.wind * 0.9 + idle,
      foreAngle: isChopping ? 0 : -1.3 - pose.wind * 0.6,
      bladeAngle: isChopping ? 0.1 : -1.5,
      bladeLength: 16,
      wood,
    });
  }
}
/** Tay trước lúc xoay, kèm hai vệt đao chạy quanh người. */
function drawSpinningFrontArms(puppet: Puppet) {
  const { raster, pose, colors, chestX, chestY, spinAngle } = puppet;
  const straight = { x: chestX + 4, upperAngle: 0, foreAngle: 0, wood: colors.wood };
  drawArm(puppet, {
    ...straight,
    y: chestY + 1,
    bladeAngle: 0.05,
    bladeLength: 21,
    facing: Math.cos(spinAngle),
  });
  if (pose.isLeader) {
    drawArm(puppet, {
      ...straight,
      y: chestY + 5,
      bladeAngle: -0.1,
      bladeLength: 17,
      facing: Math.sin(spinAngle),
    });
  }
  for (let k = 0; k < 40; k++) {
    const angle = spinAngle + k * 0.07;
    const fade = 1 - k / 40;
    raster
      .dot(chestX + Math.cos(angle) * 34, chestY + 2 + Math.sin(angle) * 7, rgb('#ffffff', 0.7 * fade))
      .dot(
        chestX + Math.cos(angle + Math.PI) * 30,
        chestY + 3 + Math.sin(angle + Math.PI) * 6,
        rgb('#bfe0ff', 0.6 * fade),
      );
  }
}

/** Vạt áo rách bay ngược chiều đi. */
function drawRobe({ raster, pose, colors, x, y, isSpinning, spinAngle }: Puppet) {
  const flutter = sinTurn(pose.time + 0.2) * 1.2 - pose.strideStrength * 2 + (isSpinning ? Math.cos(spinAngle) * 5 : 0);
  raster
    .beginPart()
    .polygon(
      [
        ...[x - 5.5, y - 4],
        ...[x + 5.5, y - 4],
        ...[x + 7 + flutter * 0.4, y + 5],
        ...[x + 4 + flutter, y + 9],
        ...[x + 2 + flutter * 0.8, y + 6],
        ...[x - 1 + flutter, y + 10],
        ...[x - 3 + flutter, y + 6],
        ...[x - 7 + flutter, y + 9],
        ...[x - 7, y + 4],
      ],
      colors.cloth,
      1.6,
    );
  raster.line(x - 5, y - 3.4, x + 5, y - 3.4, colors.metal[1], 2);
}
/** Thân gỗ rỗng, giữa ngực có lõi sáng. */
function drawTorso({ raster, pose, colors, x, y, chestX, chestY, isSpinning }: Puppet) {
  raster
    .beginPart()
    .polygon(
      [
        ...[chestX - 7.5, chestY - 2.5],
        ...[chestX + 7.5, chestY - 2.5],
        ...[chestX + 6, chestY + 5],
        ...[x + 4.5, y - 3],
        ...[x - 4.5, y - 3],
        ...[chestX - 6, chestY + 5],
      ],
      colors.wood,
      2.4,
    );
  for (const depth of [2, 5, 8]) {
    const ribX = lerp(chestX, x, depth / 14);
    raster.line(ribX - 5.4, chestY + depth, ribX - 2, chestY + depth + 0.6, colors.darkWood[1]);
  }
  if (pose.isLeader) {
    raster
      .beginPart()
      .polygon(
        [
          ...[chestX - 8, chestY - 3],
          ...[chestX + 8, chestY - 3],
          ...[chestX + 5, chestY + 3],
          ...[chestX, chestY + 6],
          ...[chestX - 5, chestY + 3],
        ],
        GOLD,
        1.4,
      );
  }
  const coreSize = 2.6 + pose.wind * 1.2 + (isSpinning ? 1 : 0);
  raster
    .beginPart()
    .ellipse(chestX + 1, chestY + 2.4, coreSize + 1, coreSize + 1, colors.darkWood)
    .ellipse(chestX + 1, chestY + 2.4, coreSize, coreSize, colors.core)
    .dot(chestX, chestY + 1.4, WHITE);
  for (const side of [-1, 1]) {
    const [width, height] = pose.isLeader ? [3.6, 3.2] : [2.8, 2.6];
    raster.beginPart().ellipse(chestX + side * 7.4, chestY - 0.6, width, height, colors.metal);
    if (pose.isLeader) {
      const spike = [chestX + side * 7, chestY - 3, chestX + side * 13, chestY - 7, chestX + side * 10, chestY];
      raster.polygon(spike, GOLD, 0.8);
    }
  }
}

function drawHead({ raster, pose, colors, chestX, chestY, isSpinning, spinAngle }: Puppet) {
  const x = chestX + 1 + (isSpinning ? Math.cos(spinAngle) * 1.4 : 0);
  const y = chestY - 8.5 + pose.breath * 0.4 + pose.hurt;
  raster.beginPart().capsule(chestX, chestY - 3, 1.5, x, y + 4, 1.5, colors.darkWood);
  raster.beginPart().ellipse(x - 1.6, y - 1, 5.6, 5.8, HAIR);
  raster.beginPart().ellipse(x + 1, y + 0.2, 5, 5.6, PORCELAIN);
  const isAngry = pose.wind || pose.act || isSpinning;
  drawMask(raster, x, y, sinTurn(pose.time) * 0.4, rgb(isAngry ? '#ff5038' : colors.eye), !!pose.wind || isSpinning);
  if (pose.isLeader) {
    drawCrown(raster, x, y, colors.core);
  } else {
    raster
      .beginPart()
      .capsule(x - 2, y - 6, 2.2, x - 3, y - 9, 1.6, HAIR)
      .line(x - 6, y - 9, x + 2, y - 7, CRIMSON[1], 1);
  }
}
function drawMask(raster: Raster, x: number, y: number, browTilt: number, eye: number, isMouthOpen: boolean) {
  raster
    .line(x + 0.4, y - 0.8 + browTilt, x + 2.4, y - 0.4, INK, 2)
    .dot(x + 1.4, y - 0.4, eye)
    .line(x + 4, y - 0.4, x + 5, y - 0.8 + browTilt, INK, 2)
    .dot(x + 4.6, y - 0.4, eye)
    .dot(x + 0.6, y + 2, CRIMSON[1])
    .dot(x + 1.6, y + 2, CRIMSON[1])
    .box(x + 2.4, y + 3, 2, isMouthOpen ? 2.4 : 1, rgb('#8a1424'));
  // vết nứt trên mặt sứ và nốt son giữa trán
  raster
    .line(x + 0.8, y + 2.6, x + 0.8, y + 5, rgb('#a89880'))
    .line(x - 1, y - 5, x + 0.4, y - 2, rgb('#8a7a68'))
    .box(x + 2.6, y - 3.8, 1, 2, CRIMSON[1]);
}
function drawCrown(raster: Raster, x: number, y: number, jewel: Ramp) {
  raster
    .beginPart()
    .polygon(
      [
        ...[x - 5, y - 4],
        ...[x - 7, y - 11],
        ...[x - 2, y - 7],
        ...[x + 1, y - 13],
        ...[x + 3, y - 7],
        ...[x + 7, y - 10],
        ...[x + 5, y - 3.4],
      ],
      GOLD,
      1,
    )
    .ellipse(x + 1, y - 5.4, 1.5, 1.5, jewel);
}
