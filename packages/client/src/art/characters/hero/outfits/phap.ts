/** Pháp Tu: tay áo rộng gần chạm đất, bùa giấy ở đai, sách lơ lửng bên hông. */
import { rgb } from '../../../drawing/colors';
import type { Spot } from '../../../drawing/curves';
import { TAU } from '../../../drawing/math';
import { tones } from '../../../drawing/tones';
import { YOUNG_HEAD } from '../../person/person-style';
import type { PersonScene } from '../../person/person-style';
import { bob, drawBeads, drawCape, drawNearPauldron, drawStreamer, sashPath } from './outfit-kit';
import type { Cut, OutfitMaker } from './outfit-kit';

const TALISMAN = tones('#b88a30', '#f0cc68', '#fff4b8');
const PAGE = tones('#a89878', '#ece0c4', '#fffdf0');
const RUNE_RED = rgb('#c23428');
/** Kim, mộc, thủy, hỏa, thổ. */
const ELEMENTS = [
  tones('#a09468', '#f0e4b0', '#ffffff'),
  tones('#2c7c44', '#64c878', '#d0ffc0'),
  tones('#245cac', '#54a4f0', '#c8f0ff'),
  tones('#b03418', '#f87838', '#ffe08c'),
  tones('#8c5c24', '#d8a048', '#ffe8a8'),
];

