/** Con vật quanh nhà: gà mái, gà con, mèo. Chỉ để ngắm. Con nào cũng vẽ quay mặt sang phải. */
import { createPaintJob } from '../drawing/atlas';
import type { BakeJob } from '../drawing/atlas';
import type { Spot } from '../drawing/curves';
import { sinTurn } from '../drawing/math';
import type { Painter } from '../drawing/painter';
import { rgb } from '../drawing/colors';
import { tones } from '../drawing/tones';
import type { Tones } from '../drawing/tones';

export type CritterKind = 'hen' | 'chick' | 'cat';
type CritterClip = 'rest' | 'walk' | 'act' | 'flee';

export interface CritterSheet {
  w: number;
  h: number;
  /** act là thói quen của nó: gà mổ thóc, mèo liếm chân. */
  clips: Record<CritterClip, { firstFrame: number; frameCount: number; seconds: number }>;
}
interface CritterArt {
  w: number;
  h: number;
  clips: Record<CritterClip, { frameCount: number; seconds: number }>;
  paint: (painter: Painter, clip: CritterClip, t: number) => void;
}

const EYE = rgb('#1c1420');
const BEAK = tones('#a0601c', '#f0a83c', '#ffe08c');
const COMB = tones('#8c1c24', '#e04040', '#ff9078');

// ---------- Gà ----------
interface FowlLook {
  feather: Tones;
  wing: Tones;
  tail: Tones | null;
  /** Gà con: tròn xoe, không mào. */
  isChick: boolean;
}
const HEN: FowlLook = {
  feather: tones('#8c4a24', '#d08a4c', '#f8d49c'),
  wing: tones('#6c3420', '#a8602c', '#e0a460'),
  tail: tones('#1c2c34', '#2c5a5c', '#6cb09c'),
  isChick: false,
};
const CHICK: FowlLook = {
  feather: tones('#c08a28', '#f8d050', '#fff4b0'),
  wing: tones('#b07820', '#e8b43c', '#ffe48c'),
  tail: null,
  isChick: true,
};
/** Gà thu trong khung `size`; mọi số đo tính theo phần của nó nên gà con chỉ là gà mái thu nhỏ và tròn hơn. */
function drawFowl(
  painter: Painter,
  look: FowlLook,
  size: number,
  ground: number,
  middle: number,
  clip: CritterClip,
  t: number,
) {
  const isPecking = clip === 'act';
  const isFleeing = clip === 'flee';
  const stride = clip === 'walk' || isFleeing ? sinTurn(t) : 0;
  const bob = Math.abs(stride) * size * 0.05;
  // mổ hai cái rồi ngẩng lên nuốt
  const peck = isPecking ? Math.max(0, Math.sin(Math.min(1, t * 1.5) * Math.PI * 3)) : 0;
  const at = (x: number, y: number): Spot => [middle + x * size, ground - y * size - bob];
  for (const side of [-1, 1]) {
    const foot = side * stride * 0.16;
    const lift = Math.max(0, side * stride) * 0.06;
    painter.stroke(
      [at(-0.02 + side * 0.05, 0.2), [middle + (foot + 0.02) * size, ground - lift * size]],
      size * 0.022 + 0.12,
      0.3,
      BEAK,
      () => 0.4,
    );
    painter.stroke(
      [
        [middle + foot * size, ground - lift * size - 0.2],
        [middle + (foot + 0.1) * size, ground - lift * size - 0.1],
      ],
      0.35,
      0.3,
      BEAK,
      () => 0.5,
    );
  }
  painter.endPart(1, 0);
  if (look.tail) {
    for (const [lean, length] of [
      [-0.46, 0.34],
      [-0.4, 0.44],
      [-0.3, 0.46],
    ]) {
      const path: Spot[] = [
        at(-0.24, 0.42),
        at(-0.24 + lean * 0.6, 0.5 + length * 0.7),
        at(-0.24 + lean, 0.42 + length * 0.7),
      ];
      painter
        .stroke(path, size * 0.05, size * 0.03, look.tail, (_, side) => 0.5 + side * 0.24, size * 0.03)
        .endPart(1, 0);
    }
  }
  const lean = peck * 0.5;
  const [bodyX, bodyY] = at(0, 0.4);
  painter.ellipse(bodyX, bodyY, size * 0.33, size * 0.25, look.feather, -0.2 + lean * 0.5).endPart(1, 1);
  const headX = 0.3 + peck * 0.16 + (isFleeing ? 0.06 : 0);
  const headY = (look.isChick ? 0.62 : 0.76) - peck * 0.56;
  painter.stroke(
    [at(0.14, 0.44), at(0.27 + peck * 0.05, 0.56 - peck * 0.2), at(headX, headY)],
    size * 0.16,
    size * 0.1,
    look.feather,
    (_, side) => 0.56 + side * 0.24,
  );
  painter
    .ellipse(
      ...at(headX, headY),
      size * (look.isChick ? 0.17 : 0.12),
      size * (look.isChick ? 0.16 : 0.115),
      look.feather,
    )
    .endPart(1, 0);
  const tip = peck > 0.5 ? [0.05, -0.12] : [0.13, -0.02];
  painter
    .stroke(
      [at(headX + 0.08, headY - 0.01), at(headX + 0.08 + tip[0], headY + tip[1])],
      size * 0.04,
      0.2,
      BEAK,
      () => 0.6,
    )
    .endPart(1, 0);
  if (!look.isChick) {
    for (const [x, y] of [
      [-0.06, 0.12],
      [0, 0.15],
      [0.06, 0.12],
    ]) {
      painter.ellipse(...at(headX + x, headY + y), size * 0.042, size * 0.05, COMB);
    }
    painter.ellipse(...at(headX + 0.08, headY - 0.1), size * 0.035, size * 0.055, COMB).endPart(1, 0);
  }
  painter.dot(...at(headX + 0.045, headY + 0.03), EYE);
  // cánh: chạy hoảng thì quạt lên
  const flap = isFleeing ? 0.4 + 0.6 * Math.abs(sinTurn(t * 2)) : 0;
  const wing: Spot[] = [at(0.08, 0.46), at(-0.08, 0.38 + flap * 0.4), at(-0.26, 0.36 + flap * 0.62)];
  painter
    .stroke(
      wing,
      size * 0.12,
      size * 0.04,
      look.wing,
      (s, side) => 0.5 + side * 0.26 + Math.sin(s * 14) * 0.1,
      size * 0.05,
    )
    .endPart(2, 1);
}

