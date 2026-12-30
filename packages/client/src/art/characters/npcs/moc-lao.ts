/** Mộc Lão, trưởng thôn: lưng hơi còng, râu dài tới bụng, chống cây gậy còn sống vẫn ra lá. */
import { ramp } from '../../drawing/colors';
import type { Spot } from '../../drawing/curves';
import { sinTurn } from '../../drawing/math';
import { tones } from '../../drawing/tones';
import { YOUNG_HEAD } from '../person/person-style';
import type { PersonScene, PersonStyle } from '../person/person-style';
import { poseTrack } from '../pose';
import type { Pose } from '../pose';
import { breatheIdle, NPC_POSE, npcLook, WHITE_HAIR } from './npc-kit';
import type { NpcArt } from './npc-kit';

const BARK = tones('#3e2a1e', '#7a573a', '#b98e5c');
const LEAF = tones('#1f6a3c', '#54ac4c', '#c0ec84');
const GOURD = tones('#8a5a20', '#d8a048', '#ffe0a0');
const PATCH = tones('#5c3a2c', '#94664a', '#c89c74');

const REST: Partial<Pose> = { upperArm: 0.62, forearm: 0.2, backUpperArm: 1.8, backForearm: 1.4 };
const STROKING: Partial<Pose> = { ...REST, backUpperArm: 0.75, backForearm: -0.45 };
const STROKED: Partial<Pose> = { ...REST, backUpperArm: 0.9, backForearm: 0.3 };

/** Vuốt râu hai lượt, gật gù, rồi gõ nhẹ gậy xuống đất. */
const muse = poseTrack(NPC_POSE, [
  [0, REST],
  [0.22, REST],
  [0.32, { ...STROKING, headY: -0.3 }],
  [0.42, STROKED],
  [0.5, STROKING],
  [0.6, { ...STROKED, headY: 0.5, blink: 1 }],
  [0.68, { ...STROKED, headY: 0.1 }],
  [0.78, REST],
  [0.84, { ...REST, forearm: -0.02 }],
  [0.88, { ...REST, forearm: 0.24 }, 'in'],
  [1, REST],
]);
/** Ngẩng lên nhìn khách, giơ tay chào rồi đứng cười. */
const greet = poseTrack(NPC_POSE, [
  [0, REST],
  [0.2, { ...REST, headY: -0.9, headX: 0.5, backUpperArm: 0.3, backForearm: -1.1, lean: -0.06 }, 'out'],
  [0.4, { ...REST, headY: -0.6, headX: 0.5, backUpperArm: 0.35, backForearm: -0.8, lean: -0.05 }],
  [0.6, { ...REST, headY: -0.9, headX: 0.5, backUpperArm: 0.3, backForearm: -1.1, lean: -0.06 }],
  [0.8, { ...REST, headY: -0.6, headX: 0.5, backUpperArm: 0.35, backForearm: -0.8, lean: -0.05 }],
  [1, { ...REST, headY: -0.9, headX: 0.5, backUpperArm: 0.3, backForearm: -1.1, lean: -0.06 }],
]);
const stoop = (pose: Pose): Pose => ({ ...pose, lean: pose.lean + 0.17, headX: pose.headX + 1 });

/** Cây gậy sần sùi, đầu cong ôm một nhánh lá non. */
function drawStaff({ painter, joints, progress }: PersonScene) {
  const { x, y } = joints.hand;
  const footY = 61.4;
  const crook: Spot[] = [
    [x + 0.2, footY],
    [x - 0.4, (footY + y) / 2],
    [x + 0.7, y - 6],
    [x + 0.3, y - 13],
    [x + 3, y - 17.6],
    [x + 6.6, y - 15.4],
    [x + 5.2, y - 12.8],
  ];
  const knots = (t: number, side: number) => 0.5 + side * 0.26 + Math.sin(t * 34) * 0.08;
  painter.stroke(crook, 1, 0.75, BARK, knots, 0.35).endPart(2, 1);
  painter.ellipse(x + 0.2, y - 8, 1.6, 1.3, BARK).endPart(1, 1);
  const sway = sinTurn(progress * 2) * 0.5;
  for (const [rootX, rootY, tipX, tipY] of [
    [1.2, -15.6, -2.6, -19.6],
    [3.4, -17.6, 3.6, -22.4],
    [6.4, -16, 10.4, -18.2],
  ]) {
    const path: Spot[] = [
      [x + rootX, y + rootY],
      [x + (rootX + tipX) / 2 + sway * 0.4, y + (rootY + tipY) / 2 - 0.6],
      [x + tipX + sway, y + tipY],
    ];
    painter.stroke(path, 0.3, 0.15, LEAF, (_, side) => 0.56 + side * 0.26, 1.15).endPart(1, 0);
  }
  // bàn tay nắm gậy vẽ lại cho đè lên thân gậy
  painter.capsule(x - 1.2, y - 0.4, 1.3, x + 1.1, y + 0.3, 1.2, SKIN_TONES).endPart(1, 1);
}
const SKIN_TONES = tones('#d6a07e', '#f2cfae', '#ffe4cc');

