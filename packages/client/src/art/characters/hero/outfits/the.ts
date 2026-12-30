/** Thể Tu: vai trần, da thú, dây thừng quấn tay, người to; tóc bờm dựng ngược. */
import type { Spot } from '../../../drawing/curves';
import { tones } from '../../../drawing/tones';
import type { Tones } from '../../../drawing/tones';
import { YOUNG_HEAD } from '../../person/person-style';
import type { HeadStyle, PersonScene } from '../../person/person-style';
import { capePlace, drawNearPauldron, drawPauldron } from './outfit-kit';
import type { Cape, Cut, OutfitMaker } from './outfit-kit';

const BONE = tones('#a8906c', '#ecdcb8', '#fffaea');
const TIGER = tones('#a4581c', '#e89838', '#ffd890');
const TIGER_STRIPE = tones('#241410', '#4a2c1c', '#74482c');

/** Mép lông xù: những túm nhọn so le chạy dọc một đường. */
function drawFurEdge({ painter }: PersonScene, path: Spot[], reach: number, fur: Tones, outward: Spot) {
  const count = path.length - 1;
  for (let i = 0; i <= count; i++) {
    const [x, y] = path[i];
    const long = reach * (i % 2 ? 1 : 0.72);
    const tip: Spot = [x + outward[0] * long + (i / count - 0.5) * 0.8, y + outward[1] * long];
    painter
      .stroke([[x - outward[0], y - outward[1]], tip], 1.15, 0.15, fur, (t, side) => 0.46 + side * 0.22 - t * 0.1, 0.2)
      .endPart(1, 1);
  }
}
/** Áo cộc xẻ ngực: hai vạt vải ôm hai bên sườn, để lộ ngực và bụng. */
function drawVest({ painter, outfit, onSpine }: PersonScene) {
  for (const [points, tilt] of [
    [
      [
        [10.4, -1.4],
        [9, -5.2],
        [3, -4.8],
        [-0.4, -5],
        [0.4, -0.6],
        [5.6, 0],
      ],
      -0.08,
    ],
    [
      [
        [10.2, 3],
        [8.6, 5.6],
        [3, 5],
        [-0.4, 5.1],
        [0.6, 3.4],
        [6, 3.5],
      ],
      0.08,
    ],
  ] as [Spot[], number][]) {
    const spots = points.map(([height, forward]) => onSpine(height, forward));
    painter.plate(spots.flat(), outfit.robe, 1.2, tilt).endPart(2, 1);
    painter.stroke([spots[0], spots[5], spots[4]], 0.45, 0.45, outfit.trim, () => 0.56).endPart(0, 0);
  }
}
/** Khố da thú quanh hông, mép lông so le, thắt bằng thừng to. */
function drawPelt(scene: PersonScene, cut: Cut) {
  const { painter, outfit, onSpine, soft, joints } = scene;
  const fur = cut === 3 ? TIGER : outfit.fur;
  const swing = (soft.sash[3].x - soft.sash[0].x) * 0.35;
  const [kneeX] = [(joints.frontKnee.x + joints.backKnee.x) / 2 - joints.hip.x];
  const low = (u: number): Spot => {
    const [x, y] = onSpine(-1.4 - Math.sin(u * Math.PI) * 1.4, (u * 2 - 1) * 5.8);
    return [x + swing + kneeX * 0.3, y];
  };
  const top = (u: number) => onSpine(0.6, (u * 2 - 1) * 4.9);
  const isStripe = (u: number, v: number) => Math.abs(((u * 5 + v * 0.6) % 1) - 0.5) > 0.36;
  painter
    .cloth(
      (u, v) => {
        const [from, to] = [top(u), low(u)];
        return [from[0] + (to[0] - from[0]) * v, from[1] + (to[1] - from[1]) * v];
      },
      (u, v) => 0.4 + u * 0.26 + Math.sin(u * 26 + v * 4) * 0.1,
      cut === 3 ? (u, v) => (isStripe(u, v) ? TIGER_STRIPE : TIGER) : fur,
      13,
      5,
    )
    .endPart();
  const edge = Array.from({ length: 9 }, (_, i) => low(i / 8));
  drawFurEdge(scene, edge, 1.9, fur, [swing * 0.1, 1]);
  // thừng bện
  const rope = [onSpine(1.4, -4.9), onSpine(0.6, 0), onSpine(1.2, 5)];
  painter.stroke(
    rope,
    1.15,
    1.15,
    outfit.rope,
    (t, side) => 0.5 + side * 0.2 + (Math.sin(t * 40 + side * 2) > 0 ? 0.16 : -0.14),
  );
  painter.endPart();
  if (cut >= 1) {
    painter.ellipse(...onSpine(0.8, 1.2), 2.1, 2, outfit.metal).endPart(2, 1);
    painter.ellipse(...onSpine(0.8, 1.2), 1.1, 1, cut >= 2 ? outfit.gold : outfit.leather).endPart(1, 0);
  }
}
/** Tấm lông thú vắt một bên vai; kiểu cuối là da hổ phủ cả lưng. */
function drawShoulderFur(scene: PersonScene, cut: Cut) {
  const { outfit, onSpine } = scene;
  const fur = cut === 3 ? TIGER : outfit.fur;
  const { painter } = scene;
  const collar = [onSpine(10.6, -4.6), onSpine(11.6, -2), onSpine(10.8, 0.6), onSpine(9.4, 2.8)];
  painter.stroke(collar, 2.1, 1.5, fur, (t, side) => 0.44 + side * 0.22 + Math.sin(t * 24) * 0.1, 0.5).endPart();
  const edge = [
    onSpine(9.6, -6),
    onSpine(8.6, -4.6),
    onSpine(8.4, -3.2),
    onSpine(8.6, -1.6),
    onSpine(8.6, -0.2),
    onSpine(8, 1.4),
    onSpine(7.6, 2.8),
  ];
  drawFurEdge(scene, edge, 2, fur, [-0.2, 1]);
}
function drawTigerCape(scene: PersonScene) {
  const cape: Omit<Cape, 'cloth'> = {
    length: 18,
    height: 10,
    from: -4.6,
    to: 0.4,
    spread: 9,
    shift: -2.6,
    hem: u => (Math.floor(u * 9) % 2 ? 0.05 : -0.05),
  };
  const place = capePlace(scene, cape);
  const isStripe = (u: number, v: number) => {
    const wave = v * 7 + Math.sin(u * 9) * 0.35;
    return Math.abs((wave % 1) - 0.5) < 0.17 && Math.abs(u - 0.5) > 0.1;
  };
  scene.painter
    .cloth(
      place,
      (u, v) => 0.4 + u * 0.2 + Math.cos(u * 14 + v * 2) * 0.1 - v * 0.06,
      (u, v) => (v > 0.93 ? BONE : isStripe(u, v) ? TIGER_STRIPE : TIGER),
      14,
      20,
    )
    .endPart();
}
/** Vai bên gần: túm lông thú, rồi giáp sắt đinh tán, rồi giáp vàng mọc sừng. */
function drawNearShoulder(scene: PersonScene, cut: Cut) {
  const { painter, outfit, onSpine } = scene;
  const fur = cut === 3 ? TIGER : outfit.fur;
  painter.ellipse(...onSpine(8.6, 0.2), 3.9, 3, fur).endPart(2, 1);
  const edge = [-3.4, -2.2, -1, 0.2, 1.4, 2.6, 3.6].map(x => onSpine(7.4 - (1 - Math.abs(x) / 4) * 0.8, 0.2 + x));
  drawFurEdge(scene, edge, 2.2, fur, [-0.12, 1]);
  if (cut < 2) return;
  const horn = [onSpine(10.6, -0.6), onSpine(13.4, -3.4), onSpine(17, -3)];
  painter.stroke(horn, 1.6, 0.2, BONE, (t, across) => 0.5 + across * 0.22 + t * 0.12).endPart(2, 1);
  drawNearPauldron(
    scene,
    [
      [-4.6, -0.4],
      [-3, -3.8],
      [0.4, -5],
      [3.6, -3],
      [4.2, 0.8],
      [0.2, 2],
    ],
    cut === 3 ? outfit.gold : outfit.metal,
    { rim: outfit.gold, bevel: 2 },
  );
}
/** Giáp vai xa có sừng; kiểu cuối dát vàng. */
function drawHorns(scene: PersonScene, cut: Cut) {
  const { painter, outfit, onSpine } = scene;
  for (const side of [-1] as const) {
    const root = onSpine(10.4, side * 5.4);
    const middle = onSpine(12.4, side * 8);
    const tip = onSpine(16.4, side * 8.4);
    painter.stroke([root, middle, tip], 1.5, 0.2, BONE, (t, across) => 0.5 + across * 0.22 + t * 0.12).endPart(2, 1);
    drawPauldron(
      scene,
      side,
      [
        [-1.8, -1.6],
        [1.4, -2.6],
        [4.4, -0.8],
        [4.2, 2.2],
        [0.6, 2.8],
        [-1.6, 1],
      ],
      cut === 3 ? outfit.gold : outfit.metal,
      { rim: outfit.gold, bevel: 1.7 },
    );
  }
}
function drawFangs(scene: PersonScene) {
  const { painter, outfit, onSpine } = scene;
  const path = [onSpine(10, -1.8), onSpine(7.4, 0.2), onSpine(7, 2.2), onSpine(9.6, 4)];
  painter.stroke(path, 0.3, 0.3, outfit.leather, () => 0.3).endPart(1, 0);
  for (const [height, forward] of [
    [8, -0.6],
    [7, 0.8],
    [6.8, 2.2],
    [7.6, 3.4],
  ]) {
    const [x, y] = onSpine(height, forward);
    painter.plate([x - 0.6, y, x + 0.6, y, x, y + 2.2], BONE, 0.4, 0.1).endPart(1, 0);
  }
}
/** Khăn buộc trán, đuôi khăn bay. */
function drawHeadband(scene: PersonScene, cut: Cut) {
  const { painter, outfit, onHead, soft } = scene;
  const knot = onHead(-6, -2.2);
  const [anchor] = soft.ribbon;
  for (const drop of [0.6, 2]) {
    const tail = soft.ribbon
      .slice(0, 4)
      .map(({ x, y }, i): Spot => [knot[0] + x - anchor.x, knot[1] + y - anchor.y + drop * i * 0.4]);
    painter.stroke(tail, 0.6, 0.9, outfit.sash, (t, side) => 0.46 + side * 0.2 - t * 0.1).endPart(1, 0);
  }
  const band = [knot, onHead(-1.4, -4.4), onHead(5.7, -3)];
  painter.stroke(band, 1, 0.9, outfit.sash, (t, side) => 0.48 + side * 0.24 + t * 0.12).endPart(2, 0);
  if (cut >= 2) {
    painter.ellipse(...onHead(2.4, -4), 1.2, 1, outfit.gold).endPart(1, 1);
  }
}

