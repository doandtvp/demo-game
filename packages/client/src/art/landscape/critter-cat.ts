/** Mèo mướp vàng: đi, ngồi liếm chân, cuộn tròn ngủ. Vẽ quay mặt sang phải. */
import { rgb } from '../drawing/colors';
import type { Spot } from '../drawing/curves';
import { noise, sinTurn } from '../drawing/math';
import type { Painter } from '../drawing/painter';
import { tones } from '../drawing/tones';
import type { CritterClip } from './critter-clips';

const PUPIL = rgb('#140e18');
const FUR = tones('#8a4a1e', '#dc8c40', '#fcd49a');
const BELLY = tones('#b89878', '#f8e4c8', '#ffffff');
const IRIS = rgb('#8cc85c');
const NOSE = rgb('#c85c64');
const LIP = rgb('#a07860');
const WHISKER = rgb('#fff4e4', 0.7);
const CAT_GROUND = 23.4;

/** Lông: sáng tối theo khối, thêm sợi nhỏ chạy dọc thân. */
const furShade = (x: number, y: number) => (noise(x * 0.8, y * 2.2) - 0.5) * 0.2;
function drawCatLimb(painter: Painter, joints: Spot[], width: number, isFar: boolean) {
  painter.stroke(
    joints,
    width,
    width * 0.62,
    FUR,
    (t, side) => 0.5 + side * 0.22 - (isFar ? 0.24 : 0) + (Math.sin(t * 17) > 0.72 && t < 0.6 ? -0.2 : 0),
  );
  const [pawX, pawY] = joints[joints.length - 1];
  painter.ellipse(pawX + 0.5, pawY - 0.1, 1.25, 0.8, isFar ? FUR : BELLY, 0, isFar ? -0.24 : -0.04).endPart(1, 1);
}
function drawCatTail(painter: Painter, path: Spot[]) {
  painter
    .stroke(
      path,
      1.15,
      0.75,
      FUR,
      (t, side) => (Math.sin(t * 26) > 0.35 ? 0.2 : 0.54) + side * 0.22 - (t > 0.9 ? 0.2 : 0),
    )
    .endPart(1, 1);
}
/** Đầu mèo nhìn nghiêng: trán dốc, mõm nhô, tai dựng có lòng tai hồng. */
function drawCatHead(painter: Painter, x: number, y: number, turn: number, isEyeShut: boolean) {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const at = (dx: number, dy: number): Spot => [x + dx * cos - dy * sin, y + dx * sin + dy * cos];
  const ear = (dx: number, lean: number, isFar: boolean) => {
    painter.plate([...at(dx - 1.5, -1.9), ...at(dx + lean, -5.4), ...at(dx + 1.4, -2)], FUR, 0.7, isFar ? -0.2 : 0);
    if (!isFar) {
      painter.plate(
        [...at(dx - 0.6, -2.4), ...at(dx + lean, -4.4), ...at(dx + 0.7, -2.4)],
        tones('#8c4a44', '#d89084', '#f8c4b4'),
        0.5,
      );
    }
    painter.endPart(1, 1);
  };
  ear(1.4, 0.7, true);
  painter.shape(x - 5, y - 5, x + 6.4, y + 5, FUR, (px, py) => {
    const dx = (px - x) * cos + (py - y) * sin;
    const dy = (py - y) * cos - (px - x) * sin;
    const skull = (dx / 3.3) ** 2 + ((dy + 0.1) / 2.9) ** 2;
    const muzzle = ((dx - 2.7) / 1.8) ** 2 + ((dy - 0.9) / 1.35) ** 2;
    if (Math.min(skull, muzzle) > 1) return NaN;
    // vằn chữ M trên trán và vệt kẻ từ đuôi mắt ra má
    const isMark = (dy < -1.3 && Math.sin(dx * 4.4) > 0.5) || (dx < -0.4 && Math.abs(dy - 0.5 - dx * -0.16) < 0.32);
    return 0.62 - dy * 0.1 + dx * 0.035 + furShade(px, py) - (isMark ? 0.34 : 0);
  });
  painter.endPart(1, 1);
  ear(-1.1, 0.2, false);
  const [muzzleX, muzzleY] = at(2.8, 1.3);
  painter.ellipse(muzzleX, muzzleY, 1.5, 0.95, BELLY, turn, 0.04).endPart(0, 0);
  painter
    .dot(...at(4.2, 0.4), NOSE)
    .dot(...at(3.7, 0.4), NOSE)
    .dot(...at(3.6, 1.6), LIP);
  if (isEyeShut) {
    for (const dx of [0.8, 1.3, 1.8]) {
      painter.dot(...at(dx, dx === 1.3 ? 0 : -0.3), PUPIL);
    }
  } else {
    for (const [dx, dy, color] of [
      [0.9, -0.9, PUPIL],
      [1.4, -0.9, PUPIL],
      [1.9, -0.7, PUPIL],
      [0.9, -0.4, IRIS],
      [1.4, -0.4, PUPIL],
      [1.9, -0.3, IRIS],
      [1.4, 0.1, IRIS],
    ] as const) {
      painter.dot(...at(dx, dy), color);
    }
  }
  for (const [dx, dy] of [
    [4.6, 1.4],
    [5.2, 1.2],
    [5.8, 1.1],
    [4.4, 2],
    [5, 2.2],
    [5.6, 2.5],
  ]) {
    painter.dot(...at(dx, dy), WHISKER);
  }
}

