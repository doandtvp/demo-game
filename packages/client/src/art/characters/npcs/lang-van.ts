/** Lăng Vân, sứ giả tiên môn: người cao, lưng thẳng, áo thụng trắng chấm đất, khoác lam vai cứng tung sau lưng, một tay chắp sau, một tay cầm ngọc giản. */
import { ramp, rgb } from '../../drawing/colors';
import type { Spot } from '../../drawing/curves';
import { sinTurn } from '../../drawing/math';
import { tones } from '../../drawing/tones';
import { drawSword, SPIRIT_SWORD } from '../../effects/sword-shape';
import { YOUNG_HEAD } from '../person/person-style';
import type { PersonScene, PersonStyle } from '../person/person-style';
import { poseTrack } from '../pose';
import type { Pose } from '../pose';
import { breatheIdle, NPC_POSE, npcLook } from './npc-kit';
import type { NpcArt } from './npc-kit';

const CLOAK = tones('#1f3a78', '#3f6cbc', '#94c0f4');
const LINING = tones('#8c98b8', '#dce6f4', '#ffffff');
const SILVER = tones('#6c7c9c', '#c4d4ea', '#ffffff');
const SCABBARD = tones('#1c2850', '#40589c', '#98b4e8');
const JADE = tones('#1f7a5c', '#6cd4a8', '#e0fff0');

/** Đứng thẳng, vai mở, cằm hơi nâng. */
const STANDING: Partial<Pose> = {
  upperArm: 1.15,
  forearm: -0.5,
  backUpperArm: 2.35,
  backForearm: 2.75,
  frontFootX: 2.4,
  backFootX: -2.4,
  headY: -1,
  lean: -0.06,
};
/** Đọc ngọc giản, ngẩng nhìn trời, nhắm mắt nghe gió. */
const gaze = poseTrack(NPC_POSE, [
  [0, STANDING],
  [0.18, { ...STANDING, headY: -0.5, headX: 0.5 }],
  [0.34, { ...STANDING, headY: -1.5, headX: -0.4, lean: -0.1, upperArm: 1.4, forearm: 0.1 }],
  [0.52, { ...STANDING, headY: -1.5, headX: -0.4, lean: -0.1, upperArm: 1.4, forearm: 0.1, blink: 1 }],
  [0.66, { ...STANDING, headY: -1.2, lean: -0.08, blink: 1 }],
  [0.8, { ...STANDING, headY: -0.6, headX: 0.4 }],
  [1, STANDING],
]);
/** Quay ra, cúi đầu một chút rồi phất tay áo mời. */
const greet = poseTrack(NPC_POSE, [
  [0, STANDING],
  [0.24, { ...STANDING, headY: 0, headX: 0.8, lean: 0.06 }, 'out'],
  [0.5, { ...STANDING, headY: -1, upperArm: 0.55, forearm: 0.2, lean: -0.04 }, 'out'],
  [0.78, { ...STANDING, headY: -1, upperArm: 0.6, forearm: 0.3, lean: -0.05 }],
  [1, { ...STANDING, headY: 0, headX: 0.8, lean: 0.06 }],
]);

