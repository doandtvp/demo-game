/** Thanh Vân Thôn: nhà là nơi có khói bếp. */
import { TILE } from '@ctl/shared';
import { createCanvas } from '../../drawing/canvas';
import { noise } from '../../drawing/math';
import { ART_DENSITY } from '../../drawing/painter';
import { tones } from '../../drawing/tones';
import { drawBranch, drawReeds } from '../foreground';
import { drawHouse, LANTERN_HOOKS } from '../houses';
import type { Glow, Landscape, SceneObject } from '../landscape';
import { drawGrove, drawKarstMountains, drawMistBand } from '../mountains';
import type { MountainColors } from '../mountains';
import { drawPaddies } from '../plains';
import { drawGradientSky, drawPuffyCloud, drawSunDisc } from '../sky';
import { earthTerrain } from '../soils';
import { treeObjects } from '../trees';
import {
  drawBambooWhistle,
  drawBlueRobe,
  drawClothesline,
  drawDoorstep,
  drawFence,
  drawForge,
  drawHaystack,
  drawHerbRack,
  drawJars,
  drawLantern,
  drawMudWall,
  drawPottedFern,
  drawTreehouse,
  drawVillageGate,
  drawWeaponRack,
  drawWell,
  drawWhiteRobe,
  drawWoodpile,
  drawWoodshed,
  TREEHOUSE,
} from '../village-props';

const GROUND = 22 * TILE;
/** Đáy bản đồ. */
const BOTTOM = 28 * TILE;
const at = (column: number) => column * TILE;

const MOUNTAINS: MountainColors = {
  far: '#a9cfda',
  near: '#4d8a80',
  sunlit: '#fdf3cf',
  shaded: '#3f6f9a',
  deep: '#2c4f74',
  tree: '#1f5a4c',
  treeLight: '#cfe08a',
  mist: '#e9f1e0',
};

/** Đồ vật đứng trên mặt đất, neo ở giữa mép dưới. */
const standing = (key: string, draw: SceneObject['draw'], x: number, more: Partial<SceneObject> = {}): SceneObject => ({
  key,
  draw,
  x,
  y: GROUND + 1,
  originX: 0.5,
  originY: 1,
  ...more,
});
/** Đồ vật treo, neo ở giữa mép trên. */
const hanging = (key: string, draw: SceneObject['draw'], x: number, y: number, turn: number): SceneObject => ({
  key,
  draw,
  x,
  y,
  originX: 0.5,
  originY: 0,
  sway: { shift: 0, turn, seconds: 3.4 },
});

/** Bốn ngôi nhà đúng chỗ bản đồ đã đặt: cột trái, bề ngang theo ô, màu ngói. */
const HOUSES = [
  { column: 16, width: 9, kind: 0 },
  { column: 36, width: 8, kind: 1 },
  { column: 47, width: 8, kind: 2 },
  { column: 60, width: 7, kind: 0 },
];
const middleOf = ({ column, width }: (typeof HOUSES)[number]) => at(column + width / 2);
const lanternSpots = HOUSES.flatMap(house =>
  LANTERN_HOOKS.map(hook => ({ x: middleOf(house) + hook.x, y: GROUND + hook.y })),
);

const ELDER_TREE = at(33);
/** Bậc nhảy trên ngọn cổ thụ là sàn chòi; bậc bên trái là một cành ngang. */
const TREEHOUSE_DECK = 10 * TILE;
const BRANCH_TOP = 13 * TILE;
/** Bậc nhảy trên nóc nhà Mộc Lão. */
const ELDER_ROOF = 16 * TILE;
const CLOTHESLINE = at(69.5);