/** Thân mèo đang đi: lưng dài hơi võng, vai và hông nhô, bụng sáng. */
function drawWalkingCat(painter: Painter, t: number, isRunning: boolean) {
  const height = isRunning ? 7.6 : 9;
  const top = CAT_GROUND - height;
  const sway = sinTurn(t) * 0.35;
  const tail: Spot[] = isRunning
    ? [
        [7.4, top - 1.6],
        [3.6, top - 2.6],
        [0.8, top - 1.2 + sway],
      ]
    : [
        [7.4, top - 1.6],
        [4.2, top - 3.4],
        [3, top - 7.4],
        [4.6 + sway * 2, top - 11],
      ];
  drawCatTail(painter, tail);
  const reach = isRunning ? 4.6 : 2.5;
  const leg = (rootX: number, phase: number, isHind: boolean, isFar: boolean) => {
    const swing = sinTurn(t + phase) * reach;
    const lift = Math.max(0, Math.cos((t + phase) * Math.PI * 2)) * 1.7;
    const bend = isHind ? -1.5 : 0.9;
    const joints: Spot[] = [
      [rootX, top + 1],
      [rootX + swing * 0.35 + (isHind ? 0.9 : -0.3), top + height * 0.42],
      [rootX + swing * 0.7 + bend, top + height * 0.7 - lift * 0.5],
      [rootX + swing, CAT_GROUND - 0.6 - lift],
    ];
    drawCatLimb(painter, joints, isHind ? 1.9 : 1.45, isFar);
  };
  leg(9.6, 0.5, true, true);
  leg(20.6, 0, false, true);
  painter.shape(5, top - 4.4, 24, top + 4.6, FUR, (x, y) => {
    const along = (x - 6.4) / 16;
    if (along < 0 || along > 1) return NaN;
    const back =
      top -
      2.7 -
      Math.sin(along * Math.PI) * -0.5 -
      Math.exp(-(((along - 0.86) / 0.13) ** 2)) * 0.8 -
      Math.exp(-(((along - 0.1) / 0.14) ** 2)) * 0.5 +
      sway * (along - 0.5);
    const belly = top + 2.7 - Math.sin(along * Math.PI) * 0.5 + Math.exp(-(((along - 0.82) / 0.18) ** 2)) * 0.6;
    const round = Math.min(1, along * 9, (1 - along) * 9) ** 0.5;
    const middle = (back + belly) / 2;
    const v = (y - middle) / (((belly - back) / 2) * round);
    if (Math.abs(v) > 1) return NaN;
    // vằn ngang thân, cong theo sườn, nhạt dần xuống bụng
    const band = Math.sin(along * 34 + v * 1.5 + noise(along * 6, v) * 2.4);
    const isStripe = band > 0.42 && v < 0.35;
    return 0.6 - v * 0.24 + (v > 0.55 ? 0.12 : 0) + furShade(x, y) - (isStripe ? 0.3 : 0);
  });
  painter.endPart(1, 1);
  leg(8, 0, true, false);
  leg(19.4, 0.5, false, false);
  painter
    .stroke(
      [
        [21, top - 0.4],
        [23.4, top - 3.4],
      ],
      2.1,
      1.9,
      FUR,
      (_, side) => 0.54 + side * 0.2,
    )
    .endPart(1, 0);
  drawCatHead(painter, 25.4, top - 4.8 + (isRunning ? 1.6 : 0) + sway * 0.6, isRunning ? 0.12 : 0.04, false);
}
/** Ngồi thẳng lưng, một chân trước đưa lên liếm. */
function drawSittingCat(painter: Painter, t: number) {
  const ground = CAT_GROUND;
  const lick = Math.max(0, sinTurn(t * 2));
  const flick = sinTurn(t) * 1.4;
  drawCatTail(painter, [
    [9.6, ground - 1.6],
    [5.6, ground - 1],
    [3, ground - 2.4 - flick * 0.4],
    [2.4, ground - 5 - flick],
  ]);
  // lưng cong từ hông lên gáy
  painter.shape(6, ground - 17, 21, ground, FUR, (x, y) => {
    const v = (ground - y) / 13.4;
    if (v < 0 || v > 1) return NaN;
    const back = 7.4 + v ** 1.6 * 7.6 - Math.sin(v * Math.PI) * 1.4;
    const front = 18.6 - Math.sin(v * Math.PI) * -0.7 - v * 1.2;
    const middle = (back + front) / 2;
    const u = (x - middle) / ((front - back) / 2);
    if (Math.abs(u) > 1) return NaN;
    const isStripe = Math.sin(v * 27 + u * 2.2 + noise(v * 5, u) * 2) > 0.5 && u < 0.36;
    return 0.56 + u * 0.22 - (v < 0.08 ? 0.12 : 0) + furShade(y, x) - (isStripe ? 0.3 : 0);
  });
  painter.endPart(1, 1);
  painter.ellipse(11.4, ground - 3.6, 4, 3.6, FUR, -0.2).endPart(1, 1);
  painter
    .stroke(
      [
        [17.6, ground - 11],
        [18.4, ground - 7],
        [17.8, ground - 4],
      ],
      1.2,
      0.9,
      BELLY,
      (_, side) => 0.56 + side * 0.16,
    )
    .endPart(0, 0);
  drawCatLimb(
    painter,
    [
      [16.6, ground - 8],
      [16.8, ground - 4],
      [16.9, ground - 0.6],
    ],
    1.4,
    false,
  );
  drawCatHead(painter, 18 + lick * 0.5, ground - 15.2 + lick * 1.6, 0.1 + lick * 0.4, lick > 0.25);
  const raised: Spot[] = [
    [17.6, ground - 8.4],
    [20.6, ground - 7.4 - lick],
    [22, ground - 9.4 - lick * 3.4],
  ];
  drawCatLimb(painter, raised, 1.35, false);
}
/** Cuộn tròn ngủ: lưng phập phồng, đầu gối lên chân, đuôi vòng ra trước mũi. */
function drawSleepingCat(painter: Painter, t: number) {
  const ground = CAT_GROUND;
  const breath = sinTurn(t) * 0.45;
  painter.shape(4, ground - 11, 25, ground, FUR, (x, y) => {
    const u = (x - 14) / 9.4;
    const v = (y - ground + 4.2) / (4.5 + breath);
    if (Math.abs(u) ** 2.3 + Math.abs(v) ** 2 > 1 || y > ground - 0.1) return NaN;
    // vằn tỏa theo vòng lưng cong
    const angle = Math.atan2(y - ground - 1, x - 15);
    const isStripe = Math.sin(angle * 15 + noise(u * 3, v * 3) * 2) > 0.45 && v < 0.35;
    return 0.6 - v * 0.26 + u * 0.08 + furShade(x, y) - (isStripe ? 0.3 : 0);
  });
  painter.endPart(1, 1);
  painter.ellipse(8.8, ground - 3.4, 3.8, 3.2, FUR, -0.3).endPart(1, 1);
  drawCatLimb(
    painter,
    [
      [17, ground - 2.6],
      [19.6, ground - 1.2],
      [22.6, ground - 0.8],
    ],
    1.2,
    false,
  );
  drawCatHead(painter, 20.2, ground - 4.2 + breath * 0.3, 0.3, true);
  const twitch = t > 0.8 ? sinTurn(t * 5) * 0.7 : 0;
  drawCatTail(painter, [
    [6.4, ground - 2],
    [10.4, ground - 0.9],
    [15.4, ground - 0.9],
    [18.6, ground - 1.6 - twitch],
  ]);
}
export function drawCat(painter: Painter, clip: CritterClip, t: number) {
  if (clip === 'rest') {
    drawSleepingCat(painter, t);
  } else if (clip === 'act') {
    drawSittingCat(painter, t);
  } else {
    drawWalkingCat(painter, t, clip === 'flee');
  }
}
