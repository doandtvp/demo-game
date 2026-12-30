/** Cung Tu: áo ngắn gọn, băng tay da, ống tên sau lưng, áo choàng lông chim, tóc đuôi ngựa cài lông. */
import type { Spot } from '../../../drawing/curves';
import { tones } from '../../../drawing/tones';
import { YOUNG_HEAD } from '../../person/person-style';
import type { HeadStyle, PersonScene } from '../../person/person-style';
import { capePlace, drawCape, drawFeather, drawNearPauldron } from './outfit-kit';
import type { Cut, OutfitMaker } from './outfit-kit';

const FLETCHING = tones('#8c2c24', '#e05c40', '#ffc090');
const PLUME = tones('#5c7884', '#c4dce0', '#ffffff');

/** Ống tên đeo chéo lưng, đuôi tên ló trên vai. */
function drawQuiver({ painter, outfit, onSpine }: PersonScene, cut: Cut) {
  const top = onSpine(13.4, -6.6);
  const bottom = onSpine(1.4, -3.8);
  const along: Spot = [(top[0] - bottom[0]) / 12.4, (top[1] - bottom[1]) / 12.4];
  const across: Spot = [-along[1], along[0]];
  const count = 3 + Math.min(2, cut);
  for (let i = 0; i < count; i++) {
    const aside = (i / (count - 1) - 0.5) * 3.4;
    const from: Spot = [top[0] + across[0] * aside, top[1] + across[1] * aside];
    const reach = 3.4 + (i % 2) * 1;
    const to: Spot = [
      from[0] + along[0] * reach + across[0] * aside * 0.3,
      from[1] + along[1] * reach + across[1] * aside * 0.3,
    ];
    painter.stroke([from, to], 0.3, 0.3, outfit.leather, () => 0.6);
    for (const side of [-1, 1]) {
      const wing: Spot[] = [
        [to[0] - along[0] * 0.4, to[1] - along[1] * 0.4],
        [to[0] + across[0] * side * 1.1 + along[0] * 1.2, to[1] + across[1] * side * 1.1 + along[1] * 1.2],
      ];
      painter.stroke(wing, 0.55, 0.3, cut >= 2 ? outfit.gold : FLETCHING, () => 0.5 + side * 0.14);
    }
    painter.endPart(1, 1);
  }
  painter.capsule(...bottom, 1.7, ...top, 2.3, outfit.leather).endPart(2, 1);
  for (const t of [0.12, 0.6, 0.94]) {
    const [x, y] = [bottom[0] + (top[0] - bottom[0]) * t, bottom[1] + (top[1] - bottom[1]) * t];
    const half = 1.7 + t * 0.6;
    painter.stroke(
      [
        [x - across[0] * half, y - across[1] * half],
        [x + across[0] * half, y + across[1] * half],
      ],
      0.5,
      0.5,
      cut === 0 ? outfit.rope : outfit.gold,
      () => 0.56,
    );
  }
  painter.endPart(0, 0);
}
/** Dây đeo ống tên chéo ngực; từ kiểu thứ ba thêm mảnh giáp da. */
function drawChest({ painter, outfit, onSpine }: PersonScene, cut: Cut) {
  if (cut >= 2) {
    const plate = [
      [10, -1.2],
      [9.4, 4.2],
      [6.4, 4.8],
      [3, 3.6],
      [2.6, 0.2],
      [6.2, -2.6],
    ].map(([height, forward]) => onSpine(height, forward));
    painter.plate(plate.flat(), outfit.leather, 1.4, 0.06).endPart(2, 1);
    painter.stroke([plate[5], plate[4], plate[3]], 0.35, 0.35, outfit.gold, () => 0.6).endPart(0, 0);
  }
  painter
    .stroke(
      [onSpine(10, -3), onSpine(6, 0.6), onSpine(1.8, 3.6)],
      0.75,
      0.75,
      outfit.leather,
      (_, side) => 0.44 + side * 0.24,
    )
    .endPart(2, 1);
  painter.ellipse(...onSpine(6, 0.7), 1, 1, outfit.gold).endPart(1, 0);
}
/** Vành lông quanh cổ và vai. */
function drawFeatherMantle(scene: PersonScene) {
  const { outfit, onSpine, soft } = scene;
  const sway = (soft.sash[3].x - soft.sash[0].x) * 0.15;
  for (const [row, light] of [
    [1, 0.38],
    [0, 0.54],
  ]) {
    for (let i = 0; i < 7; i++) {
      const u = i / 6;
      const forward = -5.6 + u * 10.6;
      const root = onSpine(10.6 - Math.abs(u - 0.5) * 1.6, forward * 0.6);
      const [x, y] = onSpine(6.6 - row * 1.6 + Math.abs(u - 0.5) * 1.4, forward * 1.12);
      drawFeather(scene, root, [x + sway, y], 1.25, row ? outfit.robe : PLUME, light + u * 0.1);
    }
  }
}
/** Áo choàng kết bằng ba hàng lông dài, xòe như cánh chim. */
function drawWingCape(scene: PersonScene) {
  const { outfit } = scene;
  const place = capePlace(scene, {
    length: 20.5,
    height: 9.8,
    from: -4.4,
    to: -0.6,
    spread: 11,
    shift: -3.2,
    hem: u => -u * 0.26,
  });
  for (const [from, to, count, tone, light] of [
    [0.3, 1, 7, outfit.robeBack, 0.4],
    [0.14, 0.72, 6, outfit.robe, 0.46],
    [0, 0.42, 5, PLUME, 0.5],
  ] as const) {
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1);
      drawFeather(
        scene,
        place(u, from),
        place(u, to),
        2.3,
        tone,
        light + u * 0.12,
        tone === PLUME ? undefined : outfit.gold,
      );
    }
  }
}
function drawHeadPlume(scene: PersonScene, cut: Cut) {
  const { painter, outfit, onHead } = scene;
  const count = cut === 3 ? 3 : cut >= 1 ? 2 : 1;
  for (let i = 0; i < count; i++) {
    drawFeather(
      scene,
      onHead(-4.6, -6.6),
      onHead(-9.6 + i * 3, -11.6 - i * 1.4),
      1.2,
      i % 2 ? outfit.robe : PLUME,
      0.5,
      outfit.gold,
    );
  }
  painter.ellipse(...onHead(-4.6, -6.6), 1.5, 1.4, outfit.sash).endPart(1, 1);
  if (cut === 3) {
    painter
      .stroke(
        [onHead(-5.6, -2.4), onHead(-0.6, -4.8), onHead(5.6, -3.2)],
        0.55,
        0.5,
        outfit.gold,
        (_, side) => 0.6 + side * 0.2,
      )
      .endPart(1, 0);
    painter.ellipse(...onHead(3, -4.4), 0.9, 1, outfit.jade, 0, 0.1).endPart(1, 0);
  }
}

