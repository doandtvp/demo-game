/** Thần thông Kim Đan: kiếm đan, ngũ hành, mảnh kim thân vỡ, tên sao, phượng hoàng và lũ quỷ. */
import { ramp, rgb, withAlpha } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { hash2d, lerp, noise, smooth, TAU } from '../drawing/math';
import { WHITE } from '../drawing/palette';
import type { Raster } from '../drawing/raster';
import { FIRE_STOPS, ICE_STOPS, LEAF_STOPS, paintField } from './color-field';
import { createAnimation } from './effect-animation';
import { drawBlade, drawShard, ROCK } from './effect-shapes';

const GOLD_STOPS = [
  [0.84, rgb('#fffef0')],
  [0.62, rgb('#fff0a8')],
  [0.42, rgb('#ffcc50', 0.95)],
  [0.24, rgb('#e0862a', 0.75)],
  [0.12, rgb('#8c4a1c', 0.4)],
] as const;
const CORE_BLADE: Ramp = ramp('#d8902c', '#ffe48a', '#fffdf0');
const CORE_PLATE: Ramp = ramp('#b8741c', '#ffcf58', '#fff8d0');

/** Kiếm Đan: thanh kiếm vàng khổng lồ bổ xuống từ trên cao, cắm đất rồi tan thành tia. */
export const coreSwordEffect = () =>
  createAnimation({ w: 190, h: 220, frameCount: 18, duration: 0.72, originY: 210 / 220 }, (raster, i) => {
    const t = i / 17;
    const fall = smooth(t / 0.2);
    const fade = 1 - smooth((t - 0.55) / 0.45);
    const tipY = 210 - (1 - fall) * 130;
    paintField(
      raster,
      (x, y) => {
        const aside = Math.abs(x - 95);
        const column = y < tipY ? (1 - aside / (22 - 12 * t)) * (0.35 + 0.5 * (y / tipY)) * fade : 0;
        const spread = smooth((t - 0.16) / 0.3) * 92;
        const height = (210 - y) / (8 + 26 * fade);
        const burst = spread > 2 && aside < spread ? (1 - aside / spread) * (1.05 - height) * fade : 0;
        return Math.max(column, burst) + (noise(x * 0.12, y * 0.05 - t * 9) - 0.5) * 0.24 * fade;
      },
      GOLD_STOPS,
    );
    drawBlade(raster, 95, tipY, 128, 11, CORE_BLADE, fade);
    if (t < 0.18) return;
    const since = (t - 0.18) / 0.82;
    for (let k = 0; k < 14; k++) {
      const angle = -0.25 - hash2d(k, 2) * 2.64;
      const distance = 20 + (46 + hash2d(k, 7) * 40) * smooth(since * 1.6);
      const x = 95 + Math.cos(angle) * distance;
      const y = 206 + Math.sin(angle) * distance;
      raster.line(x, y, x + Math.cos(angle) * 9, y + Math.sin(angle) * 9, withAlpha(WHITE, fade), 2);
    }
  });

/** Mỗi hệ một đoạn mười khung trong cùng tấm hình: Kim, Thủy, Mộc, Hỏa, Thổ. */
export const ELEMENT_BURST_FRAMES = 10;
const ELEMENT_PAINTERS: ((raster: Raster, t: number) => void)[] = [
  paintMetal,
  paintWater,
  paintWood,
  paintFire,
  paintEarth,
];
const BURST_GROUND = 108;
const BURST_MIDDLE = 90;

export const elementBurstEffect = () =>
  createAnimation(
    {
      w: 180,
      h: 116,
      frameCount: ELEMENT_BURST_FRAMES * ELEMENT_PAINTERS.length,
      duration: 0.44 * ELEMENT_PAINTERS.length,
      originY: BURST_GROUND / 116,
    },
    (raster, i) => {
      const element = Math.floor(i / ELEMENT_BURST_FRAMES);
      ELEMENT_PAINTERS[element](raster, (i % ELEMENT_BURST_FRAMES) / (ELEMENT_BURST_FRAMES - 1));
    },
  );

