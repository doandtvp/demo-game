/** Ảnh Tu: khăn che mặt, áo bó, vạt xé, xích quấn cẳng tay; càng lên cao càng giống một mảnh bóng tối. */
import { rgb } from '../../../drawing/colors';
import type { Spot } from '../../../drawing/curves';
import { TAU } from '../../../drawing/math';
import { tones } from '../../../drawing/tones';
import { YOUNG_HEAD } from '../../person/person-style';
import type { HeadStyle, PersonScene } from '../../person/person-style';
import { drawCape, drawNearPauldron, drawPauldron, drawStreamer } from './outfit-kit';
import type { Cut, OutfitMaker } from './outfit-kit';

const MOON = tones('#7c84b8', '#d4dcff', '#ffffff');
/** Răng cưa so le của vạt rách, giống nhau ở mọi khung hình. */
const TORN = [0.02, 0.3, 0.08, 0.38, 0.12, 0.26, 0, 0.34, 0.1];
const tornAt = (u: number) => {
  const along = u * (TORN.length - 1);
  const i = Math.min(TORN.length - 2, Math.floor(along));
  return TORN[i] + (TORN[i + 1] - TORN[i]) * (along - i);
};

/** Khăn che từ sống mũi xuống cằm; kiểu cuối là nửa mặt nạ bạc. */
function drawMask({ painter, outfit, onHead }: PersonScene, cut: Cut) {
  const cloth = outfit.sash;
  painter
    .stroke(
      [onHead(-4, 5.8), onHead(-0.6, 6.8), onHead(3.4, 6.2)],
      1.7,
      1.4,
      cloth,
      (t, side) => 0.4 + side * 0.2 + t * 0.14,
    )
    .endPart(1, 1);
  const veil = [onHead(-2.6, 2.4), onHead(5.9, 1.7), onHead(5.7, 4), onHead(3.6, 6.2), onHead(-1.6, 6.2)];
  painter.plate(veil.flat(), cut === 3 ? outfit.metal : cloth, 1, 0.06).endPart(1, 1);
  if (cut === 3) {
    painter.stroke([onHead(-2, 3.4), onHead(2, 4), onHead(5.6, 2.8)], 0.3, 0.3, outfit.robe, () => 0.1).endPart(0, 0);
    for (const x of [0.6, 2, 3.4]) {
      painter.dot(...onHead(x, 5), rgb('#241c3c')).dot(...onHead(x, 5.5), rgb('#241c3c'));
    }
  }
}
/** Hai đuôi khăn dài tung sau gáy. */
function drawScarf(scene: PersonScene, cut: Cut) {
  const { outfit, onSpine } = scene;
  const root = onSpine(10.6, -2.6);
  const length = [1.15, 1.45, 1.6, 1.8][cut];
  drawStreamer(scene, root, outfit.sash, { length, width: 1.5, phase: 1.4, light: 0.36, drop: 0.9 });
  drawStreamer(scene, root, outfit.sash, { length: length * 0.86, width: 1.7, phase: 0, light: 0.5, drop: -0.3 });
}
/** Mũ trùm nhọn, mặt chìm trong bóng, mắt phát sáng. */
function drawHood({ painter, outfit, onHead, soft }: PersonScene) {
  const pull = Math.max(-2, Math.min(1, (soft.ribbon[2].x - soft.ribbon[0].x) * 0.12));
  const outer: Spot[] = [
    onHead(6.4, -2.4),
    onHead(4.4, -6.6),
    onHead(-0.6, -9.4),
    onHead(-7 + pull, -10.6),
    onHead(-7.6, -5),
    onHead(-7.2, 1.4),
    onHead(-5.4, 6.8),
    onHead(-2.2, 7.4),
    onHead(-2.8, 3),
    onHead(-2.4, -1.6),
    onHead(1.4, -3.6),
  ];
  painter.plate(outer.flat(), outfit.robe, 2.4, 0).endPart(3, 1);
  painter
    .stroke(
      [onHead(6.4, -2.4), onHead(1.4, -3.5), onHead(-2.3, -1.6), onHead(-2.8, 3), onHead(-2.2, 7.2)],
      0.5,
      0.4,
      outfit.trim,
      (_, side) => 0.5 + side * 0.2,
    )
    .endPart(1, 0);
  for (const [from, to] of [
    [
      [-6, -8.6],
      [-2.4, -2.4],
    ],
    [
      [-7, -4],
      [-3.4, 2],
    ],
  ] as [Spot, Spot][]) {
    painter.stroke([onHead(...from), onHead(...to)], 0.3, 0.2, outfit.robeBack, () => 0.2).endPart(0, 0);
  }
}
/** Khói mực bốc từ gấu áo choàng. */
function drawInkWisps({ painter, soft, progress }: PersonScene) {
  const end = soft.robeTail[3];
  for (let i = 0; i < 9; i++) {
    const rise = (progress * 2 + i * 0.37) % 1;
    const x = end.x - 6 + ((i * 5) % 9) * 1.4 - rise * 3;
    const y = end.y + 1.6 - rise * 9 + Math.sin(rise * TAU + i) * 0.8;
    const color = rgb('#2c1c54', 0.76 * (1 - rise));
    painter.mote(x, y, color).mote(x + 0.5, y, color);
    if (rise < 0.5) {
      painter.mote(x, y + 0.5, color).mote(x + 0.5, y + 0.5, color);
    }
  }
}
/** Lùi vào bóng: mực cuộn từ đất lên quấn quanh chân. */
function drawShadowPool({ painter, joints, progress, pose }: PersonScene) {
  if (pose.flourish < 0.1) return;
  const { x, y } = joints.at(pose.x, -0.4);
  for (let i = 0; i < 26; i++) {
    const rise = (progress * 3 + i * 0.381) % 1;
    const swirl = i * 2.1 + progress * TAU * 2;
    const px = x + Math.cos(swirl) * (9 - rise * 4);
    const py = y - rise * 12 * pose.flourish;
    const color = rgb(i % 3 ? '#2a1a52' : '#5c3ca8', 0.77 * (1 - rise) * pose.flourish);
    painter
      .mote(px, py, color)
      .mote(px + 0.5, py, color)
      .mote(px, py + 0.5, color)
      .mote(px + 0.5, py + 0.5, color);
  }
}
/** Khóa trăng khuyết cài áo choàng. */
function drawMoonClasp({ painter, onSpine }: PersonScene) {
  const [x, y] = onSpine(8.6, 2);
  painter.shape(x - 2.4, y - 2.4, x + 2.4, y + 2.4, MOON, (px, py) => {
    const isMoon = Math.hypot(px - x, py - y) < 2 && Math.hypot(px - x - 0.9, py - y + 0.7) > 1.6;
    return isMoon ? 0.66 + (y - py) * 0.12 : NaN;
  });
  painter.endPart(1, 0);
}