/** Đuôi ngựa buộc cao, mái vuốt lệch. */
const HEAD: HeadStyle = {
  ...YOUNG_HEAD,
  backLocks: [
    { offset: -1.4, reach: 0.82, light: 0.2 },
    { offset: 1.2, reach: 0.88, light: 0.32 },
    { offset: 0, reach: 0.98, light: 0.44 },
  ],
  tailLift: 7.4,
  sideLock: 6,
  topknot: 'none',
  hasRibbons: true,
  iris: ['#143c2c', '#2c8060', '#90e0b0'],
};

export const cungOutfit: OutfitMaker = cut => ({
  head: HEAD,
  isPlain: true,
  arms: { kind: 'fitted', wrap: cut === 3 ? 'gold' : 'leather' },
  skirt: { reach: 0.2, flare: 1.1, isPlain: true, notch: u => (u > 0.55 ? 0 : 0.18 * (1 - Math.abs(u - 0.25) * 3)) },
  behind(scene) {
    if (cut === 3) {
      drawWingCape(scene);
    } else if (cut >= 1) {
      const { outfit } = scene;
      drawCape(scene, {
        length: 12.4,
        height: 9.8,
        from: -4.2,
        to: 0.4,
        spread: 6.5,
        shift: -2,
        cloth: outfit.robeBack,
        trim: outfit.trim,
        light: 0.5,
      });
    }
    drawQuiver(scene, cut);
  },
  onBody(scene) {
    drawChest(scene, cut);
    if (cut >= 2) {
      drawFeatherMantle(scene);
    }
  },
  overHead: scene => drawHeadPlume(scene, cut),
  front(scene) {
    const { outfit, onSpine } = scene;
    if (cut === 1) {
      const leaf: Spot[] = [
        [-3, -1.6],
        [-0.4, -3.2],
        [2.6, -1.8],
        [2.8, 1.2],
        [0, 2.6],
        [-2.4, 1.2],
      ];
      drawNearPauldron(scene, leaf, outfit.leather, { rim: outfit.gold });
    }
    if (cut >= 2) {
      for (const [row, tone] of [
        [1, outfit.robe],
        [0, PLUME],
      ] as const) {
        for (let i = 0; i < 4; i++) {
          const x = -3 + i * 1.9;
          drawFeather(
            scene,
            onSpine(10.2, 0.4 + x * 0.4),
            onSpine(5.6 - row * 1.5 + Math.abs(x) * 0.4, x * 1.1),
            1.4,
            tone,
            0.46 + i * 0.05,
          );
        }
      }
    }
  },
});