/** Áo khoác rộng phủ từ vai xuống gần gót, gấu lượn theo gió; kiếm đeo bên hông ló ra sau. */
function drawCloak({ painter, joints, soft, progress }: PersonScene) {
  const { chest, hip } = joints;
  const end = soft.robeTail[3];
  const flap = sinTurn(progress * 2) * 1.4;
  const angle = 2.62 + flap * 0.02;
  const [tipX, tipY] = [hip.x - 17.5, hip.y + 8 + flap * 0.3];
  drawSword(painter, { tipX, tipY, angle, length: 34, width: 1.5 }, SPIRIT_SWORD);
  const at = (fromTip: number): Spot => [tipX - Math.cos(angle) * fromTip, tipY - Math.sin(angle) * fromTip];
  painter.capsule(tipX, tipY, 1.4, ...at(24), 1.7, SCABBARD).endPart(2, 1);
  painter
    .capsule(...at(-0.4), 0.8, ...at(1.8), 1.4, SILVER)
    .capsule(...at(22.4), 1.8, ...at(24), 1.8, SILVER)
    .endPart(1, 0);
  const place = (u: number, v: number): Spot => {
    const topX = chest.x - 5.4 + u * 7;
    const sweep = Math.min(end.x - hip.x, -3) * 1.15;
    const lowX = hip.x + sweep - 7.5 + u * 13;
    const billow = Math.sin(v * Math.PI) * (-2.2 + flap * 0.5) * (1 - u * 0.6);
    const hem = hip.y + 11 - (1 - u) * 2.4 + Math.sin(u * 7 + progress * 12.6) * 0.8;
    return [topX + (lowX - topX) * v ** 1.25 + billow, chest.y - 2.6 + (hem - chest.y + 2.6) * v];
  };
  painter
    .cloth(place, (u, v) => 0.42 + Math.cos(u * 17 + v * 1.6) * 0.17 * (0.35 + v * 0.8) + u * 0.14, CLOAK, 18, 26)
    .endPart();
  painter
    .cloth(
      (u, v) => place(u, 0.94 + v * 0.06),
      u => 0.55 + Math.cos(u * 17) * 0.2,
      SILVER,
      18,
      2,
    )
    .endPart(0, 0);
}
/** Vạt áo ngoài trắng viền lam buông hai bên trước ngực, dải bạc thắt lưng rủ dài. */
function drawLapels({ painter, joints, soft }: PersonScene) {
  const { chest, hip } = joints;
  for (const [top, low, light] of [
    [-2.6, -3.8, 0.42],
    [2.9, 3.9, 0.62],
  ]) {
    const path: Spot[] = [
      [chest.x + top, chest.y - 1.4],
      [(chest.x + hip.x) / 2 + (top + low) * 0.46, (chest.y + hip.y) / 2],
      [hip.x + low * 0.86, hip.y + 1],
      [hip.x + low * 0.94 - 0.2, hip.y + 5.8],
      [hip.x + low - 0.6, hip.y + 10.6],
    ];
    painter.stroke(path, 0.95, 1.25, LINING, (t, side) => light + side * 0.16 - t * 0.06).endPart(1, 0);
    painter.stroke(
      path.map(([px, py]): Spot => [px + (top < 0 ? 1 : -1), py]),
      0.35,
      0.35,
      CLOAK,
      () => 0.5,
    );
    painter.endPart(0, 0);
  }
  const [, first, second, last] = soft.sash;
  painter
    .stroke(
      [
        [hip.x + 0.6, hip.y - 1],
        [first.x - 0.6, first.y],
        [second.x - 0.8, second.y + 1],
        [last.x - 1, last.y + 3],
      ],
      0.7,
      1,
      SILVER,
      (t, side) => 0.6 + side * 0.2 - t * 0.12,
    )
    .endPart(1, 0);
}
/** Vai áo khoác dựng cứng, có hoa văn bạc: nhìn dáng là biết người tiên môn. */
function drawShoulders({ painter, joints }: PersonScene) {
  const { chest } = joints;
  for (const [side, light] of [
    [-1, -0.06],
    [1, 0.06],
  ]) {
    const x = chest.x + side * 3.6 - 0.4;
    painter.plate(
      [
        x - side * 2.6,
        chest.y - 2.8,
        x + side * 1.6,
        chest.y - 3,
        x + side * 4.4,
        chest.y - 1.2,
        x + side * 2.6,
        chest.y + 1.6,
        x - side * 1.4,
        chest.y + 1.2,
      ],
      CLOAK,
      1.4,
      light,
    );
    painter.endPart(2, 1);
    painter.stroke(
      [
        [x - side * 2.4, chest.y - 2.6],
        [x + side * 1.6, chest.y - 2.8],
        [x + side * 4.2, chest.y - 1.1],
      ],
      0.4,
      0.3,
      SILVER,
      () => 0.72,
    );
    painter.ellipse(x + side * 1.2, chest.y - 0.6, 0.8, 0.8, SILVER, 0, 0.1).endPart(0, 0);
  }
}
/** Ngọc giản phát sáng trên tay. */
function drawJadeSlip({ painter, joints, progress }: PersonScene) {
  const { x, y } = joints.hand;
  painter.plate([x - 0.4, y - 5.4, x + 2, y - 5.8, x + 2.6, y + 1.2, x + 0.2, y + 1.6], JADE, 0.8, 0.06).endPart(2, 1);
  for (const row of [-4, -2.6, -1.2]) {
    painter.dot(x + 0.8, y + row, rgb('#1f6a50')).dot(x + 1.3, y + row - 0.1, rgb('#1f6a50'));
  }
  const rise = (progress * 2) % 1;
  painter.dot(x + 1 + sinTurn(rise) * 1.6, y - 7 - rise * 6, rgb('#c8ffe8', 0.77 * (1 - rise)));
}

