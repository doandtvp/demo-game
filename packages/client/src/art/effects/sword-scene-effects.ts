/** Cảnh quanh chiêu của Kiếm Tu: dấu mở chiêu, mây mở, nét mực, mặt gương, kim đan và đất vỡ dưới kiếm. */
import { rgb } from '../drawing/colors';
import { ditherAt } from '../drawing/dither';
import { clamp01, hash2d, lerp, noise, smooth, TAU } from '../drawing/math';
import { ART_DENSITY } from '../drawing/painter';
import { NEUTRAL_STOPS, paintField } from './color-field';
import type { ColorStops } from './color-field';
import { createPixelAnimation } from './effect-animation';
import { GOLDEN_STOPS, SWORD_STOPS } from './sword-effects';

/** Sương và mây: chỗ dày trắng, chỗ mỏng ngả màu trời. */
const MIST_STOPS: ColorStops = [
  [0.74, rgb('#ffffff', 0.96)],
  [0.56, rgb('#e4f2fc', 0.9)],
  [0.4, rgb('#b8d4ec', 0.76)],
  [0.26, rgb('#8cb0d8', 0.5)],
  [0.15, rgb('#6c90c4', 0.24)],
];
const INK_STOPS: ColorStops = [
  [0.72, rgb('#0e1230', 0.95)],
  [0.46, rgb('#1c2658', 0.9)],
  [0.28, rgb('#30489c', 0.72)],
  [0.13, rgb('#5a8ce0', 0.45)],
];

/** Dấu mở chiêu: một đường kiếm quang chạy ngang mặt đất, sương tách sang hai bên. Không màu, nơi gọi tự nhuốm. */
export const swordSignEffect = () =>
  createPixelAnimation({ w: 136, h: 56, frameCount: 14, duration: 0.5, originY: 44 / 56 }, (frame, i) => {
    const t = i / 13;
    const reach = 66 * smooth(t * 2.4);
    const fade = 1 - smooth((t - 0.4) / 0.6);
    const part = 8 + 50 * smooth(t * 1.2);
    paintField(
      frame,
      (x, y) => {
        const aside = Math.abs(x - 68);
        const lift = 44 - y;
        if (lift < -8 || lift > 26) return 0;
        const thickness = 7.5 * Math.exp(-(((aside - part) / 13) ** 2)) * (0.6 + noise(x * 0.13 + 3, 2) * 0.9);
        const swirl = noise(x * 0.14 - Math.sign(x - 68) * t * 5, y * 0.24) * 0.7;
        return lift > -2 ? (1 - Math.abs(lift - thickness * 0.5) / (thickness + 0.1)) * (0.4 + swirl) * fade : 0;
      },
      MIST_STOPS,
      ART_DENSITY,
    );
    paintField(
      frame,
      (x, y) => {
        const aside = Math.abs(x - 68);
        // ba đường song song, đường giữa dài và sáng nhất
        const lines = [
          { y: 44, length: 1, width: 1.7 },
          { y: 39.5, length: 0.55, width: 0.8 },
          { y: 49, length: 0.72, width: 0.9 },
        ].map(line => {
          const room = 1 - aside / (reach * line.length + 0.1);
          return room > 0 ? 1.1 - Math.abs(y - line.y) / (line.width * Math.min(1, room * 2.2) + 0.05) : 0;
        });
        const height = 44 * Math.sin(Math.PI * Math.min(1, t * 1.5));
        const pillar = y < 44 && 44 - y < height ? 1.05 - aside / (1.5 * (1 - (44 - y) / (height + 1)) + 0.05) : 0;
        return Math.max(...lines, pillar) * fade;
      },
      NEUTRAL_STOPS,
      ART_DENSITY,
    );
  });