/** Bầu hồ lô đeo hông và miếng vá trên tà áo. */
function drawBelongings({ painter, joints, outfit, progress }: PersonScene) {
  const { hip } = joints;
  painter.plate(
    [hip.x - 3.6, hip.y + 5, hip.x - 0.4, hip.y + 4.6, hip.x - 0.2, hip.y + 7.6, hip.x - 3.4, hip.y + 8],
    PATCH,
    0.8,
  );
  painter.endPart(0, 0);
  const swing = sinTurn(progress * 2, 0.2) * 0.4;
  const gourdX = hip.x - 4.4 + swing;
  painter.stroke(
    [
      [hip.x - 3.4, hip.y],
      [gourdX, hip.y + 2.4],
    ],
    0.25,
    0.25,
    outfit.tassel,
    () => 0.5,
  );
  painter.ellipse(gourdX, hip.y + 6, 2.2, 2.3, GOURD).ellipse(gourdX + 0.1, hip.y + 3.4, 1.4, 1.4, GOURD);
  painter.endPart(2, 1);
}

/** Râu dài từng lọn, ria rủ hai bên, chân mày bạc dài quá đuôi mắt. */
function drawBeard({ painter, joints, outfit, progress }: PersonScene) {
  const { x, y } = joints.head;
  const sway = sinTurn(progress * 2, 0.1) * 0.7;
  const strand = (path: Spot[], width: number, light: number) =>
    painter
      .stroke(path, width, 0.2, outfit.hair, (t, side) => light + side * 0.16 + (t > 0.2 && t < 0.4 ? 0.14 : 0), 0.35)
      .endPart(1, 0);
  for (const [root, tip, length, light] of [
    [-1.2, -0.6, 7.6, 0.36],
    [4.4, 4.2, 7.2, 0.46],
    [0, 0.6, 10.4, 0.44],
    [3.4, 3.2, 10, 0.54],
    [1.6, 2, 13, 0.62],
  ]) {
    strand(
      [
        [x + root, y + 3.4],
        [x + root + 0.3, y + 3.4 + length * 0.5],
        [x + tip + sway, y + 3.4 + length],
      ],
      1.15,
      light,
    );
  }
  for (const side of [-1, 1]) {
    strand(
      [
        [x + 2.7 + side * 0.4, y + 3.3],
        [x + 2.7 + side * 2.6, y + 3.7],
        [x + 2.8 + side * 3.3 + sway * 0.4, y + 7],
      ],
      0.6,
      0.76,
    );
  }
  for (const [root, tip] of [
    [2.7, -0.9],
    [3.9, 6.4],
  ]) {
    strand(
      [
        [x + root, y - 2.5],
        [x + (root + tip) / 2, y - 3.3],
        [x + tip, y - 0.9],
      ],
      0.45,
      0.7,
    );
  }
}

const STYLE: PersonStyle = {
  isPlain: true,
  head: {
    ...YOUNG_HEAD,
    // tóc thưa, trán cao, chỉ còn búi nhỏ cài que gỗ
    fringe: [
      {
        path: [
          [-1.6, -4.4],
          [-2.8, -1.6],
          [-3, 1],
          [-2.6, 3.4],
        ],
        width: 0.9,
        light: 0.5,
      },
    ],
    backLocks: [
      { offset: -1.4, reach: 0.5, light: 0.3 },
      { offset: 0.6, reach: 0.56, light: 0.44 },
    ],
    sideLock: 5,
    hairline: -4.3,
    topknot: 'pin',
    hasRibbons: false,
    // mắt cười híp lại
    eyes: [
      { x: 1, y: 0, rows: ['.KKK.', 'K...K'] },
      { x: 8, y: 0, rows: ['.K.', 'K.K'] },
    ],
    brows: [],
    tenseBrows: [],
    marks: [
      { x: 2, y: -7, rows: ['sssss'] },
      { x: 3, y: -9, rows: ['ssss'] },
      { x: -1, y: 1, rows: ['s', '.', 's'] },
      ...YOUNG_HEAD.marks,
    ],
  },
  onBody: drawBelongings,
  onHead: drawBeard,
  front: drawStaff,
};

export const mocLao: NpcArt = {
  clip: { pose: t => stoop(breatheIdle(muse(t), t)) },
  greet: t => stoop(greet(t)),
  look: npcLook(ramp('#4c3f2f', '#7a664a', '#ae9670'), WHITE_HAIR, ramp('#2f5540', '#45765a', '#6fa684')),
  style: STYLE,
};
