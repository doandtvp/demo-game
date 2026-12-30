/** Cầm Tu: áo nhiều lớp voan, dải lụa dài quấn quanh tay, trâm hoa. */
import { rgb } from '../../../drawing/colors';
import type { Spot } from '../../../drawing/curves';
import { TAU } from '../../../drawing/math';
import { tones } from '../../../drawing/tones';
import type { Tones } from '../../../drawing/tones';
import { YOUNG_HEAD } from '../../person/person-style';
import type { HeadStyle, PersonScene } from '../../person/person-style';
import { aboveGround, capePlace, drawBeads, drawStreamer, sashPath } from './outfit-kit';
import type { Cut, OutfitMaker } from './outfit-kit';

const PETAL = tones('#c04c74', '#f89cb8', '#fff0f4');
const PETAL_WHITE = tones('#c89cb4', '#fae4ec', '#ffffff');
const STAMEN = tones('#b8842c', '#f8d060', '#fffbd0');

function drawFlower({ painter }: PersonScene, [x, y]: Spot, size: number, petal: Tones, turn = 0) {
  for (let i = 0; i < 5; i++) {
    const angle = turn + (i / 5) * TAU;
    painter
      .ellipse(x + Math.cos(angle) * size, y + Math.sin(angle) * size, size * 0.95, size * 0.72, petal, angle, 0.04)
      .endPart(1, 0);
  }
  painter.ellipse(x, y, size * 0.6, size * 0.6, STAMEN, 0, 0.1).endPart(1, 0);
}
/** Lớp voan ngoài ngắn hơn tà áo, gấu cong như cánh hoa. */
function drawPetalSkirt(scene: PersonScene, cut: Cut) {
  const { painter, outfit, soft, joints, onSpine } = scene;
  const swing = (soft.sash[3].x - soft.sash[0].x) * 0.5;
  const knee = (joints.frontKnee.x + joints.backKnee.x) / 2 - joints.hip.x;
  const petals = cut >= 2 ? 5 : 4;
  for (let i = 0; i < petals; i++) {
    const u = i / (petals - 1);
    const forward = (u * 2 - 1) * 3.6;
    const root = onSpine(0.4, forward);
    const [tipX, tipY] = onSpine(-5.6 - Math.sin(u * Math.PI) * 1.6, forward * 1.5);
    const tip: Spot = [tipX + swing + knee * 0.5, tipY];
    const middle: Spot = [(root[0] + tip[0]) / 2 + (u - 0.5) * 2, (root[1] + tip[1]) / 2];
    const petal = i % 2 ? outfit.trimBack : outfit.robe;
    painter
      .stroke([root, middle, tip], 1.4, 0.5, petal, (t, side) => 0.44 + side * 0.2 + u * 0.12 - t * 0.14, 0.7)
      .endPart(1, 1);
  }
}
/** Nơ to sau eo, hai đuôi dài. */
function drawBow(scene: PersonScene, cut: Cut) {
  const { painter, outfit, onSpine } = scene;
  const knot = onSpine(1.6, -3.8);
  for (const [phase, drop] of [
    [0, 0.4],
    [2, 1.3],
  ]) {
    drawStreamer(scene, knot, outfit.sash, {
      from: scene.soft.robeTail,
      length: 0.98 + cut * 0.05,
      width: 1.5,
      phase,
      drop,
    });
  }
  for (const lift of [-3, 1.4]) {
    const loop: Spot[] = [
      knot,
      [knot[0] - 3.4, knot[1] + lift - 1.2],
      [knot[0] - 5.4, knot[1] + lift],
      [knot[0] - 3, knot[1] + lift + 1.2],
      knot,
    ];
    painter
      .stroke(loop, 0.9, 0.9, outfit.sash, (t, side) => 0.5 + side * 0.22 - Math.abs(t - 0.5) * 0.3, 0.4)
      .endPart(1, 1);
  }
  painter.ellipse(...knot, 1.3, 1.5, outfit.sash).endPart(1, 1);
}
/** Khăn choàng lụa: vòng sau lưng qua hai khuỷu tay rồi bay dài. */
function drawPibo(scene: PersonScene, layer: 'back' | 'front') {
  const { painter, outfit, joints, onSpine, soft, progress } = scene;
  const silk = outfit.trim;
  const shade = (t: number, side: number) => 0.56 + side * 0.2 + Math.sin(t * 13 + progress * TAU) * 0.14;
  const [anchor] = soft.ribbon;
  const fly = (elbow: { x: number; y: number }, lag: number): Spot[] =>
    soft.ribbon.map(({ x, y }, i) => {
      const wave = Math.sin(i * 1.5 + lag + progress * TAU * 2) * 1.1;
      const across = elbow.x + (x - anchor.x) * 1.5 - i * 0.4;
      return aboveGround(scene, [across, elbow.y + 1.4 + (y - anchor.y) * 1.25 + wave], 1.4);
    });
  if (layer === 'back') {
    const arch = [onSpine(6, 1), onSpine(10.6, -7), onSpine(15, -9.4), onSpine(13.6, -4)];
    painter.stroke([[joints.backElbow.x, joints.backElbow.y], ...arch], 0.9, 1.1, silk, shade, 0.5).endPart(1, 1);
    painter.stroke(fly(joints.backElbow, 2), 0.9, 1.4, silk, (t, side) => shade(t, side) - 0.12, 0.3).endPart(1, 1);
    return;
  }
  painter.stroke(fly(joints.elbow, 0), 0.9, 1.5, silk, shade, 0.3).endPart(1, 1);
}
/** Vai áo xếp cánh sen, cổ đeo vòng ngọc. */
function drawLotusCollar(scene: PersonScene) {
  const { painter, outfit, onSpine } = scene;
  for (const [height, forward, tipHeight, tipForward] of [
    [9.8, -2.6, 8.4, -6.8],
    [9.6, -1.6, 5.6, -4.8],
    [9.6, 3, 8.6, 7],
    [9.4, 2.4, 5.4, 5.4],
    [9.6, 0.6, 4.8, 0.6],
  ]) {
    painter
      .stroke(
        [onSpine(height, forward), onSpine(tipHeight, tipForward)],
        1.3,
        0.2,
        PETAL_WHITE,
        (t, side) => 0.62 + side * 0.18 - t * 0.2,
        0.9,
      )
      .endPart(2, 1);
  }
  drawBeads(scene, [onSpine(10.6, -1.8), onSpine(8.2, 0.8), onSpine(10.4, 3)], 7, 0.65, outfit.jade, 0.06);
}
/** Vòng lụa lớn sau lưng như quầng trăng, treo chuông nhỏ. */
function drawSilkHalo(scene: PersonScene) {
  const { painter, outfit, onSpine, progress } = scene;
  const [x, y] = onSpine(12.6, -3);
  const at = (t: number, radius: number): Spot => {
    const angle = Math.PI * (0.62 + t * 1.5);
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius * 1.04];
  };
  const wave = (t: number) => 13.4 + Math.sin(t * 22 + progress * TAU) * 0.7;
  const ring = Array.from({ length: 19 }, (_, i) => at(i / 18, wave(i / 18)));
  painter
    .stroke(ring, 0.5, 0.5, outfit.sash, (t, side) => 0.58 + side * 0.22 + Math.sin(t * 30) * 0.12, 0.9)
    .endPart(1, 1);
  for (const t of [0.12, 0.34, 0.56, 0.78]) {
    const [bellX, bellY] = at(t, 15.6);
    painter.ellipse(bellX, bellY, 1.1, 1.2, outfit.gold).endPart(1, 1);
    painter.dot(bellX, bellY + 1.4, 0xff2c4c8c);
  }
}
/** Trâm hoa: một bông, rồi thêm tua, cuối cùng là phượng vàng. */
function drawHairpins(scene: PersonScene, cut: Cut) {
  const { painter, outfit, onHead } = scene;
  if (cut >= 2) {
    // hai vòng tóc cuộn trên đỉnh
    for (const [cx, cy] of [
      [-5.2, -8.6],
      [0.8, -9.4],
    ]) {
      const loop = Array.from({ length: 9 }, (_, i): Spot =>
        onHead(cx + Math.cos((i / 8) * TAU) * 2.3, cy + Math.sin((i / 8) * TAU) * 2.7),
      );
      painter.stroke(loop, 1, 1, outfit.hair, (t, side) => 0.38 + side * 0.2 + Math.sin(t * 16) * 0.08).endPart(1, 1);
    }
  }
  if (cut === 3) {
    const wing: Spot[] = [onHead(-1.6, -8.4), onHead(-4.4, -12), onHead(-8.6, -13.4)];
    painter.stroke(wing, 1.2, 0.2, outfit.gold, (t, side) => 0.6 + side * 0.24 - t * 0.1, 0.5).endPart(1, 1);
    painter
      .stroke(
        [onHead(-1.4, -8.6), onHead(0.4, -12), onHead(3.4, -12.8)],
        0.9,
        0.3,
        outfit.gold,
        (_, side) => 0.62 + side * 0.24,
      )
      .endPart(1, 1);
    painter.ellipse(...onHead(3.6, -12.8), 0.8, 0.8, outfit.gold).endPart(1, 1);
    painter.dot(...onHead(4, -13), 0xff2c30c8);
  }
  drawFlower(scene, onHead(-3.6, -5.4), cut === 0 ? 1.25 : 1.55, PETAL, 0.4);
  if (cut >= 1) {
    drawFlower(scene, onHead(-5.8, -3), 1, PETAL_WHITE, 0.9);
    const swing = scene.soft.ribbon[1].x - scene.soft.ribbon[0].x;
    const [x, y] = onHead(-4.6, -2.6);
    drawBeads(
      scene,
      [
        [x, y],
        [x + swing * 0.3, y + 4.4],
      ],
      4,
      0.5,
      outfit.jade,
      0.08,
    );
  }
}