/** Tia nắng lọt qua lỗ mây. */
const RAY_STOPS: ColorStops = [
  [0.5, rgb('#ffffff', 0.62)],
  [0.32, rgb('#e4f8ff', 0.42)],
  [0.16, rgb('#c0ecff', 0.24)],
  [0.05, rgb('#a4deff', 0.12)],
];
/** Cụm mây một bên lỗ sáng: cách mép trong bao nhiêu, cao thấp, bán kính. */
const PUFFS = [
  [4, 1, 9],
  [14, -5, 12],
  [17, 5, 9],
  [29, -8, 13],
  [31, 4, 11],
  [44, -4, 12],
  [46, 5, 8],
  [57, 0, 9],
  [67, 2, 6],
];
const BANK = { w: 92, h: 46, middle: 22 };
/** Cụm mây bên phải lỗ sáng, điểm đặt là mép trong; bên trái thì lật lại. Đứng yên, nơi gọi tự đẩy cho dạt ra. */
export const cloudBankEffect = () =>
  createPixelAnimation({ w: BANK.w, h: BANK.h, frameCount: 1, duration: 1, loop: true, originX: 0 }, frame => {
    paintField(
      frame,
      (x, y) => {
        let thickest = 0;
        let light = 0;
        for (const [offset, height, radius] of PUFFS) {
          const dx = (x - 6 - offset) / radius;
          const dy = (y - BANK.middle - height) / (radius * 0.78);
          const room = 1 - dx * dx - dy * dy;
          if (room > thickest) {
            thickest = room;
            // phía trên và phía lỗ sáng thì trắng, bụng mây ngả lam
            light = 0.62 - dy * 0.3 - dx * 0.16;
          }
        }
        return thickest ? (light + Math.min(0.12, thickest * 0.2)) * Math.min(1, thickest * 5 + 0.35) : 0;
      },
      MIST_STOPS,
      ART_DENSITY,
    );
  });
/** Khoảng trời mở giữa mây: lỗ sáng nở ra, tia sáng dọc rọi xuống. Khung cuối giữ nguyên được. */
const SKY_LIGHT_FRAMES = 8;
export const skyLightEffect = () =>
  createPixelAnimation(
    { w: 136, h: 104, frameCount: SKY_LIGHT_FRAMES, duration: 0.32, originY: 34 / 104 },
    (frame, i) => {
      const open = smooth((i + 1) / SKY_LIGHT_FRAMES);
      const halfGap = 6 + 50 * open;
      const rayAt = (x: number, y: number) => {
        const aside = (x - 68) / halfGap;
        if (y < 30 || Math.abs(aside) > 1) return 0;
        const column = Math.floor(x * 0.7);
        const ray = hash2d(column, 3) * 0.6 + hash2d(Math.floor(column / 3), 8) * 0.5;
        return (ray - 0.2) * (1 - (y - 30) / (26 + ray * 44)) * (1 - aside ** 4) * open;
      };
      const holeAt = (x: number, y: number) => {
        const hole = 1 - Math.hypot((x - 68) / (halfGap + 6), (y - 32) / (7 * open + 0.5));
        return hole > 0 ? 0.42 + hole * 0.9 : 0;
      };
      paintField(frame, rayAt, RAY_STOPS, ART_DENSITY);
      paintField(frame, holeAt, SWORD_STOPS, ART_DENSITY);
    },
  );