const objects: SceneObject[] = [
  ...treeObjects('pine', at(4), GROUND),
  standing('mud_wall', drawMudWall, at(2.2)),
  ...treeObjects('peach', at(11), GROUND),
  standing('woodshed', drawWoodshed, at(14.5)),
  ...HOUSES.map(house =>
    standing(`house_${house.width}_${house.kind}`, () => drawHouse(house.width, house.kind), middleOf(house)),
  ),
  standing('doorstep', drawDoorstep, at(22.1)),
  standing('jars', drawJars, at(17.4)),
  standing('jars', drawJars, at(43.4), { isFlipped: true }),
  standing('fern', drawPottedFern, at(24.6)),
  standing('fern', drawPottedFern, at(37), { isFlipped: true }),
  standing('well', drawWell, at(27.4)),
  ...treeObjects('elder', ELDER_TREE, GROUND),
  { key: 'elder_branch', draw: drawBranch, x: ELDER_TREE, y: BRANCH_TOP - 4, originX: 1, originY: 0 },
  {
    key: 'treehouse',
    draw: drawTreehouse,
    x: at(33.5),
    y: TREEHOUSE_DECK - TREEHOUSE.deckY / ART_DENSITY,
    originX: 0.5,
    originY: 0,
  },
  hanging('whistle', drawBambooWhistle, at(35.2), TREEHOUSE_DECK + 5, 0.16),
  standing('herb_rack', drawHerbRack, at(45.5)),
  ...treeObjects('peach', at(56.6), GROUND, true),
  standing('forge', drawForge, at(58.2)),
  standing('woodpile', drawWoodpile, at(67.8)),
  standing('clothesline', drawClothesline, CLOTHESLINE + 14),
  hanging('blue_robe', drawBlueRobe, CLOTHESLINE, GROUND - 39, 0.07),
  hanging('white_robe', drawWhiteRobe, CLOTHESLINE + 25, GROUND - 38.5, 0.09),
  ...[72.2, 75.3, 78.4].map(column => standing('fence', drawFence, at(column))),
  standing('weapon_rack', drawWeaponRack, at(75.5)),
  ...treeObjects('pine', at(83), GROUND, true),
  standing('haystack', drawHaystack, at(80.6)),
  ...treeObjects('peach', at(87), GROUND),
  standing('village_gate', drawVillageGate, at(91)),
  ...lanternSpots.map(({ x, y }) => hanging('lantern', drawLantern, x, y, 0.06)),
  // tiền cảnh: lau sậy mọc dưới chân máy quay, ngọn chỉ nhô quá mặt đất một chút
  ...[5, 19, 31, 46, 58, 71, 86].map((column, i): SceneObject => ({
    key: `reeds_${i % 3}`,
    draw: () => drawReeds(i % 3),
    x: at(column),
    y: BOTTOM + 8,
    originX: 0.5,
    originY: 1,
    layer: 'foreground',
    isFlipped: i % 2 === 1,
    sway: { shift: 0, turn: 0.03, seconds: 3.8 },
  })),
];

const LANTERN_GLOW = 0xff9a4a;
const glows: Glow[] = [
  ...lanternSpots.map(({ x, y }) => ({ x, y: y + 10, radius: 26, tint: LANTERN_GLOW, flicker: 0.12 })),
  { x: at(58), y: GROUND - 18, radius: 46, tint: 0xff7a30, flicker: 0.35 },
];

/** Thác nước đổ từ khe núi, vẽ thẳng lên dải núi giữa. */
function addWaterfall(canvas: HTMLCanvasElement, left: number, top: number, width: number, height: number) {
  const context = canvas.getContext('2d')!;
  for (let down = 0; down < height; down++) {
    for (let across = 0; across < width + down * 0.03; across++) {
      const strand = noise(across * 0.9 + 3, down * 0.06);
      if (strand < 0.2) continue;
      const alpha = (0.95 - (down / height) * 0.5).toFixed(2);
      context.fillStyle = `rgba(${strand > 0.55 ? '255,255,255' : '205,232,240'},${alpha})`;
      context.fillRect(Math.round(left - down * 0.015 + across), top + down, 1, 1);
    }
  }
  return canvas;
}