const HEAD: HeadStyle = {
  ...YOUNG_HEAD,
  backLocks: [
    { offset: -1.6, reach: 0.6, light: 0.18 },
    { offset: 1.4, reach: 0.66, light: 0.3 },
    { offset: 0, reach: 0.74, light: 0.4 },
  ],
  tailLift: 6.4,
  sideLock: 7,
  topknot: 'none',
  hasRibbons: false,
  // mắt hẹp, sắc
  eyes: [
    { x: 0, y: -1, rows: ['KKKKK.', '.KWDIK', '..wDI.'] },
    { x: 8, y: -1, rows: ['.KK', 'KWI', '.DB'] },
  ],
  brows: [
    { x: 0, y: -4, rows: ['KK...', '..KKK'] },
    { x: 8, y: -4, rows: ['..K', 'KK.'] },
  ],
  marks: [],
  iris: ['#3c1c74', '#7c4cd8', '#d4b4ff'],
};

/** Lá giáp mỏng ôm vai, gai chĩa ngược ra sau. */
function drawSpikedShoulder(scene: PersonScene, cut: Cut) {
  const { outfit } = scene;
  const spike = cut >= 2 ? 3 : 0.4;
  const leaf: Spot[] = [
    [-2.8 - spike, -1.6 - spike * 0.6],
    [-0.6, -2.4],
    [1.8, -1.4],
    [2, 1],
    [0, 2.4],
    [-2.2, 1],
  ];
  drawNearPauldron(scene, leaf, cut >= 2 ? outfit.metal : outfit.leather, { rim: outfit.sash });
}

export const anhOutfit: OutfitMaker = cut => ({
  head: cut >= 2 ? { ...HEAD, backLocks: [], fringe: HEAD.fringe.slice(1), sideLock: 0 } : HEAD,
  isPlain: true,
  arms: { kind: 'fitted', wrap: 'chain' },
  skirt: { reach: 0.3, flare: 0.95, isPlain: true, notch: u => tornAt(u) * 0.9 },
  behind(scene) {
    const { outfit } = scene;
    if (cut === 3) {
      drawCape(scene, {
        length: 23,
        height: 9.8,
        from: -4.4,
        to: 1,
        spread: 14,
        shift: -3.6,
        cloth: outfit.robeBack,
        hem: u => -tornAt(u) * 0.7,
        folds: 4,
        light: 0.4,
      });
      drawInkWisps(scene);
    } else {
      // hai vạt đuôi én rách
      for (const [shift, light] of [
        [-4, 0.36],
        [-0.6, 0.46],
      ]) {
        drawCape(scene, {
          length: 15 + cut * 2,
          height: 3,
          from: -3.4,
          to: -0.6,
          spread: 4,
          shift,
          cloth: outfit.robe,
          hem: u => -tornAt((u + shift) % 1 < 0 ? u : (u + 0.4) % 1) * 0.8,
          folds: 1,
          light,
        });
      }
    }
    drawScarf(scene, cut);
  },
  onBody(scene) {
    const { painter, outfit, onSpine } = scene;
    for (const [from, to] of [
      [
        [9.6, -2.4],
        [2.6, 3.4],
      ],
      [
        [9.6, 3.6],
        [2.6, -2.8],
      ],
    ] as [Spot, Spot][]) {
      painter
        .stroke([onSpine(...from), onSpine(...to)], 0.55, 0.55, outfit.leather, (_, side) => 0.4 + side * 0.24)
        .endPart(1, 1);
    }
    if (cut >= 1) {
      for (const side of [-1, 1] as const) {
        const spike = cut >= 2 ? 3.4 : 0.8;
        drawPauldron(
          scene,
          side,
          [
            [-1.6, -1.2],
            [1.4, -1.8],
            [3.2 + spike, -1.8 - spike * 0.7],
            [3, 1.4],
            [-0.4, 1.8],
          ],
          cut >= 2 ? outfit.metal : outfit.leather,
          { rim: outfit.sash },
        );
      }
    }
    if (cut === 3) {
      drawMoonClasp(scene);
    }
  },
  front(scene) {
    if (cut >= 1) {
      drawSpikedShoulder(scene, cut);
    }
    drawShadowPool(scene);
  },
  overHead(scene) {
    drawMask(scene, cut);
    if (cut >= 2) {
      drawHood(scene);
    }
  },
});