/** Truy Ảnh: một nét bút mực quệt dọc đường lướt, khô dần rồi tơi ra. Điểm đặt là chỗ xuất phát. */
export const inkStrokeEffect = () =>
  createPixelAnimation({ w: 156, h: 42, frameCount: 18, duration: 0.7, originX: 0.09 }, (frame, i) => {
    const t = i / 17;
    const head = smooth(t * 2.7) * 1.04;
    const dry = smooth((t - 0.36) / 0.64);
    paintField(
      frame,
      (x, y) => {
        const along = x / 155;
        // lông bút ra trước ra sau nên đầu nét không cắt thẳng
        if (along > head - hash2d(Math.floor(y * 2), 7) * 0.09) return 0;
        const middle = 21 + Math.sin(along * 3.4 + 0.3) * 2.6 - 1;
        // đầu nét tì mạnh, giữa thon, cuối nhấc bút
        const press =
          0.5 + 0.5 * Math.exp(-(((along - 0.1) / 0.13) ** 2)) + 0.42 * Math.exp(-(((along - 0.82) / 0.16) ** 2));
        const half = 10.5 * press * Math.min(1, along * 14) * Math.min(1, (1.02 - along) * 9);
        const across = Math.abs(y - middle) / (half + 0.1);
        if (across > 1) return 0;
        const bristle = noise(along * 5, y * 1.5 + 3) * 0.55 + noise(along * 22, y * 2.4) * 0.45;
        const wetness = 1.12 - across * 0.36 - bristle * (0.3 + along * 0.52);
        return wetness - dry * (0.35 + bristle * 1.1);
      },
      INK_STOPS,
      ART_DENSITY,
    );
    // mép nét còn ánh kiếm quang lúc vừa quệt qua
    const glint = 1 - smooth(t * 2.2);
    if (glint > 0) {
      paintField(
        frame,
        (x, y) => {
          const along = x / 155;
          const near = 1 - (head - along) / 0.42;
          return along < head && near > 0 ? (1.1 - Math.abs(y - 20.5) / (1.6 * near + 0.1)) * near * (0.4 + glint) : 0;
        },
        SWORD_STOPS,
        ART_DENSITY,
      );
    }
  });

/** Mực tóe: một vệt loang ở giữa, giọt mực văng ra xung quanh rồi rút lại. */
export const inkSplashEffect = () =>
  createPixelAnimation({ w: 84, h: 64, frameCount: 14, duration: 0.55 }, (frame, i) => {
    const t = i / 13;
    const spread = smooth(t * 3);
    const dry = smooth((t - 0.4) / 0.6);
    const drops = Array.from({ length: 22 }, (_, k) => {
      const angle = (k / 22) * TAU + hash2d(k, 3);
      const reach = spread * (12 + hash2d(k, 5) * 27);
      return {
        x: 42 + Math.cos(angle) * reach,
        y: 32 + Math.sin(angle) * reach * 0.72 + t * t * 7,
        radius: (0.9 + hash2d(k, 7) * 2.4) * (1 - dry),
      };
    });
    paintField(
      frame,
      (x, y) => {
        const dx = (x - 42) / (15 * spread + 0.1);
        const dy = (y - 32) / (9.5 * spread + 0.1);
        const angle = Math.atan2(dy, dx);
        const ragged = 0.7 + noise((angle / TAU + 0.5) * 11, 2, 11) * 0.62;
        const blot = ragged - Math.hypot(dx, dy);
        const bristle = noise(x * 0.24, y * 0.9) * 0.5;
        let heat = blot > 0 ? 0.42 + blot - dry * (0.7 + bristle) : 0;
        for (const drop of drops) {
          const inside = drop.radius - Math.hypot(x - drop.x, y - drop.y);
          if (inside > 0) {
            heat = Math.max(heat, 0.5 + inside * 0.2);
          }
        }
        return heat;
      },
      INK_STOPS,
      ART_DENSITY,
    );
  });

/** Vết chém nở muộn: sợi sáng căng ngang, phình ra rồi vỡ thành mảnh thẳng. */
export const slashBloomEffect = () =>
  createPixelAnimation({ w: 190, h: 78, frameCount: 14, duration: 0.42 }, (frame, i) => {
    const t = i / 13;
    const reach = 94 * smooth(t * 4);
    const swell = Math.sin(Math.PI * clamp01(t * 1.9)) ** 0.8;
    const fade = 1 - smooth((t - 0.42) / 0.5);
    paintField(
      frame,
      (x, y) => {
        const dx = x - 95;
        const dy = y - 39 + dx * 0.07;
        const room = 1 - Math.abs(dx) / (reach + 0.1);
        if (room <= 0) return 0;
        const half = 0.5 + 13 * swell * room ** 2.2;
        const lens = 1.08 - Math.abs(dy) / half;
        return lens > 0 ? (lens * 0.72 + 0.36 * room) * fade : 0;
      },
      SWORD_STOPS,
      ART_DENSITY,
    );
    drawStraightShards(
      frame.pixels,
      frame.w,
      { centerX: 95, centerY: 39, reach: 82, squash: 0.42, count: 20 },
      (t - 0.14) / 0.86,
    );
  });

