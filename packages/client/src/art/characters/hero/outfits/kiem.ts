/** Kiếm Tu: áo dài thẳng, phát quan, vạt sắc như lưỡi kiếm. */
import type { Spot } from '../../../drawing/curves';
import { YOUNG_HEAD } from '../../person/person-style';
import type { PersonScene } from '../../person/person-style';
import { drawCape, drawNearPauldron, drawPauldron } from './outfit-kit';
import type { Cut, OutfitMaker } from './outfit-kit';

/** Hai, rồi bốn vạt dài sau lưng, đầu nhọn như mũi kiếm. */
function drawBladeTails(scene: PersonScene, cut: Cut) {
  const { outfit } = scene;
  const tails: [shift: number, length: number, light: number][] =
    cut === 3
      ? [
          [-7.5, 21, 0.34],
          [-4.4, 22.5, 0.42],
          [-1.4, 21, 0.5],
        ]
      : [
          [-4.6, 19, 0.36],
          [-1.6, 20, 0.46],
        ];
  for (const [shift, length, light] of tails) {
    drawCape(scene, {
      length,
      height: 8.6,
      from: -3.4,
      to: -0.4,
      spread: 3.6,
      shift,
      cloth: outfit.robe,
      trim: cut === 3 ? outfit.gold : outfit.trim,
      hem: u => -Math.abs(u - 0.5) * 0.42,
      folds: 1,
      light,
    });
  }
}
/** Vân kiên: khăn vai trắng cắt nhọn hình đầu kiếm, viền theo màu cổ áo. */
function drawYoke({ painter, outfit, onSpine }: PersonScene) {
  for (const [side, points] of [
    [
      -1,
      [
        [10.6, -1.6],
        [9.2, -5.4],
        [5.8, -5],
        [6.8, -2.4],
        [4.6, -1],
      ],
    ],
    [
      1,
      [
        [10.6, 1.4],
        [9.4, 5.2],
        [5.6, 5.8],
        [6.8, 3],
        [4.4, 1.6],
      ],
    ],
  ] as [number, Spot[]][]) {
    const spots = points.map(([height, forward]) => onSpine(height, forward));
    painter.plate(spots.flat(), outfit.lining, 1, side * 0.06 - 0.06).endPart(2, 1);
    painter.stroke(spots.slice(1), 0.35, 0.35, outfit.trim, () => 0.6).endPart(0, 0);
  }
}
/** Giáp vai ba lá thép xếp như lưỡi kiếm. */
function drawBladeGuards(scene: PersonScene, cut: Cut) {
  const { outfit } = scene;
  const rim = cut === 3 ? outfit.gold : outfit.metal;
  for (let i = cut - 1; i >= 0; i--) {
    const wing = cut === 3 ? 2.4 - i * 0.7 : 0.6;
    const drop = i * 1.7;
    const leaf: Spot[] = [
      [-1.6, -1.4 + drop],
      [1, -1.8 + drop],
      [3 + wing, -2.4 + drop - wing * 0.6],
      [2.6, 0.6 + drop],
      [-0.6, 1.4 + drop],
    ];
    drawPauldron(scene, -1, leaf, outfit.metal, { rim, tilt: -i * 0.05 });
    drawPauldron(scene, 1, leaf, outfit.metal, { rim, tilt: -i * 0.05 });
  }
}
/** Lá giáp bên gần: ba lưỡi thép xếp vảy, mũi chĩa ra sau. */
function drawNearGuard(scene: PersonScene, cut: Cut) {
  const { outfit } = scene;
  const rim = cut === 3 ? outfit.gold : undefined;
  for (let i = 2; i >= 0; i--) {
    const back = cut === 3 ? 5.6 - i * 0.8 : 3.8 - i * 0.2;
    const y = -2.6 + i * 1.9;
    drawNearPauldron(
      scene,
      [
        [-back, y - (cut === 3 ? 1.8 : 0.2)],
        [-0.6, y - 0.6],
        [1.9, y + 0.4],
        [1.6, y + 2.3],
        [-0.8, y + 2.6],
        [-2.6, y + 1.6],
      ],
      outfit.metal,
      { rim, bevel: 1.1, tilt: 0.08 - i * 0.05 },
    );
  }
}
/** Mảnh giáp eo hình thoi, chỉ có từ kiểu thứ ba. */
function drawWaistPlate({ painter, outfit, onSpine }: PersonScene) {
  const plate = [onSpine(4.6, 1), onSpine(2.2, 3.2), onSpine(-0.4, 1.2), onSpine(2.2, -1.2)];
  painter.plate(plate.flat(), outfit.metal, 1, 0.08).endPart(2, 1);
  painter.ellipse(...onSpine(2.2, 1.1), 0.8, 0.9, outfit.jade, 0, 0.1).endPart(1, 0);
}
/** Hai mũi kiếm nhỏ vươn lên hai bên phát quan. */
function drawSwordCrown({ painter, outfit, onHead }: PersonScene) {
  for (const [x, lean, tall] of [
    [-3.8, -2.6, 4.6],
    [-0.6, 1.4, 5.2],
  ]) {
    const points = [onHead(x - 0.7, -8.6), onHead(x + lean * 0.5, -8.6 - tall), onHead(x + 0.7, -8.8)];
    painter.plate(points.flat(), outfit.gold, 0.6, 0.12).endPart(1, 1);
  }
}

export const kiemOutfit: OutfitMaker = cut => ({
  head: { ...YOUNG_HEAD, topknot: cut === 0 ? 'pin' : 'crown', iris: ['#1c2444', '#34508c', '#84b0e8'] },
  arms: { kind: 'sleeve', droop: 0.9 },
  skirt: { reach: 0.86, flare: 0.8 },
  behind: cut >= 2 ? scene => drawBladeTails(scene, cut) : undefined,
  onBody(scene) {
    if (cut >= 1) {
      drawYoke(scene);
    }
    if (cut >= 2) {
      drawBladeGuards(scene, cut);
      drawWaistPlate(scene);
    }
  },
  overHead: cut === 3 ? drawSwordCrown : undefined,
  front: cut >= 2 ? scene => drawNearGuard(scene, cut) : undefined,
});