const NOTE = ['.XXX', '.X.X', '.X.X', 'XX.X', 'XXXX', '..XX'];
/** Nốt nhạc bay lên từ mặt đàn. */
function drawNotes({ painter, joints, progress, pose }: PersonScene) {
  if (pose.flourish < 0.3) return;
  for (let i = 0; i < 4; i++) {
    const rise = (progress * 3 + i * 0.25) % 1;
    const x = joints.hand.x + 2 + i * 2.2 + Math.sin(rise * TAU + i) * 1.4;
    const y = joints.hand.y - 3 - rise * 13;
    const color = rgb(i % 2 ? '#fff0f6' : '#ff9cc0', 0.77 * Math.min(1, (1 - rise) * 2));
    NOTE.forEach((row, down) => {
      for (let across = 0; across < row.length; across++) {
        if (row[across] === 'X') {
          painter.mote(x + across / 2, y + down / 2, color);
        }
      }
    });
  }
}

const HEAD: HeadStyle = {
  ...YOUNG_HEAD,
  sideLock: 12.5,
  topknot: 'none',
  hasRibbons: true,
  eyes: [
    { x: 1, y: -2, rows: ['K.KKKK', '.KKKKK', 'KKWDIK', '.KWDDI', '..wDBB', '...kk.'] },
    { x: 8, y: -2, rows: ['KKK', 'KKK', 'WDI', 'WDB', 'wBB', '.k.'] },
    { x: 4, y: 0, rows: ['W'] },
  ],
  brows: [
    { x: 2, y: -5, rows: ['.kkk', 'k...'] },
    { x: 8, y: -5, rows: ['kk'] },
  ],
  mouth: { x: 6, y: 8, rows: ['mm', 'mm'] },
  marks: [
    { x: 1, y: 5, rows: ['rrr'] },
    { x: 10, y: 5, rows: ['r'] },
    { x: 6, y: -6, rows: ['m', 'm'] },
  ],
  iris: ['#4c1c34', '#a84870', '#ffb0c8'],
};