// ---------- Mèo ----------
const FUR = tones('#a8541c', '#f0963c', '#ffd890');
const STRIPE = tones('#6c2c14', '#b05420', '#e08c44');
const BELLY = tones('#c8a888', '#fff0dc', '#ffffff');
function drawCat(painter: Painter, clip: CritterClip, t: number) {
  const ground = 21.4;
  if (clip === 'rest') {
    drawSleepingCat(painter, ground, t);
    return;
  }
  const isSitting = clip === 'act';
  const isRunning = clip === 'flee';
  const stride = isSitting ? 0 : sinTurn(t);
  const tailWave = sinTurn(t * (isSitting ? 1 : 2)) * 1.6;
  if (isSitting) {
    const lick = Math.max(0, sinTurn(t * 2));
    painter.stroke(
      [
        [8, ground - 1.4],
        [3.4, ground - 1.6],
        [2.4, ground - 5 - tailWave],
        [4.4, ground - 7.4 - tailWave],
      ],
      1.3,
      0.8,
      FUR,
      (s, side) => (Math.sin(s * 22) > 0.5 ? 0.24 : 0.54) + side * 0.2,
    );
    painter.endPart(1, 0);
    painter
      .ellipse(10.4, ground - 5, 5, 5, FUR)
      .ellipse(13, ground - 8, 3.6, 4.6, FUR, 0.2)
      .endPart(1, 1);
    painter
      .stroke(
        [
          [9, ground - 9.6],
          [7.6, ground - 6.4],
        ],
        0.7,
        0.5,
        STRIPE,
        () => 0.4,
      )
      .endPart(0, 0);
    painter.capsule(13.2, ground - 5.6, 1.4, 13.4, ground - 0.9, 1.3, FUR).endPart(1, 0);
    painter.ellipse(15.2, ground - 7, 1.7, 2.6, BELLY).endPart(0, 0);
    drawCatHead(painter, 15.4 + lick * 0.4, ground - 13 + lick * 1.4, lick > 0.3);
    // chân trước đưa lên liếm
    painter.capsule(15.4, ground - 6.4, 1.3, 18.4, ground - 6 - lick * 3, 1.2, FUR).endPart(1, 1);
    painter.ellipse(18.6, ground - 6.2 - lick * 3.2, 1.2, 1.1, BELLY).endPart(0, 0);
    return;
  }
  const height = isRunning ? 7 : 8;
  painter.stroke(
    [
      [6, ground - height - 1],
      [2.6, ground - height - 3],
      [1.8, ground - height - 7 - tailWave],
    ],
    1.2,
    0.8,
    FUR,
    (s, side) => (Math.sin(s * 20) > 0.5 ? 0.24 : 0.54) + side * 0.2,
  );
  painter.endPart(1, 0);
  for (const [rootX, phase, isFar] of [
    [8, 0.5, 1],
    [17, 0, 1],
    [6.6, 0, 0],
    [15.8, 0.5, 0],
  ]) {
    const swing = (isRunning ? 3.6 : 2) * sinTurn(t + phase);
    const lift = Math.max(0, Math.cos((t + phase) * Math.PI * 2)) * 1.4;
    painter
      .capsule(rootX, ground - height + 1, 1.6, rootX + swing, ground - 1 - lift, 1.1, FUR, isFar ? -0.24 : 0)
      .endPart(1, 1);
  }
  painter
    .capsule(7.4, ground - height - 0.4 + stride * 0.3, 3.1, 16.4, ground - height - 0.8 - stride * 0.3, 2.9, FUR)
    .endPart(1, 1);
  for (const x of [8.4, 11, 13.6]) {
    painter.stroke(
      [
        [x, ground - height - 3.4],
        [x - 0.5, ground - height - 0.6],
      ],
      0.65,
      0.4,
      STRIPE,
      () => 0.4,
    );
  }
  painter.endPart(0, 0);
  drawCatHead(painter, 19.6, ground - height - 4 + stride * 0.4, false);
}
function drawCatHead(painter: Painter, x: number, y: number, isBlinking: boolean) {
  for (const side of [-1, 1]) {
    painter.plate([x + side * 3.4, y - 1, x + side * 2.9, y - 5.4, x + side * 0.6, y - 2.8], FUR, 0.8).endPart(1, 1);
  }
  painter.ellipse(x, y, 3.9, 3.4, FUR).endPart(1, 1);
  painter.ellipse(x + 1, y + 1.4, 2, 1.4, BELLY).endPart(0, 0);
  painter
    .stroke(
      [
        [x, y - 3.2],
        [x + 0.2, y - 1.8],
      ],
      0.5,
      0.3,
      STRIPE,
      () => 0.4,
    )
    .endPart(0, 0);
  for (const eyeX of [-1.2, 2.2]) {
    painter.dot(x + eyeX, y - 0.2, EYE).dot(x + eyeX + (isBlinking ? 0.5 : 0), y + (isBlinking ? -0.2 : 0.3), EYE);
  }
  painter.dot(x + 1, y + 0.9, rgb('#e06c78'));
}
/** Cuộn tròn ngủ, lưng phập phồng, chót đuôi thỉnh thoảng giật. */
function drawSleepingCat(painter: Painter, ground: number, t: number) {
  const breath = sinTurn(t) * 0.5;
  painter.shape(3, ground - 10, 21, ground, FUR, (x, y) => {
    const u = (x - 12) / 8.4;
    const v = (y - ground + 4.3) / (4.4 + breath * 0.5);
    if (u * u + v * v > 1 || y > ground) return NaN;
    const isStripe = Math.sin(u * 11 + v * 1.6) > 0.62 && v < 0.1;
    return 0.58 - v * 0.3 + u * 0.12 - (isStripe ? 0.32 : 0);
  });
  painter.endPart(1, 1);
  drawCatHead(painter, 17.4, ground - 3.6 + breath * 0.3, true);
  const twitch = t > 0.8 ? sinTurn(t * 5) * 0.8 : 0;
  painter.stroke(
    [
      [4.6, ground - 2.6],
      [9, ground - 0.9],
      [14.6, ground - 1.2 - twitch],
    ],
    1.4,
    1,
    FUR,
    (s, side) => (Math.sin(s * 20) > 0.5 ? 0.28 : 0.58) + side * 0.2,
  );
  painter.endPart(1, 0);
}