/** Chân các lớp núi nằm hơi thấp hơn mặt đất để không hở. */
const HORIZON = GROUND + 8;
export const thanhVan: Landscape = {
  sky: () => drawGradientSky(['#5fa6cf', '#7dbbd8', '#9ccfdd', '#bfe0dd', '#dfebd6', '#f7ecc9', '#fde6bd']),
  skyMarks: [{ key: 'sun_village', draw: () => drawSunDisc('#fffbe4', '#fff4c8'), x: 0.6, y: 0.17 }],
  strips: [
    {
      key: 'village_clouds',
      draw: () => drawCloudBank([3, 8, 12]),
      scroll: 0.03,
      drift: 2.4,
      baseline: GROUND - 118,
    },
    {
      key: 'village_far',
      draw: () => drawKarstMountains(MOUNTAINS, { height: 380, seed: 4, depth: 0.1, baseline: 330, peak: 205 }),
      scroll: 0.06,
      baseline: HORIZON,
    },
    {
      key: 'village_middle',
      draw: () =>
        addWaterfall(
          drawKarstMountains(MOUNTAINS, { height: 330, seed: 9, depth: 0.36, baseline: 290, peak: 180 }),
          674,
          154,
          9,
          118,
        ),
      scroll: 0.14,
      baseline: HORIZON,
    },
    {
      key: 'village_mist',
      draw: () => drawMistBand(120, '#eef4e0', 0.6),
      scroll: 0.2,
      drift: 3,
      baseline: HORIZON - 4,
    },
    {
      key: 'village_near',
      draw: () => drawKarstMountains(MOUNTAINS, { height: 250, seed: 15, depth: 0.72, baseline: 236, peak: 108 }),
      scroll: 0.28,
      baseline: HORIZON,
    },
    {
      key: 'village_grove_far',
      draw: () => drawGrove(92, 5, tones('#4b8a86', '#74aa92', '#a8cda0')),
      scroll: 0.42,
      baseline: HORIZON - 4,
    },
    {
      key: 'village_low_mist',
      draw: () => drawMistBand(80, '#eef4e0', 0.5),
      scroll: 0.5,
      drift: -2,
      baseline: HORIZON,
    },
    {
      key: 'village_paddies',
      draw: () =>
        drawPaddies({
          crops: ['#7fae5c', '#94bc62', '#b4c468', '#6c9c5e', '#8cb4a0', '#c8c878'],
          bank: '#4a6a4c',
          haze: '#dfe9d0',
        }),
      scroll: 0.6,
      // lúc đứng dưới đất thì khuất hẳn, chỉ lộ ra khi leo lên cao; trôi cùng nhịp với rặng cây trước nó nên không hở
      baseline: HORIZON + 190,
    },
    {
      key: 'village_grove_near',
      draw: () => drawGrove(72, 21, tones('#2c6660', '#4d8a68', '#8fbe78')),
      scroll: 0.6,
      baseline: HORIZON,
    },
  ],
  terrain: earthTerrain({
    topsoil: tones('#4a2f2c', '#7d5340', '#b3805a'),
    subsoil: tones('#36242a', '#5c3f38', '#8a6250'),
    grass: tones('#1f5a3a', '#54a03c', '#c4e464'),
    stone: tones('#46495c', '#7a8090', '#bcc4c8'),
  }),
  objects,
  glows,
  smokes: [
    { x: at(23.4), y: GROUND - 84, tint: 0xe8ecec },
    { x: at(42.6), y: GROUND - 84, tint: 0xe8ecec },
    { x: at(58.2) - 1, y: GROUND - 86, tint: 0xb8b4b8 },
  ],
  critters: [
    { kind: 'hen', x: at(12.6), y: GROUND, range: 40 },
    { kind: 'chick', x: at(13.4), y: GROUND, range: 34 },
    { kind: 'chick', x: at(11.6), y: GROUND, range: 38 },
    { kind: 'chick', x: at(14), y: GROUND, range: 30 },
    { kind: 'rooster', x: at(64), y: GROUND, range: 46 },
    // một con nằm trên nóc nhà Mộc Lão, một con ngủ ngoài hiên nhà Tô Linh
    { kind: 'cat', x: at(19.4), y: ELDER_ROOF, range: 26 },
    { kind: 'cat', x: at(41.4), y: GROUND, range: 0 },
  ],
  bodyTint: 0xfffaf0,
};

/** Một dải trời có vài đám mây, to nhỏ cao thấp khác nhau. */
function drawCloudBank(seeds: number[]) {
  const canvas = createCanvas(1536, 190);
  const context = canvas.getContext('2d')!;
  seeds.forEach((seed, i) => {
    const width = 150 + ((seed * 37) % 90);
    const height = Math.round(width * 0.3);
    context.drawImage(
      drawPuffyCloud(width, height, seed),
      90 + i * 500 + ((seed * 53) % 120),
      20 + ((seed * 29) % 100),
    );
  });
  return canvas;
}