/** Kim: mười hai lưỡi sắc đâm tỏa ra. */
function paintMetal(raster: Raster, t: number) {
  const reach = smooth(t * 2.2);
  const fade = 1 - smooth((t - 0.5) / 0.5);
  for (let k = 0; k < 11; k++) {
    const angle = -Math.PI * ((k + 0.5) / 11);
    const length = (50 + (k % 2) * 30) * reach;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle) * 0.92];
    const from = 14 * reach + 40 * smooth((t - 0.4) / 0.6);
    const at = (d: number, n: number): [number, number] => [
      BURST_MIDDLE + cos * d - sin * n,
      BURST_GROUND - 6 + sin * d + cos * n,
    ];
    const colors: Ramp = [
      withAlpha(rgb('#b88a34'), fade),
      withAlpha(rgb('#f4e2a4'), fade),
      withAlpha(rgb('#ffffff'), fade),
    ];
    raster
      .beginPart()
      .polygon(
        [...at(from, 0), ...at((from + length) / 2, -4), ...at(length, 0), ...at((from + length) / 2, 4)],
        colors,
        1.4,
      );
  }
}
/** Thủy: nước bắn lên thành vương miện, mỗi ngọn cong ra ngoài và đứt giọt ở đầu. */
function paintWater(raster: Raster, t: number) {
  const height = 74 * Math.sin(Math.PI * Math.min(1, t * 0.98 + 0.1));
  const spread = 0.5 + 0.5 * smooth(t * 1.5);
  const fade = 1 - smooth((t - 0.7) / 0.3);
  paintField(
    raster,
    (x, y) => {
      const distance = Math.hypot((x - BURST_MIDDLE) / (76 * spread), (y - BURST_GROUND + 4) / 11);
      return (1 - Math.abs(distance - 0.66) * 2.4) * (0.6 + noise(x * 0.16, y * 0.3 + t * 6) * 0.6) * fade;
    },
    ICE_STOPS,
  );
  const tongues = Array.from({ length: 13 }, (_, k) => ((k + 0.5) / 13) * TAU).sort(
    (a, b) => Math.sin(a) - Math.sin(b),
  );
  tongues.forEach((angle, k) => {
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const isFar = sin < 0;
    const colors: Ramp = isFar
      ? [rgb('#1c5cb0', fade), rgb('#3c8cdc', fade), rgb('#8cd0ff', fade)]
      : [rgb('#3888dc', fade), rgb('#7ccaff', fade), rgb('#f0fcff', fade)];
    const rise = height * (0.62 + hash2d(k, 4) * 0.42) * (isFar ? 1.1 : 0.82);
    const [footX, footY] = [BURST_MIDDLE + cos * 46 * spread, BURST_GROUND - 5 + sin * 6];
    const [bendX, bendY] = [BURST_MIDDLE + cos * 52 * spread, footY - rise * 0.6];
    const [tipX, tipY] = [BURST_MIDDLE + cos * 72 * spread, footY - rise];
    raster
      .beginPart()
      .polygon([footX - 8, footY, bendX - 4.5, bendY, tipX, tipY, bendX + 4.5, bendY, footX + 8, footY], colors, 2.4);
    raster.ellipse(tipX + cos * 6, tipY - 5 + 26 * t * t, 2.2, 2.8, colors);
  });
}
/** Mộc: mầm cây vọt lên, xòe lá. */
function paintWood(raster: Raster, t: number) {
  const grown = smooth(t * 1.9);
  const fade = 1 - smooth((t - 0.66) / 0.34);
  paintField(
    raster,
    (x, y) => 0.5 * fade * (1 - Math.hypot((x - BURST_MIDDLE) / (80 * grown + 1), (y - BURST_GROUND) / 9)),
    LEAF_STOPS,
  );
  const stem: Ramp = [rgb('#2c6a34', fade), rgb('#58a848', fade), rgb('#b8e880', fade)];
  const leaf: Ramp = [rgb('#3c9c48', fade), rgb('#90e068', fade), rgb('#f0ffc8', fade)];
  for (let k = 0; k < 7; k++) {
    const rootX = BURST_MIDDLE + (k - 3) * 22;
    const height = (46 + hash2d(k, 4) * 36) * grown;
    const bend = (k - 3) * 5 * grown;
    const [topX, topY] = [rootX + bend, BURST_GROUND - height];
    raster.beginPart().capsule(rootX, BURST_GROUND, 2.6, topX, topY, 1.2, stem);
    for (const [at, side] of [
      [0.45, -1],
      [0.68, 1],
      [1, 0],
    ]) {
      const x = lerp(rootX, topX, at);
      const y = lerp(BURST_GROUND, topY, at);
      const size = 18 * grown * (side ? 0.8 : 1);
      const [tipX, tipY] = [x + side * size + (side ? 0 : bend * 0.2), y - size * (side ? 0.6 : 1.1)];
      raster
        .beginPart()
        .polygon(
          [x, y, x + side * size * 0.4 - 3, y - size * 0.5, tipX, tipY, x + side * size * 0.6 + 3, y - size * 0.08],
          leaf,
          1.4,
        );
    }
  }
}
/** Hỏa: ngọn lửa bùng cao. */
function paintFire(raster: Raster, t: number) {
  const width = 34 + 48 * smooth(t * 1.6);
  const height = 96 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.16));
  paintField(
    raster,
    (x, y) => {
      const across = Math.abs(x - BURST_MIDDLE) / width;
      const up = (BURST_GROUND - y) / (height * (1 - across * across * 0.7) + 1);
      if (across > 1 || up < 0) return 0;
      return (1.12 - up) * (0.42 + noise(x * 0.11, y * 0.07 + t * 9) * 0.95) * (1 - across ** 4) * (1.1 - t * 0.55);
    },
    FIRE_STOPS,
  );
}
/** Thổ: đá nhọn trồi lên thành hàng, giữa cao hai bên thấp. */
function paintEarth(raster: Raster, t: number) {
  const grown = smooth(t * 2.4) * (1 - smooth((t - 0.72) / 0.28));
  for (const k of [0, 6, 1, 5, 2, 4, 3]) {
    const side = k - 3;
    const height = (82 - Math.abs(side) * 15) * grown;
    if (height > 3) {
      drawShard(raster, BURST_MIDDLE + side * 22, BURST_GROUND + 1, height, 11, side * 4, ROCK);
    }
  }
  for (let k = 0; k < 16; k++) {
    const angle = -0.3 - hash2d(k, 8) * 2.5;
    const distance = (30 + hash2d(k, 9) * 50) * smooth(t * 1.4);
    const y = BURST_GROUND - 10 + Math.sin(angle) * distance + 34 * t * t;
    raster.box(BURST_MIDDLE + Math.cos(angle) * distance, y, 3, 3, rgb(k % 2 ? '#a8a0bc' : '#ffd890', 1 - t * 0.7));
  }
}