interface ShardField {
  centerX: number;
  centerY: number;
  reach: number;
  /** Bẹt theo chiều dọc bao nhiêu. */
  squash: number;
  count: number;
}
/** Mảnh sáng thẳng văng ra từ tâm, ngắn dần rồi tắt. */
function drawStraightShards(pixels: Uint32Array, w: number, field: ShardField, t: number, isGolden = false) {
  if (t <= 0 || t >= 1) return;
  const { centerX, centerY, reach, squash, count } = field;
  const h = pixels.length / w;
  const colors = isGolden ? ['#fffbe0', '#ffd668', '#e88c30'] : ['#ffffff', '#a8e4ff', '#4c98e4'];
  for (let shard = 0; shard < count; shard++) {
    const angle = ((shard + hash2d(shard, 3) * 0.8) / count) * TAU;
    const speed = 0.35 + hash2d(shard, 7) * 0.65;
    const from = reach * speed * (1 - (1 - t) ** 2.4);
    const length = 13 * (1 - t) * (0.5 + hash2d(shard, 9));
    for (let step = 0; step < length * ART_DENSITY; step++) {
      const distance = from + step / ART_DENSITY;
      const px = Math.round((centerX + Math.cos(angle) * distance) * ART_DENSITY);
      const py = Math.round((centerY + Math.sin(angle) * distance * squash) * ART_DENSITY);
      if (px < 0 || py < 0 || px >= w || py >= h) continue;
      const fromTip = 1 - step / (length * ART_DENSITY);
      pixels[py * w + px] = rgb(colors[Math.min(2, Math.floor(fromTip * 2 + t * 1.4))], 1 - t * 0.5);
    }
  }
}

/** Kiếm lớn chạm đất: chớp tỏa tia, rồi những lưỡi sáng mọc thẳng lên và mảnh thẳng văng ra. */
const swordImpact = (stops: ColorStops, isGolden: boolean) => () =>
  createPixelAnimation({ w: 156, h: 92, frameCount: 13, duration: 0.5, originY: 80 / 92 }, (frame, i) => {
    const t = i / 12;
    const fade = 1 - smooth((t - 0.3) / 0.7);
    paintField(
      frame,
      (x, y) => {
        const dx = x - 78;
        const angle = Math.atan2(y - 78, dx);
        const star = 16 + 40 * Math.abs(Math.cos(angle * 5 + 0.5)) ** 10;
        const sunk = Math.max(0, y - 80) * 0.11;
        const flash = t < 0.24 ? 1.15 - (Math.hypot(dx, y - 78) / star) * (0.7 + t * 2.4) - sunk : 0;
        const column = Math.floor(dx / 4);
        const height =
          74 * hash2d(column, 13) ** 2 * Math.exp(-((dx / 44) ** 2)) * Math.sin(Math.PI * clamp01(t * 1.5));
        const lift = 80 - y;
        if (lift <= 0 || lift >= height) return flash;
        const aside = Math.abs(dx - (column + 0.5) * 4) / (1.1 * (1 - lift / height) ** 0.6 + 0.05);
        return Math.max(flash, (1.1 - aside * 0.7) * (0.4 + fade * 0.6));
      },
      stops,
      ART_DENSITY,
    );
    const field = { centerX: 78, centerY: 76, reach: 74, squash: 0.76, count: 26 };
    drawStraightShards(frame.pixels, frame.w, field, (t - 0.06) / 0.94, isGolden);
  });
export const swordImpactEffect = swordImpact(SWORD_STOPS, false);
export const goldenImpactEffect = swordImpact(GOLDEN_STOPS, true);

