/** Đầu người chơi: khuôn mặt nhìn chếch, mắt có hồn, tóc từng lọn, búi tóc cài phát quan. */
import { mixColor, rgb } from '../../drawing/colors';
import type { Spot } from '../../drawing/curves';
import { lerp } from '../../drawing/math';
import type { Point } from '../../drawing/math';
import type { Painter } from '../../drawing/painter';
import { toneColor } from '../../drawing/tones';
import type { Pose } from '../pose';
import type { BodyLook } from '../skeleton';
import type { SoftParts } from '../soft-parts';
import type { Outfit } from './hero-painter';

/** Hình vẽ theo từng điểm ảnh; mỗi chữ một màu, dấu chấm là để trống. Vị trí tính từ tâm đầu. */
interface Stamp {
  x: number;
  y: number;
  rows: string[];
}
const OPEN_EYES: Stamp[] = [
  { x: 1, y: -2, rows: ['.KKKK', 'KKKKK', 'KWDIK', '.WDDI', '.wDBB', '..kk.'] },
  { x: 8, y: -2, rows: ['KKK', 'KKK', 'WDI', 'WDB', 'wBB', '.k.'] },
  { x: 3, y: 0, rows: ['W'] },
];
const CLOSED_EYES: Stamp[] = [
  { x: 1, y: 1, rows: ['k...k', '.KKK.'] },
  { x: 8, y: 1, rows: ['k.k', '.K.'] },
];
const CALM_BROWS: Stamp[] = [
  { x: 1, y: -5, rows: ['.kKKk', 'K....'] },
  { x: 8, y: -5, rows: ['kKK'] },
];
const ANGRY_BROWS: Stamp[] = [
  { x: 1, y: -5, rows: ['KK...', '.kKKK'] },
  { x: 8, y: -5, rows: ['..K', 'KKk'] },
];
const NOSE: Stamp = { x: 7, y: 4, rows: ['.s', 'sn'] };
const CALM_MOUTH: Stamp = { x: 5, y: 8, rows: ['mmm.', '.s..'] };
const TENSE_MOUTH: Stamp = { x: 5, y: 8, rows: ['mmmm'] };
const BLUSH: Stamp[] = [
  { x: 1, y: 5, rows: ['rr'] },
  { x: 10, y: 5, rows: ['r'] },
];
/** Bóng tâm ma chỉ có hai đốm mắt đỏ. */
const GLOWING_EYES: Stamp[] = [
  { x: 1, y: 0, rows: ['EEEE', '.EEE'] },
  { x: 8, y: 0, rows: ['EEE', 'EE.'] },
];

/** Năm lọn tóc sau lưng, xa trước gần sau: lệch ngang, dài bao nhiêu, sáng bao nhiêu. */
const BACK_LOCKS = [
  { offset: -2.3, reach: 0.86, light: 0.12 },
  { offset: 2.1, reach: 0.9, light: 0.2 },
  { offset: -1.1, reach: 1, light: 0.3 },
  { offset: 1, reach: 1.02, light: 0.36 },
  { offset: 0, reach: 1.06, light: 0.44 },
];
/** Tóc mái, từ thái dương ra trước trán. */
const FRINGE: { path: Spot[]; width: number; light: number }[] = [
  {
    path: [
      [-1.4, -4.6],
      [-2.3, -1.4],
      [-2.3, 1.6],
      [-1.6, 4.4],
    ],
    width: 0.95,
    light: 0.46,
  },
  {
    path: [
      [-0.6, -5.4],
      [-0.7, -3.2],
      [-0.2, -1.6],
      [0.6, -0.6],
    ],
    width: 0.95,
    light: 0.4,
  },
  {
    path: [
      [0.2, -5.7],
      [1.4, -3.8],
      [2.3, -2.4],
      [2.6, -1.1],
    ],
    width: 0.95,
    light: 0.5,
  },
  {
    path: [
      [0.8, -5.9],
      [2.8, -4.9],
      [4.1, -3.6],
      [4.5, -2.2],
    ],
    width: 0.8,
    light: 0.44,
  },
  {
    path: [
      [1, -6],
      [3.8, -5.3],
      [5.3, -3.4],
      [5.75, -0.8],
      [5.5, 1.2],
    ],
    width: 0.7,
    light: 0.52,
  },
];