/** Bùa giấy vàng vẽ chữ đỏ, buông từ đai. */
function drawTalismans(scene: PersonScene, count: number) {
  const { painter } = scene;
  for (let i = 0; i < count; i++) {
    const path = sashPath(scene, -2.4 - i * 1.5, 0.62 + (i % 2) * 0.16);
    const [root, , , end] = path;
    const length = Math.hypot(end[0] - root[0], end[1] - root[1]) || 1;
    const along: Spot = [(end[0] - root[0]) / length, (end[1] - root[1]) / length];
    const at = (d: number, n: number): Spot => [
      root[0] + along[0] * d - along[1] * n,
      root[1] + along[1] * d + along[0] * n,
    ];
    painter
      .plate([...at(0.6, -1.15), ...at(0.6, 1.15), ...at(length, 1.15), ...at(length, -1.15)], TALISMAN, 0.6, 0.06)
      .endPart(1, 1);
    for (let d = 1.6; d < length - 0.8; d += 0.5) {
      painter.dot(...at(d, Math.sin(d * 4 + i) * 0.55), RUNE_RED);
    }
  }
}
/** Sách bìa da: bậc đầu đeo gập bên hông, về sau lơ lửng mở ra, trang tự lật. */
function drawBook(scene: PersonScene, cut: Cut) {
  const { painter, outfit, joints, onSpine, progress } = scene;
  if (cut === 0) {
    const [x, y] = onSpine(-2.2, -4.6);
    painter
      .plate([x - 2.4, y - 2.8, x + 1.4, y - 3.2, x + 1.8, y + 2.2, x - 2, y + 2.6], outfit.leather, 0.9)
      .endPart();
    painter
      .stroke(
        [
          [x + 1.6, y - 2.6],
          [x + 2, y + 2],
        ],
        0.4,
        0.4,
        PAGE,
        () => 0.7,
      )
      .endPart(0, 0);
    painter.dot(x - 0.4, y - 0.4, rgb('#ffe08c')).dot(x - 0.4, y + 0.1, rgb('#ffe08c'));
    return;
  }
  const x = joints.hip.x - 13;
  const y = joints.hip.y - 5 + bob(scene, 2) * 0.9;
  const open = cut === 1 ? 3.6 : 4.4;
  for (const side of [-1, 1]) {
    painter.plate(
      [x, y - 2.4, x + side * open, y - 3.6, x + side * (open + 0.2), y + 1.8, x, y + 3],
      outfit.leather,
      0.8,
      side * 0.06,
    );
    painter.endPart(1, 1);
    painter
      .plate(
        [x, y - 2.8, x + side * (open - 0.5), y - 4, x + side * (open - 0.4), y + 1, x, y + 2.2],
        PAGE,
        0.7,
        side * 0.05,
      )
      .endPart(1, 0);
    for (let row = 0; row < 3; row++) {
      for (let k = 1; k < 5; k++) {
        painter.dot(x + side * k * 0.65, y - 2.4 + row * 1.3 - k * 0.2, rgb('#8c6c8c'));
      }
    }
  }
  // một trang đang lật
  const turn = Math.cos(((progress * 2) % 1) * Math.PI);
  painter.plate([x, y - 3, x + turn * 3.2, y - 5.2, x + turn * 3.2, y - 0.4, x, y + 2], PAGE, 0.5, 0.1).endPart(1, 1);
  if (cut >= 2) {
    for (let i = 0; i < 5; i++) {
      const rise = (progress * 2 + i * 0.2) % 1;
      const color = rgb('#ffe9a0', 0.77 * (1 - rise));
      painter.mote(x - 2.4 + i * 1.2 + Math.sin(rise * 6 + i) * 0.8, y - 4 - rise * 8, color);
    }
  }
}
/** Ngọn lửa nhỏ nhảy trên lòng bàn tay sau. */
function drawPalmFlame({ painter, joints, progress, pose }: PersonScene) {
  if (pose.flourish < 0.3) return;
  const { x, y } = joints.backHand;
  const beat = progress * TAU * 6;
  const tall = (4.4 + Math.sin(beat) * 1.1) * pose.flourish;
  const sway = Math.sin(beat * 0.7) * 1.1;
  const root: Spot = [x + 0.4, y - 1.2];
  painter
    .stroke(
      [root, [x + 0.4 + sway * 0.4, y - 1.2 - tall * 0.5], [x + 0.4 + sway, y - 1.2 - tall]],
      1.1,
      0.1,
      ELEMENTS[3],
      (t, side) => 0.62 + t * 0.1 - Math.abs(side) * 0.2,
      0.7,
    )
    .endPart(0, 0);
  painter.stroke([root, [x + 0.4 + sway * 0.3, y - 1.4 - tall * 0.5]], 0.6, 0.1, PAGE, () => 0.9).endPart(0, 0);
  for (let i = 0; i < 4; i++) {
    const rise = (progress * 6 + i * 0.27) % 1;
    painter.mote(
      x + Math.sin(i * 2.4 + rise * 5) * 1.8,
      y - 3 - tall * 0.6 - rise * 5,
      rgb('#ffb050', 0.76 * (1 - rise)),
    );
  }
}
/** Khăn choàng học giả thêu chữ, bắt chéo trước ngực. */
function drawShawl(scene: PersonScene) {
  const { painter, outfit, onSpine } = scene;
  for (const [points, light] of [
    [
      [
        [10.4, -2.4],
        [7.6, -4.8],
        [2.4, -3.8],
        [-3.4, -4.6],
      ],
      0.44,
    ],
    [
      [
        [10.6, 1.6],
        [8, 4.6],
        [2.6, 3.4],
        [-3.8, 4.4],
      ],
      0.6,
    ],
  ] as [Spot[], number][]) {
    const path = points.map(([height, forward]) => onSpine(height, forward));
    painter.stroke(path, 1.6, 1.3, outfit.sash, (t, side) => light + side * 0.18 - t * 0.08, 0.3).endPart(2, 1);
    for (const t of [0.3, 0.5, 0.7, 0.9]) {
      const i = Math.min(2, Math.floor(t * 3));
      const q = t * 3 - i;
      const x = path[i][0] + (path[i + 1][0] - path[i][0]) * q;
      const y = path[i][1] + (path[i + 1][1] - path[i][1]) * q;
      painter
        .dot(x, y, rgb('#fff6d0'))
        .dot(x + 0.5, y + 0.5, rgb('#fff6d0'))
        .dot(x - 0.5, y + 0.5, rgb('#fff6d0'));
    }
  }
}
/** Mũ cao của đạo sĩ, hai dải buông sau gáy. */
function drawTallHat(scene: PersonScene, cut: Cut) {
  const { painter, outfit, onHead } = scene;
  const band = cut === 3 ? outfit.gold : outfit.sash;
  for (const phase of [0, 2]) {
    drawStreamer(scene, onHead(-5, -6), outfit.robe, { length: 0.9, width: 0.8, phase, drop: phase * 0.2 });
  }
  painter
    .cloth(
      (u, v) =>
        onHead(
          -5.4 + u * 6.8 - v * 0.8 + (v - 0.5) * (u - 0.5) * 1.6,
          -5.2 - v * 7.4 - Math.sin(u * Math.PI) * 1.4 * v,
        ),
      (u, v) => 0.36 + u * 0.36 + (Math.abs(u - 0.5) < 0.04 ? -0.2 : 0) + v * 0.08,
      (_, v) => (v < 0.2 || v > 0.94 ? band : outfit.robe),
      8,
      8,
    )
    .endPart();
  painter.ellipse(...onHead(-1.4, -6.4), 0.9, 0.9, outfit.jade, 0, 0.1).endPart(1, 0);
}
/** Vành pháp luân sau lưng, năm hạt ngũ hành chạy vòng. */
function drawWheel(scene: PersonScene) {
  const { painter, outfit, onSpine, progress } = scene;
  const [x, y] = onSpine(13, -2.6);
  const ring: Spot[] = Array.from({ length: 25 }, (_, i) => [
    x + Math.cos((i / 24) * TAU) * 12.4,
    y + Math.sin((i / 24) * TAU) * 12.4,
  ]);
  painter
    .stroke(ring, 0.6, 0.6, outfit.gold, (t, side) => 0.5 + side * 0.24 + Math.sin(t * TAU * 6) * 0.14)
    .endPart(1, 1);
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * TAU;
    const inner: Spot = [x + Math.cos(angle) * 12.4, y + Math.sin(angle) * 12.4];
    const outer: Spot = [x + Math.cos(angle) * 14.6, y + Math.sin(angle) * 14.6];
    painter.stroke([inner, outer], 0.6, 0.1, outfit.gold, () => 0.62).endPart(1, 1);
  }
  ELEMENTS.forEach((element, i) => {
    const angle = (i / 5 + progress / 5) * TAU;
    painter.ellipse(x + Math.cos(angle) * 12.4, y + Math.sin(angle) * 12.4, 1.7, 1.7, element, 0, 0.08).endPart(1, 1);
  });
}