/** Vết kiếm còn lại trên mặt đất: khe sáng hẹp nguội dần. Không màu, nơi gọi tự nhuốm. */
export const groundScarEffect = () =>
  createPixelAnimation({ w: 72, h: 12, frameCount: 12, duration: 1.5, originY: 6 / 12 }, (frame, i) => {
    const t = i / 11;
    paintField(
      frame,
      (x, y) => {
        const along = Math.abs(x - 36) / 35;
        const jag = (noise(x * 0.3, 5) - 0.5) * 2.4;
        const half = 1.9 * (1 - along) * (1 - t * 0.5) + 0.2;
        const across = Math.abs(y - 6 - jag) / half;
        const isBroken = noise(x * 0.5, 8) < smooth((t - 0.45) / 0.55) * 0.95;
        return along < 1 && across < 1.8 && !isBroken ? (1.1 - across * 0.62) * (1 - t * 0.55) : 0;
      },
      [
        [0.72, rgb('#ffffff')],
        [0.5, rgb('#e0e0e0', 0.9)],
        [0.3, rgb('#9c9c9c', 0.8)],
        [0.08, rgb('#2c2c38', 0.55)],
      ],
      ART_DENSITY,
    );
  });

const DOMAIN = { w: 240, h: 84, centerX: 120, centerY: 58, rx: 114, ry: 22 };
/** Bốn đường kiếm quang đi qua tâm, hướng tính trên hình bầu dục đã bẹt. */
const SPOKES = Array.from({ length: 4 }, (_, k) => {
  const angle = ((k + 0.5) / 4) * Math.PI;
  const [x, y] = [Math.cos(angle) * DOMAIN.rx, Math.sin(angle) * DOMAIN.ry];
  const length = Math.hypot(x, y);
  return [x / length, y / length];
});
/** Kiếm Vực: mặt đất hóa gương. Hình đứng yên, ánh gợn trôi trên mặt do nơi gọi rải vào. */
export const swordDomainEffect = () =>
  createPixelAnimation(
    { w: DOMAIN.w, h: DOMAIN.h, frameCount: 1, duration: 1, loop: true, originY: DOMAIN.centerY / DOMAIN.h },
    frame => {
      const { centerX, centerY, rx, ry } = DOMAIN;
      paintField(
        frame,
        (x, y) => {
          const distance = Math.hypot((x - centerX) / rx, (y - centerY) / ry);
          if (distance > 1) return 0;
          const rim = distance > 0.965 ? 0.95 : distance > 0.93 ? 0.36 : distance > 0.9 ? 0.6 : 0;
          if (rim) return rim;
          const isSpoke =
            distance > 0.2 && SPOKES.some(([sx, sy]) => Math.abs((x - centerX) * sy - (y - centerY) * sx) < 0.42);
          const band = noise(x * 0.05, y * 1.1);
          const glint = band > 0.7 ? 0.24 : band > 0.62 ? 0.12 : 0;
          return 0.17 + distance * 0.06 + glint + (isSpoke ? 0.3 : 0);
        },
        [
          [0.9, rgb('#ffffff')],
          [0.55, rgb('#b8ecff', 0.92)],
          [0.42, rgb('#8ad4ff', 0.66)],
          [0.3, rgb('#a4dcfc', 0.52)],
          [0.16, rgb('#3c78c0', 0.44)],
        ],
        ART_DENSITY,
      );
    },
  );

/** Nhát chém trong gương: bóng tối lướt trước, đúng đường ấy lưỡi sáng theo sau. */
export const mirrorSlashEffect = () =>
  createPixelAnimation({ w: 136, h: 40, frameCount: 16, duration: 0.5 }, (frame, i) => {
    const t = i / 15;
    const slash = (progress: number, width: number) => (x: number, y: number) => {
      if (progress <= 0 || progress >= 1) return 0;
      const along = x / 135;
      const head = smooth(progress * 2.2) * 1.1;
      const tail = smooth((progress - 0.3) / 0.7) * 1.1;
      const room = Math.min(head - along, along - tail);
      if (room <= 0) return 0;
      const middle = 20 + (along - 0.5) ** 2 * 26 - 3;
      const half = width * Math.sin(Math.PI * clamp01(along)) * Math.min(1, room * 5);
      const across = Math.abs(y - middle) / (half + 0.15);
      return across < 1 ? 1.08 - across * 0.72 : 0;
    };
    paintField(frame, slash(t * 1.55, 4.4), INK_STOPS, ART_DENSITY);
    paintField(frame, slash((t - 0.28) / 0.72, 3), SWORD_STOPS, ART_DENSITY);
  });