/** Bờm dựng ngược sau gáy, vài lọn ngắn xòe trước trán. */
const HEAD: HeadStyle = {
  ...YOUNG_HEAD,
  backLocks: [
    { offset: -3.4, reach: 0.6, light: 0.16 },
    { offset: 2.6, reach: 0.44, light: 0.24 },
    { offset: -1.2, reach: 0.72, light: 0.34 },
    { offset: 1, reach: 0.52, light: 0.42 },
  ],
  tailLift: 3.6,
  fringe: [
    {
      path: [
        [-3, -4.6],
        [-5.6, -7],
        [-8.4, -7.6],
      ],
      width: 1.5,
      light: 0.34,
    },
    {
      path: [
        [-2.4, -5.6],
        [-4.4, -9],
        [-6.8, -11],
      ],
      width: 1.5,
      light: 0.4,
    },
    {
      path: [
        [-1, -6],
        [-1.4, -9.4],
        [-2.6, -12],
      ],
      width: 1.4,
      light: 0.44,
    },
    {
      path: [
        [0.6, -6],
        [1.8, -8.8],
        [2, -11.2],
      ],
      width: 1.3,
      light: 0.5,
    },
    {
      path: [
        [1.4, -6],
        [4, -7.6],
        [5.6, -9],
      ],
      width: 1.1,
      light: 0.54,
    },
    {
      path: [
        [1, -5.8],
        [3.4, -4.8],
        [5, -2.8],
        [5.4, -1],
      ],
      width: 0.8,
      light: 0.5,
    },
  ],
  sideLock: 5,
  hairline: -3.2,
  topknot: 'none',
  hasRibbons: false,
  eyes: [
    { x: 1, y: -1, rows: ['KKKKK', 'KWDIK', '.wDI.', '..kk.'] },
    { x: 8, y: -1, rows: ['KKK', 'WDI', 'wDI', '.k.'] },
  ],
  brows: [
    { x: 0, y: -4, rows: ['.KKKK.', 'KKKKKK'] },
    { x: 8, y: -4, rows: ['KKKK', 'KKK.'] },
  ],
  tenseBrows: [
    { x: 0, y: -4, rows: ['KKKK..', '.KKKKK'] },
    { x: 8, y: -4, rows: ['.KKK', 'KKK.'] },
  ],
  mouth: { x: 4, y: 8, rows: ['mmmmm', '...s.'] },
  tenseMouth: { x: 4, y: 7, rows: ['KKKKK', 'WWWWW', 'KKKKK'] },
  marks: [{ x: 0, y: 3, rows: ['s..', '.s.', '..s'] }],
  iris: ['#3c1c0c', '#8c4c1c', '#f0a850'],
};

export const theOutfit: OutfitMaker = cut => ({
  head: HEAD,
  hasBareChest: true,
  isPlain: true,
  arms: { kind: 'bare', wrap: cut >= 3 ? 'gold' : 'rope' },
  skirt: { reach: 0.42, flare: 1.05, isPlain: true, notch: u => Math.abs(Math.sin(u * 9)) * 0.12 },
  behind: cut === 3 ? drawTigerCape : undefined,
  onBody(scene) {
    drawVest(scene);
    drawPelt(scene, cut);
    if (cut >= 2) {
      drawFangs(scene);
    }
    if (cut >= 1) {
      drawShoulderFur(scene, cut);
    }
    if (cut >= 2) {
      drawHorns(scene, cut);
    }
  },
  overHead: scene => drawHeadband(scene, cut),
  front: cut >= 1 ? scene => drawNearShoulder(scene, cut) : undefined,
});