const FOWL_CLIPS: CritterArt['clips'] = {
  rest: { frameCount: 1, seconds: 1 },
  walk: { frameCount: 8, seconds: 0.5 },
  act: { frameCount: 12, seconds: 1.1 },
  flee: { frameCount: 8, seconds: 0.26 },
};
const CRITTERS: Record<CritterKind, CritterArt> = {
  hen: { w: 32, h: 24, clips: FOWL_CLIPS, paint: (painter, clip, t) => drawFowl(painter, HEN, 20, 23.2, 16, clip, t) },
  chick: {
    w: 14,
    h: 12,
    clips: FOWL_CLIPS,
    paint: (painter, clip, t) => drawFowl(painter, CHICK, 10, 11.2, 6.4, clip, t),
  },
  cat: {
    w: 26,
    h: 22,
    clips: {
      rest: { frameCount: 12, seconds: 2.6 },
      walk: { frameCount: 8, seconds: 0.6 },
      act: { frameCount: 12, seconds: 1.8 },
      flee: { frameCount: 8, seconds: 0.32 },
    },
    paint: drawCat,
  },
};
const CLIP_ORDER: CritterClip[] = ['rest', 'walk', 'act', 'flee'];

export function critterSheet(kind: CritterKind): CritterSheet {
  const { w, h, clips } = CRITTERS[kind];
  let next = 0;
  const placed = CLIP_ORDER.map(name => {
    const firstFrame = next;
    next += clips[name].frameCount;
    return [name, { ...clips[name], firstFrame }];
  });
  return { w, h, clips: Object.fromEntries(placed) as CritterSheet['clips'] };
}
export function bakeCritter(kind: CritterKind): BakeJob {
  const { w, h, clips, paint } = CRITTERS[kind];
  const frames = CLIP_ORDER.flatMap(name =>
    Array.from({ length: clips[name].frameCount }, (_, i) => ({ name, t: i / clips[name].frameCount })),
  );
  return createPaintJob(w, h, frames.length, (painter, i) => paint(painter, frames[i].name, frames[i].t));
}