/** Kim đan: viên ngọc vàng xoay, quầng sáng thở đều. */
export const goldenCoreEffect = () =>
  createPixelAnimation({ w: 52, h: 52, frameCount: 12, duration: 0.6, loop: true }, (frame, i) => {
    const t = i / 12;
    paintField(
      frame,
      (x, y) => {
        const dx = x - 26;
        const dy = y - 26;
        const distance = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        if (distance < 9) {
          const u = dx / 9;
          const v = dy / 9;
          const light = 0.52 + u * 0.2 - v * 0.34;
          const swirl = Math.sin(angle * 2 + distance * 0.9 - t * TAU) * 0.14;
          const shine = Math.hypot(u - 0.32, v + 0.4) < 0.24 ? 0.5 : 0;
          return Math.max(0.3, light + swirl + shine);
        }
        const beam = Math.abs(Math.cos(angle * 4 + 0.4)) ** 22;
        const reach = 14 + beam * 10 + Math.sin(t * TAU) * 1.2;
        const halo = 1 - (distance - 9) / (reach - 9);
        return halo > 0 ? halo * 0.44 - (halo < 0.3 ? ditherAt(x * 2, y * 2) * 0.1 : 0) : 0;
      },
      GOLDEN_STOPS,
      ART_DENSITY,
    );
  });

/** Màn sáng dựng quanh vành kiếm vực: những dải sáng dọc cao thấp, đậm ở chân, tan dần lên trên. */
export const lightCurtainEffect = () =>
  createPixelAnimation({ w: 236, h: 112, frameCount: 1, duration: 1, loop: true, originY: 1 }, frame => {
    paintField(
      frame,
      (x, y) => {
        const u = (x - 118) / 116;
        if (Math.abs(u) >= 1) return 0;
        // màn uốn theo vành bầu dục nên hai bên dày hơn ở giữa
        const foot = 90 + Math.sqrt(1 - u * u) * 20;
        const lift = foot - y;
        if (lift < 0) return 0;
        const angle = Math.asin(u);
        const column = Math.floor(angle * 40);
        const height = 34 + hash2d(column, 4) * 46 + noise(angle * 3 + 8, 2) * 22;
        const isLine = hash2d(column, 11) > 0.42;
        return lift < height && isLine ? 0.46 * (1 - lift / height) ** 1.3 + (lift < 1.4 ? 0.3 : 0) : 0;
      },
      [
        [0.62, rgb('#ffffff', 0.9)],
        [0.36, rgb('#c4f0ff', 0.5)],
        [0.22, rgb('#8ad4ff', 0.34)],
        [0.1, rgb('#6cbcf4', 0.2)],
        [0.03, rgb('#6cbcf4', 0.1)],
      ],
      ART_DENSITY,
    );
  });

/** Cột sáng rọi từ trời xuống theo đường kiếm rơi. Không màu, nơi gọi tự nhuốm. */
export const skyRayEffect = () =>
  createPixelAnimation({ w: 64, h: 230, frameCount: 1, duration: 1, loop: true, originY: 1 }, frame => {
    paintField(
      frame,
      (x, y) => {
        const aside = Math.abs(x - 32) / (12 + (y / 230) * 18);
        if (aside > 1) return 0;
        const line = hash2d(Math.floor(x * 0.8), 6) * 0.34;
        return (1 - aside) * (0.3 + line) * Math.min(1, y / 60 + 0.15);
      },
      NEUTRAL_STOPS.map(([threshold, color]) => [threshold * 0.72, color] as const),
      ART_DENSITY,
    );
  });