/** Kim thân vỡ: những mảnh vàng văng ra quanh người, giữa là quầng sáng. */
export const shatterEffect = () =>
  createAnimation({ w: 220, h: 150, frameCount: 14, duration: 0.56, originY: 126 / 150 }, (raster, i) => {
    const t = i / 13;
    const out = smooth(t * 1.5);
    const fade = 1 - smooth((t - 0.45) / 0.55);
    paintField(
      raster,
      (x, y) => {
        const distance = Math.hypot((x - 110) / 104, (y - 106) / 62);
        const ring = 1 - Math.abs(distance - out * 0.92) / (0.2 * (1.2 - t));
        const core = (1 - distance / (0.62 - t * 0.4)) * Math.max(0, 1 - t * 1.6);
        return Math.max(ring * 0.8, core) * fade;
      },
      GOLD_STOPS,
    );
    const colors: Ramp = [
      withAlpha(CORE_PLATE[0], fade),
      withAlpha(CORE_PLATE[1], fade),
      withAlpha(CORE_PLATE[2], fade),
    ];
    for (let k = 0; k < 18; k++) {
      const angle = -0.2 - (k / 17) * (Math.PI - 0.4) + (hash2d(k, 3) - 0.5) * 0.2;
      const distance = 14 + (58 + hash2d(k, 4) * 40) * out;
      const x = 110 + Math.cos(angle) * distance;
      const y = 108 + Math.sin(angle) * distance * 0.92 + 26 * t * t;
      const size = 4 + hash2d(k, 5) * 5;
      const turn = angle + t * 5 * (k % 2 ? 1 : -1);
      const corner = (a: number, r: number): [number, number] => [
        x + Math.cos(turn + a) * r,
        y + Math.sin(turn + a) * r,
      ];
      raster
        .beginPart()
        .polygon(
          [...corner(0, size * 1.3), ...corner(1.9, size), ...corner(3.6, size * 0.8), ...corner(4.8, size)],
          colors,
          1,
        );
    }
  });

