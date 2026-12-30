/** Tô Linh, dược sư: bím tóc vắt vai cài hoa, gùi tre đầy lá thuốc, nâng nhành linh thảo còn đọng sương. */
import { ramp, rgb } from '../../drawing/colors';
import type { Spot } from '../../drawing/curves';
import { sinTurn, TAU } from '../../drawing/math';
import { tones } from '../../drawing/tones';
import { YOUNG_HEAD } from '../person/person-style';
import type { PersonScene, PersonStyle } from '../person/person-style';
import { poseTrack } from '../pose';
import type { Pose } from '../pose';
import { breatheIdle, NPC_POSE, npcLook } from './npc-kit';
import type { NpcArt } from './npc-kit';

const BAMBOO = tones('#6a4a24', '#b88a48', '#eccb88');
const HERB = tones('#1c6a40', '#4fb458', '#c4f08c');
const BLOSSOM = tones('#b4486c', '#f48cac', '#ffe4ec');
const DEW = tones('#3c8cb8', '#94e0f8', '#ffffff');

const HOLDING: Partial<Pose> = { upperArm: 0.8, forearm: -0.08, backUpperArm: 1.3, backForearm: 0.2 };
/** Ngắm nhành thuốc, đưa lên ngửi, gật đầu ưng ý. */
const study = poseTrack({ ...NPC_POSE, lean: 0.02 }, [
  [0, HOLDING],
  [0.25, { ...HOLDING, forearm: 0.04, headX: 0.3 }],
  [0.4, { ...HOLDING, upperArm: 0.8, forearm: -0.62, headX: 0.8, headY: 0.4, blink: 1 }],
  [0.58, { ...HOLDING, upperArm: 0.8, forearm: -0.6, headX: 0.8, headY: 0.4, blink: 1 }],
  [0.7, { ...HOLDING, headY: -0.3 }],
  [0.84, { ...HOLDING, backUpperArm: 0.9, backForearm: -0.3 }],
  [1, HOLDING],
]);
/** Quay ra cười, giơ tay kia vẫy nhẹ. */
const WAVING: Partial<Pose> = { ...HOLDING, backUpperArm: 0.2, headX: 0.4, headY: -0.4 };
const greet = poseTrack({ ...NPC_POSE, lean: 0.02 }, [
  [0, HOLDING],
  [0.2, { ...WAVING, backForearm: -1.3 }, 'out'],
  [0.4, { ...WAVING, backForearm: -0.9 }],
  [0.6, { ...WAVING, backForearm: -1.3 }],
  [0.8, { ...WAVING, backForearm: -0.9 }],
  [1, { ...WAVING, backForearm: -1.3 }],
]);