/** Trận đồ kiếm đan: ba vòng, tám cung, mỗi cung một mũi kiếm; quay chậm sau lưng người. */
export const goldenArrayEffect = () =>
  createPixelAnimation({ w: 124, h: 124, frameCount: 1, duration: 1, loop: true }, frame => {
    paintField(
      frame,
      (x, y) => {
        const dx = x - 62;
        const dy = y - 62;
        const distance = Math.hypot(dx, dy);
        const angle = (Math.atan2(dy, dx) / TAU + 1) * 8;
        const inArc = (angle % 1) - 0.5;
        const aside = Math.abs(inArc) * (TAU / 8) * distance;
        const near = (radius: number, width: number) => 1 - Math.abs(distance - radius) / width;
        const rings = Math.max(near(59, 1.1), near(55.5, 0.6) * 0.7, near(38, 0.8) * 0.9, near(20, 0.8) * 0.8);
        // mũi kiếm: từ vòng giữa thon dần ra vòng ngoài
        const along = (distance - 38) / 15;
        const blade = along > 0 && along < 1 ? 1.05 - aside / (2.6 * (1 - along) + 0.1) : 0;
        // vạch quái: ba nét ngắn giữa hai vòng trong, nét liền nét đứt xen nhau
        const sector = Math.floor(angle) % 8;
        const bar = Math.floor((distance - 23) / 4.6);
        const isBar = bar >= 0 && bar < 3 && (distance - 23) % 4.6 < 2 && aside < 5.4;
        const isSplit = ((sector >> bar) & 1) === 1 && aside < 1.2;
        const petal =
          distance < 17 ? 0.5 - Math.abs(Math.sin((angle / 8) * TAU * 3)) * 0.5 - Math.abs(distance - 10) * 0.05 : 0;
        return Math.max(rings, blade * 0.9, isBar && !isSplit ? 0.58 : 0, petal);
      },
      GOLDEN_STOPS,
      ART_DENSITY,
    );
  });

const CRACK = { w: 250, h: 44, y: 20 };
/** Đất nứt từ chân kiếm lan ra: khe sáng vàng rẽ nhánh, nguội dần thành vết than. */
export const goldenCrackEffect = () => {
  const branches = Array.from({ length: 11 }, (_, k) => {
    const side = k % 2 ? 1 : -1;
    const slope = (hash2d(k, 4) - 0.5) * 0.42;
    return { side, slope, from: hash2d(k, 6) * 34 * (k > 3 ? 1 : 0), length: 44 + hash2d(k, 8) * 76, seed: k * 7 };
  });
  return createPixelAnimation(
    { w: CRACK.w, h: CRACK.h, frameCount: 16, duration: 1.7, originY: CRACK.y / CRACK.h },
    (frame, i) => {
      const t = i / 15;
      const grown = smooth(t * 7);
      const cooling = smooth((t - 0.2) / 0.8);
      paintField(
        frame,
        (x, y) => {
          let heat = 0;
          for (const { side, slope, from, length, seed } of branches) {
            const along = (x - CRACK.w / 2) * side - from;
            if (along < 0 || along > length * grown) continue;
            const part = along / length;
            // nét gãy khúc: cứ bảy đơn vị đổi hướng một lần
            const bend = along / 7;
            const step = Math.floor(bend);
            const jag = lerp(hash2d(step, seed), hash2d(step + 1, seed), bend - step) - 0.5;
            const middle = CRACK.y + (along + from) * slope + jag * 7 * Math.min(1, along / 10);
            const half = 1.25 * (1 - part) + 0.25;
            const across = Math.abs(y - middle) / half;
            if (across < 2) {
              heat = Math.max(heat, (1.1 - across * 0.5) * (1 - part * 0.35));
            }
          }
          return heat * (1 - cooling * 0.86);
        },
        [
          [0.8, rgb('#fffbe0')],
          [0.6, rgb('#ffd668', 0.98)],
          [0.42, rgb('#f0862c', 0.94)],
          [0.26, rgb('#8c3418', 0.86)],
          [0.1, rgb('#2c1a1c', 0.7)],
        ],
        ART_DENSITY,
      );
    },
  );
};