export const camOutfit: OutfitMaker = cut => ({
  head: HEAD,
  isPlain: true,
  arms: { kind: 'sleeve', droop: 1.6 },
  skirt: { reach: 1.05, flare: 1.35 },
  behind(scene) {
    if (cut === 3) {
      drawSilkHalo(scene);
    }
    if (cut >= 2) {
      const { painter, outfit } = scene;
      const place = capePlace(scene, {
        length: 22,
        height: 9,
        from: -3.4,
        to: 0.4,
        spread: 10,
        shift: -3,
        hem: u => Math.sin(u * 9) * 0.05,
      });
      painter
        .cloth(place, (u, v) => 0.6 + Math.cos(u * 20 + v * 2) * 0.12 - v * 0.08, outfit.trimBack, 14, 23)
        .endPart();
    }
    if (cut >= 1) {
      drawPibo(scene, 'back');
    }
    drawBow(scene, cut);
  },
  onBody(scene) {
    drawPetalSkirt(scene, cut);
    if (cut >= 2) {
      drawLotusCollar(scene);
    }
    const { painter, outfit } = scene;
    for (const forward of [0.6, 2]) {
      painter
        .stroke(sashPath(scene, forward, 1.1), 0.5, 0.75, outfit.sash, (t, side) => 0.54 + side * 0.2 - t * 0.1)
        .endPart(1, 0);
    }
  },
  overHead: scene => drawHairpins(scene, cut),
  front(scene) {
    if (cut >= 1) {
      drawPibo(scene, 'front');
    }
    drawNotes(scene);
  },
});