export class HeadPainter {
  private cos: number;
  private sin: number;
  private palette: Record<string, number>;
  constructor(
    private painter: Painter,
    private look: BodyLook,
    private outfit: Outfit,
    private pose: Pose,
    private soft: SoftParts,
    private center: Point,
  ) {
    this.cos = Math.cos(pose.spin);
    this.sin = Math.sin(pose.spin);
    const { skin } = outfit;
    this.palette = {
      K: rgb('#1d1426'),
      k: rgb('#4a2f3c'),
      W: rgb('#ffffff'),
      w: rgb('#e6dcec'),
      D: rgb('#241a33'),
      I: rgb('#443560'),
      B: rgb('#7a68aa'),
      E: look.eye,
      s: toneColor(skin, 2),
      n: toneColor(skin, 1),
      m: rgb('#b4574e'),
      r: mixColor(toneColor(skin, 4), rgb('#f0786c'), 0.3),
    };
  }

  // ---------- Đổi tọa độ ----------
  private at(x: number, y: number): Spot {
    const { center, cos, sin } = this;
    return [center.x + x * cos - y * sin, center.y + x * sin + y * cos];
  }
  /** Tô trong vòng `radius` quanh một chỗ trên đầu. shade nhận tọa độ tính từ tâm đầu, có tính lúc lộn người. */
  private shapeOnHead(
    [middleX, middleY]: Spot,
    radius: number,
    tones: number,
    shade: (x: number, y: number) => number,
    dither?: number,
  ) {
    const { painter, center, cos, sin } = this;
    const { x: cx, y: cy } = center;
    const [x0, y0] = this.at(middleX, middleY);
    painter.shape(
      x0 - radius,
      y0 - radius,
      x0 + radius,
      y0 + radius,
      tones,
      (x, y) => {
        const dx = x - cx;
        const dy = y - cy;
        return shade(dx * cos + dy * sin, dy * cos - dx * sin);
      },
      dither,
    );
  }
  private stamp({ x, y, rows }: Stamp) {
    const { painter, palette } = this;
    rows.forEach((row, down) => {
      for (let across = 0; across < row.length; across++) {
        const color = palette[row[across]];
        if (color !== undefined) {
          painter.dot(...this.at((x + across) / 2, (y + down) / 2), color);
        }
      }
    });
  }

  // ---------- Sau lưng ----------
  paintLongHair() {
    const { painter, outfit, soft, cos, sin } = this;
    const [root] = soft.hair;
    const last = soft.hair.length - 1;
    BACK_LOCKS.forEach(({ offset, reach, light }, index) => {
      const path = soft.hair.map(({ x, y }, i): Spot => {
        const t = i / last;
        const spread = offset * (1 - t * 0.45) + Math.sin(t * 5 + index * 1.9) * 0.45 * t;
        return [lerp(root.x, x, reach) + spread * cos, lerp(root.y, y, reach) + spread * sin * 0.4];
      });
      const shade = (t: number, side: number) => light + side * 0.12 + (t > 0.12 && t < 0.3 ? 0.24 : 0) - t * 0.12;
      painter.stroke(path, 1.5, 0.25, outfit.hair, shade, 0.7).endPart(1, 0);
    });
  }
  /** Dải lụa buộc từ búi tóc, bay ngoài mái tóc. */
  paintRibbons() {
    const { painter, outfit, soft } = this;
    const knot = this.at(-4, -7.4);
    for (const shift of [1, 0]) {
      const tail = soft.ribbon
        .slice(1)
        .map(({ x, y }, i): Spot => [x - 0.6 + shift * i * 0.3, y - 0.4 + shift * (i + 1) * 0.55]);
      const shade = (t: number, side: number) => 0.52 + side * 0.2 + Math.sin(t * 9 + shift * 2) * 0.2;
      painter.stroke([knot, ...tail], 0.35, 0.6, outfit.sash, shade).endPart(1, 0);
    }
  }