/** Mảnh vảy vàng bay quanh người trong lúc kim thân bất hoại. */
export const orbitingPlateEffect = () =>
  createAnimation({ w: 12, h: 16, frameCount: 1, duration: 1, loop: true }, raster => {
    raster
      .beginPart()
      .polygon([6, 1, 11, 5, 10, 11, 6, 15, 2, 11, 1, 5], CORE_PLATE, 2)
      .line(6, 3, 6, 12, rgb('#fffdf0'));
    raster.outline();
  });

/** Tên sao của Cửu Tinh: đầu là ngôi sao tám cánh, đuôi rải bụi sao. */
export const starArrowEffect = () =>
  createAnimation({ w: 74, h: 26, frameCount: 6, duration: 0.2, loop: true, originX: 1 - 14 / 74 }, (raster, i) => {
    const t = i / 6;
    paintField(
      raster,
      (x, y) => {
        const along = x / 60;
        if (along > 1) return 0;
        return (along - Math.abs(y - 13) / (2 + along * 5)) * (0.5 + noise(x * 0.16 - t * 6, y * 0.4, 99) * 0.75);
      },
      [
        [0.7, WHITE],
        [0.46, rgb('#d8ecff')],
        [0.28, rgb('#8ab8ff', 0.9)],
        [0.12, rgb('#5a58d8', 0.6)],
      ],
    );
    for (let k = 0; k < 7; k++) {
      const x = ((hash2d(k, 2) + 1 - t) % 1) * 52;
      raster.box(x, 6 + hash2d(k, 6) * 14, 2, 2, rgb(k % 2 ? '#ffe9a0' : '#ffffff', x / 60));
    }
    const twinkle = 1 + 0.16 * Math.sin(t * TAU);
    for (const [length, width, turn] of [
      [12 * twinkle, 3, 0],
      [7, 2.4, Math.PI / 4],
    ]) {
      for (let k = 0; k < 4; k++) {
        const angle = turn + (k * Math.PI) / 2;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        raster.polygon(
          [
            60 + cos * length,
            13 + sin * length,
            60 - sin * width,
            13 + cos * width,
            60 + sin * width,
            13 - cos * width,
          ],
          ramp('#ffd860', '#fff4c0', '#ffffff'),
          0.6,
        );
      }
    }
    raster.box(59, 12, 3, 3, WHITE);
  });

const PHOENIX_WING: Ramp = ramp('#c42a4c', '#ff8448', '#ffd488');
const PHOENIX_DOWN: Ramp = ramp('#e8603c', '#ffc05c', '#fff6c8');
const PHOENIX_BODY: Ramp = ramp('#e0483c', '#ffb450', '#fff8d8');
const PLUME_EYE: Ramp = ramp('#4a2cb0', '#8a6cf0', '#d8ccff');
const WING_FEATHERS = 12;