/** Vai áo cứng thêu bùa, vểnh lên như mái đền. */
function drawTempleShoulder(scene: PersonScene, cut: Cut) {
  const { painter, outfit, onSpine } = scene;
  const eaves: Spot[] = [
    [-4.6, -3.4],
    [-0.6, -3],
    [2.8, -2.2],
    [3, 0.8],
    [0.4, 2.6],
    [-2.8, 1],
  ];
  drawNearPauldron(scene, eaves, cut === 3 ? outfit.gold : outfit.sash, { rim: outfit.trim, bevel: 1.2 });
  painter.ellipse(...onSpine(8.4, 0.6), 0.9, 0.9, outfit.jade, 0, 0.1).endPart(1, 0);
}

export const phapOutfit: OutfitMaker = cut => ({
  head: {
    ...YOUNG_HEAD,
    topknot: cut >= 2 ? 'none' : 'pin',
    hasRibbons: cut < 2,
    sideLock: 12,
    iris: ['#3a1c4c', '#7a44a8', '#d0a0f4'],
  },
  arms: { kind: 'sleeve', droop: cut >= 2 ? 2.7 : 2.2 },
  skirt: { reach: 1, flare: 1.25 },
  behind(scene) {
    if (cut === 3) {
      drawWheel(scene);
    }
    if (cut >= 2) {
      const { robeBack, gold, trim } = scene.outfit;
      const cloth = robeBack;
      drawCape(scene, {
        length: 21,
        height: 9.4,
        from: -3.6,
        to: 1,
        spread: 9,
        shift: -2.4,
        cloth,
        trim: cut === 3 ? gold : trim,
      });
    }
    if (cut >= 1) {
      drawBook(scene, cut);
    }
  },
  onBody(scene) {
    if (cut >= 1) {
      drawShawl(scene);
    }
    if (cut === 0) {
      drawBook(scene, cut);
    }
    drawTalismans(scene, 2 + Math.min(2, cut));
    if (cut >= 2) {
      const { onSpine, outfit } = scene;
      const beads = [onSpine(10.4, -1.6), onSpine(5.4, 0.2), onSpine(4.4, 2), onSpine(6, 3.4), onSpine(10.2, 3)];
      drawBeads(scene, beads, 11, 0.75, outfit.gold);
      drawBeads(scene, [onSpine(4, 1.8), onSpine(3.4, 1.9)], 1, 1.1, outfit.jade, 0.1);
    }
  },
  overHead: cut >= 2 ? scene => drawTallHat(scene, cut) : undefined,
  front(scene) {
    drawPalmFlame(scene);
    if (cut < 2) return;
    drawTempleShoulder(scene, cut);
  },
});