  // ---------- Mặt và tóc ----------
  paint() {
    this.paintFace();
    this.paintHairCap();
    this.paintFringe();
    this.paintTopknot();
  }
  private paintFace() {
    const { painter, outfit, look, pose } = this;
    // sọ tròn, cằm thon về phía trước
    this.shapeOnHead(
      [0.4, 0.3],
      6.4,
      outfit.skin,
      (x, y) => {
        const skull = ((x - 0.3) / 5.75) ** 2 + ((y + 0.2) / 5.6) ** 2;
        const jaw = ((x - 1.35) / 4.3) ** 2 + ((y - 2) / 4) ** 2;
        if (Math.min(skull, jaw) > 1) return NaN;
        const underChin = y > 3.6 ? (y - 3.6) * 0.13 : 0;
        const underHair = y < -1.4 ? 0.12 : 0;
        const cheekbone = x > 3.6 && y > -1 && y < 3 ? 0.08 : 0;
        return 0.76 - Math.max(0, -x - 0.8) * 0.12 - underChin - underHair + cheekbone;
      },
      0,
    );
    painter.endPart(2, 1);
    if (!look.glint) {
      GLOWING_EYES.forEach(eye => this.stamp(eye));
      return;
    }
    const isTense = pose.blink === 2;
    for (const part of [
      ...(pose.blink === 1 ? CLOSED_EYES : OPEN_EYES),
      ...(isTense ? ANGRY_BROWS : CALM_BROWS),
      NOSE,
      isTense ? TENSE_MOUTH : CALM_MOUTH,
      ...BLUSH,
    ]) {
      this.stamp(part);
    }
    const [earX, earY] = this.at(-2.9, 1.3);
    painter.ellipse(earX, earY, 0.95, 1.4, outfit.skin, pose.spin, -0.06).endPart(1, 1);
    painter.dot(...this.at(-3, 1.5), toneColor(outfit.skin, 1));
  }
  /** Mảng tóc ôm đầu: sợi tỏa từ đỉnh, vệt sáng chạy vòng ngang. */
  private paintHairCap() {
    this.shapeOnHead([-0.75, -1.15], 6.5, this.outfit.hair, (x, y) => {
      if (((x + 0.75) / 6.35) ** 2 + ((y + 1.15) / 6.3) ** 2 > 1) return NaN;
      const hairline = -2.5 - Math.max(0, 1.6 - Math.abs(x - 1.6)) * 0.5 - (x > 3.4 ? 0.9 : 0);
      const isFace = x > -2.1 && y > hairline;
      const isEar = x <= -2.1 && x > -3.9 && y > 0;
      if (isFace || isEar) return NaN;
      const angle = Math.atan2(y + 7.4, x + 1.2);
      const radius = Math.hypot(y + 7.4, x + 1.2);
      const strand = Math.sin(angle * 21) * 0.09 + Math.sin(angle * 9 + 1) * 0.06;
      const isShiny = Math.abs(radius - 3.5 - Math.sin(angle * 11) * 0.35) < 0.75 && x > -4.4;
      return 0.36 + strand + (isShiny ? 0.34 : 0) + (x + 1) * 0.02 - Math.max(0, y) * 0.05;
    });
    this.painter.endPart(2, 1);
  }
  private paintFringe() {
    const { soft } = this;
    // lọn dài bên tai đu đưa theo đà của tóc sau lưng
    const swing = (soft.hair[2].x - soft.hair[0].x) * 0.35 + 0.6;
    this.paintLock(
      [
        [-3, -3],
        [-3.7, 1.5],
        [-3.6 + swing * 0.3, 5.5],
        [-3.2 + swing, 10],
      ],
      1.15,
      0.36,
    );
    for (const { path, width, light } of FRINGE) {
      this.paintLock(path, width, light);
    }
  }
  private paintLock(path: Spot[], width: number, light: number) {
    const shade = (t: number, side: number) => light + side * 0.16 + (t > 0.18 && t < 0.42 ? 0.2 : 0) - t * 0.06;
    this.painter
      .stroke(
        path.map(([x, y]) => this.at(x, y)),
        width,
        0.15,
        this.outfit.hair,
        shade,
        0.3,
      )
      .endPart(2, 0);
  }
  private paintTopknot() {
    const { painter, outfit } = this;
    this.shapeOnHead([-2, -9.1], 3, outfit.hair, (x, y) => {
      const u = (x + 2) / 2.75;
      const v = (y + 9.1) / 2.5;
      if (u * u + v * v > 1) return NaN;
      return 0.32 + Math.sin(Math.atan2(v, u) * 3 + (u * u + v * v) * 7) * 0.13 - v * 0.2 + u * 0.1;
    });
    painter.endPart();
    const pinTip = this.at(2, -8.7);
    painter.stroke([this.at(-5.9, -8), pinTip], 0.25, 0.25, outfit.gold, (_, side) => 0.62 + side * 0.2).endPart(1, 0);
    painter.ellipse(...pinTip, 0.6, 0.6, outfit.jade).endPart(1, 0);
    // phát quan: miệng loe, giữa nhô cao
    painter
      .cloth(
        (u, v) =>
          this.at(-3.9 + u * 3.7 + (v - 0.5) * 0.3 * (u * 2 - 1), -7 - v * 1.7 - Math.sin(u * Math.PI) * 1.1 * v),
        (u, v) => {
          const isSeam = Math.abs(u - 0.25) < 0.05 || Math.abs(u - 0.75) < 0.05;
          return 0.42 + u * 0.36 + (v > 0.7 ? 0.14 : 0) - (isSeam ? 0.25 : 0);
        },
        outfit.gold,
        5,
        2.4,
      )
      .endPart();
    painter.ellipse(...this.at(-2.05, -8.3), 0.5, 0.6, outfit.sash, 0, 0.12).endPart(1, 0);
  }
}