/** Phượng hoàng dang cánh bay lên từ sau lưng, đuôi dài quét xuống đất. Đầu ngoảnh theo hướng mặt. */
export const phoenixEffect = () =>
  createAnimation({ w: 250, h: 210, frameCount: 20, duration: 1, originY: 200 / 210 }, (raster, i) => {
    const t = i / 19;
    const open = 0.25 + 0.75 * smooth(t * 2.4);
    const fade = 1 - smooth((t - 0.7) / 0.3);
    const bodyY = 146 - 42 * smooth(t * 1.2);
    const tint = (colors: Ramp): Ramp => [
      withAlpha(colors[0], fade),
      withAlpha(colors[1], fade),
      withAlpha(colors[2], fade),
    ];
    paintField(
      raster,
      (x, y) => {
        const glow = 0.5 * (1 - Math.hypot((x - 125) / (116 * open), (y - bodyY + 14) / (84 * open)));
        return glow * fade * (0.7 + noise(x * 0.06, y * 0.06 + t * 5) * 0.7);
      },
      [
        [0.3, rgb('#ffe0a0', 0.5)],
        [0.16, rgb('#ff8a6a', 0.36)],
        [0.06, rgb('#e0486c', 0.2)],
      ],
    );
    for (const k of [-2, 2, -1, 1, 0]) {
      drawPlume(raster, k, bodyY + 12, open, t, tint);
    }
    const flap = Math.sin(t * TAU * 1.5) * 9;
    for (const side of [-1, 1]) {
      drawWing(raster, side, bodyY - 4, open, flap, tint);
    }
    raster.beginPart().ellipse(125, bodyY + 3, 8, 14, tint(PHOENIX_BODY));
    raster
      .beginPart()
      .capsule(126, bodyY - 7, 4.6, 131, bodyY - 18, 3.4, tint(PHOENIX_BODY))
      .capsule(131, bodyY - 18, 3.4, 129, bodyY - 27, 3, tint(PHOENIX_BODY));
    // mào ngả về sau, mỏ quặp
    for (const [dx, dy] of [
      [-13, -6],
      [-11, -12],
      [-5, -15],
    ]) {
      raster.beginPart().capsule(129, bodyY - 31, 1.8, 129 + dx, bodyY - 31 + dy, 0.8, tint(PHOENIX_DOWN));
      raster.dot(129 + dx, bodyY - 32 + dy, withAlpha(PLUME_EYE[1], fade));
    }
    raster.beginPart().ellipse(131, bodyY - 30, 5.4, 4.6, tint(PHOENIX_BODY));
    raster
      .beginPart()
      .polygon([135, bodyY - 33, 144, bodyY - 29, 142, bodyY - 26, 135, bodyY - 27], tint(CORE_BLADE), 1);
    raster.box(132, bodyY - 32, 2, 2, rgb('#3a1430', fade));
  });

type TintRamp = (colors: Ramp) => Ramp;