const STYLE: PersonStyle = {
  hasLongGown: true,
  isPlain: true,
  head: {
    ...YOUNG_HEAD,
    tailLift: 7,
    backLocks: YOUNG_HEAD.backLocks.map(lock => ({ ...lock, reach: lock.reach * 1.24, offset: lock.offset * 0.8 })),
    // mái rẽ giữa, hai lọn dài ôm mặt
    fringe: [
      {
        path: [
          [0.6, -6.2],
          [-1, -4.4],
          [-2.2, -1.2],
          [-2.5, 2.6],
        ],
        width: 0.8,
        light: 0.46,
      },
      {
        path: [
          [0.8, -6.2],
          [1.4, -4.6],
          [1.2, -3.2],
          [0.4, -2],
        ],
        width: 0.7,
        light: 0.42,
      },
      {
        path: [
          [1, -6.2],
          [3.2, -5.2],
          [4.2, -3.8],
          [4.2, -2.4],
        ],
        width: 0.7,
        light: 0.5,
      },
      {
        path: [
          [1.2, -6.2],
          [4, -5.4],
          [5.7, -3],
          [6, 0.4],
          [5.5, 4.4],
        ],
        width: 0.65,
        light: 0.54,
      },
    ],
    sideLock: 9.5,
    hairline: -3,
    // mắt phượng dài, mày thẳng, nét mặt lặng
    eyes: [
      { x: 0, y: -2, rows: ['..KKK.', '.KKKKK', 'KKWDIK', '..WDDI', '..wDBB'] },
      { x: 8, y: -2, rows: ['KK.', 'KKK', 'WDI', 'WDB', 'wB.'] },
      { x: 3, y: 0, rows: ['W'] },
    ],
    brows: [
      { x: 0, y: -4, rows: ['.kKKKk'] },
      { x: 8, y: -4, rows: ['KKk'] },
    ],
    mouth: { x: 5, y: 8, rows: ['.mm.'] },
    marks: [],
    iris: ['#1c2c5c', '#2f5cac', '#84bcf4'],
  },
  behind: drawCloak,
  onBody: scene => {
    drawLapels(scene);
    drawShoulders(scene);
  },
  front: drawJadeSlip,
};

export const langVan: NpcArt = {
  clip: {
    pose: t => breatheIdle(gaze(t), t, 0.6),
    wind: t => [-240 - 110 * sinTurn(t * 2), -70 + 70 * sinTurn(t * 3)],
  },
  greet,
  size: 1.1,
  look: npcLook(
    ramp('#a4b8da', '#e8eff9', '#ffffff'),
    ramp('#141726', '#2a3048', '#54607e'),
    ramp('#345aa8', '#5283d4', '#9cc0f4'),
  ),
  style: STYLE,
};