/** Gùi tre đan, lá thuốc và một cây nấm thò ra ngoài. */
function drawBasket({ painter, joints }: PersonScene) {
  const { x, y } = joints.chest;
  const left = x - 10.5;
  const top = y - 0.5;
  for (const [offset, height, lean] of [
    [1.4, 5, -1.6],
    [3.6, 6.6, -0.4],
    [6, 5.4, 1.2],
  ]) {
    const path: Spot[] = [
      [left + offset, top + 1],
      [left + offset + lean * 0.4, top - height * 0.5],
      [left + offset + lean, top - height],
    ];
    painter.stroke(path, 0.4, 0.2, HERB, (_, side) => 0.5 + side * 0.28, 1.2).endPart(1, 0);
  }
  painter.ellipse(left + 7.6, top - 1.4, 1.9, 1.3, BLOSSOM).endPart(1, 0);
  painter.shape(left - 0.4, top - 0.6, left + 9.6, top + 12, BAMBOO, (px, py) => {
    const down = (py - top) / 11.4;
    if (down < 0 || down > 1) return NaN;
    const half = 4.6 - down * 1.1;
    const across = (px - left - 4.6) / half;
    if (Math.abs(across) > 1) return NaN;
    if (down < 0.12 || down > 0.92) return 0.74 + across * 0.16;
    // nan ngang nan dọc đan xen
    const isOver = (Math.floor((px - left) / 1.5) + Math.floor((py - top) / 1.5)) % 2 === 0;
    return (isOver ? 0.62 : 0.4) + across * 0.2;
  });
  painter.endPart(2, 1);
}
/** Quai gùi vắt chéo vai. */
function drawStrap({ painter, joints }: PersonScene) {
  const { chest } = joints;
  const strap: Spot[] = [
    [chest.x - 2.6, chest.y - 1.4],
    [chest.x + 2.2, chest.y + 2.6],
    [chest.x - 2.8, chest.y + 7.4],
  ];
  painter.stroke(strap, 0.5, 0.5, BAMBOO, (_, side) => 0.5 + side * 0.2).endPart(1, 0);
}
/** Hoa cài bên tai và bím tóc vắt ra trước vai. */
function drawBraid({ painter, joints, outfit, soft, progress }: PersonScene) {
  const { x, y } = joints.head;
  const swing = (soft.hair[2].x - soft.hair[0].x) * 0.18;
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const beadX = x - 3.6 + Math.sin(t * 2.4) * 2 + swing * t;
    const beadY = y + 4.6 + i * 2.1;
    const size = 1.55 - t * 0.6;
    painter.ellipse(beadX, beadY, size, 1.5 - t * 0.2, outfit.hair, i % 2 ? 0.6 : -0.6, 0.06).endPart(2, 1);
  }
  const [tieX, tieY] = [x - 1.9 + swing, y + 17];
  painter
    .stroke(
      [
        [tieX, tieY - 0.6],
        [tieX + 0.2 + swing * 0.4, tieY + 2.4],
      ],
      0.5,
      0.9,
      outfit.sash,
      () => 0.62,
    )
    .endPart(1, 0);
  for (const [flowerX, flowerY, size] of [
    [-4.2, -4.6, 1.15],
    [-5.9, -2.8, 0.85],
    [-2.9, -6.4, 0.8],
  ]) {
    for (let petal = 0; petal < 5; petal++) {
      const angle = (petal / 5) * TAU + flowerX;
      painter.ellipse(
        x + flowerX + Math.cos(angle) * size,
        y + flowerY + Math.sin(angle) * size,
        size * 0.8,
        size * 0.8,
        BLOSSOM,
      );
    }
    painter.ellipse(x + flowerX, y + flowerY, size * 0.5, size * 0.5, outfit.gold, 0, 0.15).endPart(1, 0);
  }
  // khuyên tai đung đưa
  painter.dot(x - 2.9 + sinTurn(progress * 2) * 0.3, y + 3.4, rgb('#7af0c0')).dot(x - 2.9, y + 2.8, rgb('#e8fff4'));
}
/** Nhành linh thảo: ba đôi lá, giọt sương trên ngọn tỏa hạt sáng. */
function drawHerb({ painter, joints, progress }: PersonScene) {
  const { x, y } = joints.hand;
  const sway = sinTurn(progress * 2) * 0.6;
  const stem: Spot[] = [
    [x, y + 1],
    [x + 0.6 + sway * 0.4, y - 4.6],
    [x + 1.2 + sway, y - 10],
  ];
  painter.stroke(stem, 0.35, 0.25, HERB, () => 0.36).endPart(1, 0);
  for (const [height, reach, side] of [
    [3, 3.6, -1],
    [4, 3.8, 1],
    [6, 3, -1],
    [6.8, 3, 1],
    [8.6, 2, -1],
  ]) {
    const rootX = x + 0.4 + sway * (height / 12);
    const leaf: Spot[] = [
      [rootX, y - height],
      [rootX + side * reach * 0.5, y - height - 1.5],
      [rootX + side * reach + sway * 0.4, y - height - 1],
    ];
    painter.stroke(leaf, 0.3, 0.15, HERB, (_, across) => 0.56 + across * 0.26, 0.75).endPart(1, 0);
  }
  const dewX = x + 1.3 + sway;
  painter.ellipse(dewX, y - 11, 1.7, 1.8, DEW).endPart(1, 1);
  for (const offset of [0, 0.5]) {
    const rise = (progress * 3 + offset) % 1;
    painter.dot(dewX + sinTurn(rise + offset) * 2.4, y - 13 - rise * 7, rgb('#d8fbff', 0.77 * (1 - rise)));
  }
}

const STYLE: PersonStyle = {
  head: {
    ...YOUNG_HEAD,
    backLocks: YOUNG_HEAD.backLocks.map(lock => ({ ...lock, reach: lock.reach * 0.74 })),
    sideLock: 6.5,
    topknot: 'none',
    eyes: [
      { x: 1, y: -2, rows: ['.KKKK', 'KKKKK', 'KWDIK', '.WDDI', '.wDBB', '..kk.'] },
      { x: 8, y: -2, rows: ['KKKk', 'KKK.', 'WDI.', 'WDB.', 'wBB.', '.k..'] },
      { x: 3, y: 0, rows: ['W'] },
      { x: 0, y: -2, rows: ['k'] },
    ],
    brows: [
      { x: 1, y: -5, rows: ['.kkk'] },
      { x: 8, y: -5, rows: ['kk'] },
    ],
    mouth: { x: 5, y: 8, rows: ['m..m', '.mm.'] },
    marks: [
      { x: 0, y: 5, rows: ['rrr'] },
      { x: 9, y: 5, rows: ['rr'] },
    ],
    iris: ['#1c4a3c', '#2f8a68', '#8ce8b8'],
  },
  isPlain: true,
  behind: drawBasket,
  onBody: drawStrap,
  overHead: drawBraid,
  front: drawHerb,
};

export const toLinh: NpcArt = {
  clip: {
    pose: t => breatheIdle(study(t), t),
    wind: t => [-60 - 50 * sinTurn(t * 2), -20 * sinTurn(t)],
  },
  greet,
  look: npcLook(
    ramp('#3f8a74', '#74c4a8', '#c4f0dc'),
    ramp('#2a1c26', '#4a3444', '#7a5c70'),
    ramp('#d89cae', '#f4ccd8', '#fff0f4'),
  ),
  style: STYLE,
};