/** Cánh chim: lông dài mọc dọc theo xương cánh, sát thân thì rủ xuống, ra đầu cánh thì xòe ngang. */
function drawWing(raster: Raster, side: number, y: number, open: number, flap: number, tint: TintRamp) {
  const boneAt = (u: number): [number, number] => [
    125 + side * (5 + (84 * u - 14 * u * u) * open),
    y - (104 * u - 58 * u * u) * open + flap * u,
  ];
  for (const [colors, length, width] of [
    [PHOENIX_WING, 34, 4.4],
    [PHOENIX_DOWN, 17, 3.4],
  ] as const) {
    for (let k = 0; k < WING_FEATHERS; k++) {
      const u = k / (WING_FEATHERS - 1);
      const [x0, y0] = boneAt(u);
      const angle = 1.25 - u * 1.35;
      const reach = (length + u * length * 0.36) * open;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      const at = (d: number, n: number): [number, number] => [x0 + side * (cos * d - sin * n), y0 + sin * d + cos * n];
      raster
        .beginPart()
        .polygon(
          [...at(-2, -2), ...at(reach * 0.65, -width), ...at(reach, 0), ...at(reach * 0.65, width), ...at(-2, 2)],
          tint(colors),
          1.8,
        );
    }
  }
  const bone = [0, 0.25, 0.5, 0.75, 1].map(boneAt);
  raster.beginPart();
  bone.slice(1).forEach(([x, boneY], k) => {
    raster.capsule(bone[k][0], bone[k][1], 4 - k * 0.7, x, boneY, 3.3 - k * 0.7, tint(PHOENIX_BODY));
  });
}
/** Một dải lông đuôi uốn sóng, cuối dải có mắt như lông công. */
function drawPlume(raster: Raster, k: number, top: number, open: number, t: number, tint: TintRamp) {
  let [x, y] = [125 + k * 2, top];
  raster.beginPart();
  for (let step = 1; step <= 8; step++) {
    const nextX = 125 + k * (2 + step * step * 0.72) + Math.sin(t * 9 - step * 0.8 + k) * step * 0.7;
    const nextY = top + step * (10.4 - Math.abs(k) * 0.9) * open;
    raster.capsule(x, y, 3.8 - step * 0.3, nextX, nextY, 3.5 - step * 0.3, tint(PHOENIX_WING));
    [x, y] = [nextX, nextY];
  }
  raster.beginPart().ellipse(x, y, 4.6, 6, tint(PHOENIX_DOWN)).ellipse(x, y, 2, 3, tint(PLUME_EYE));
}

/** Một con quỷ vờn quanh Ảnh Tu: đầu tròn hai mắt, đuôi khói. */
export const orbitingGhostEffect = () =>
  createAnimation({ w: 20, h: 27, frameCount: 1, duration: 1, loop: true }, raster => {
    paintField(
      raster,
      (x, y) => {
        const head = 1 - Math.hypot((x - 10) / 7.4, (y - 8) / 7.4);
        const along = (y - 8) / 18;
        const tail =
          along > 0
            ? 1 - Math.abs(x - 10 - Math.sin(y * 0.42) * 2.4 * along) / (7.4 * (1 - along) + 0.4) - along * 0.3
            : 0;
        return Math.max(head > 0 ? 0.5 + head * 0.4 : 0, tail);
      },
      [
        [0.72, rgb('#fbf6ff', 0.95)],
        [0.46, rgb('#d4bcff', 0.9)],
        [0.22, rgb('#8a5ce0', 0.7)],
        [0.05, rgb('#4a2c94', 0.45)],
      ],
    );
    raster.box(6, 6, 3, 4, rgb('#1c0c34')).box(11, 6, 3, 4, rgb('#1c0c34')).box(9, 12, 2, 2, rgb('#3c1c5c'));
  });

/** Ba vệt móng quỷ cào chéo. */
export const ghostClawEffect = () =>
  createAnimation({ w: 64, h: 60, frameCount: 8, duration: 0.28 }, (raster, i) => {
    const t = i / 7;
    paintField(
      raster,
      (x, y) => {
        let heat = 0;
        for (let k = -1; k <= 1; k++) {
          const along = (x + y) / 122;
          const bend = Math.sin(along * Math.PI) * 9;
          const across = Math.abs(x - y - 2 - k * 17 - bend);
          const head = smooth(t * 2.4) * 1.1;
          const tail = smooth((t - 0.35) / 0.65);
          if (along < tail || along > head) continue;
          heat = Math.max(heat, (1 - across / (5.4 * Math.sin(along * Math.PI) + 0.3)) * (1.1 - t * 0.5));
        }
        return heat;
      },
      [
        [0.7, WHITE],
        [0.42, rgb('#e0ccff')],
        [0.2, rgb('#9460ec', 0.95)],
        [0.04, rgb('#3c2080', 0.8)],
      ],
    );
  });
