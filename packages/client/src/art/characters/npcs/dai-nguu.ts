/** Thiết Đại Ngưu, thợ luyện khí: vai rộng tay trần, tạp dề da cháy sém, nện búa trên đe có lưỡi kiếm đang đỏ. */
import { ramp, rgb } from '../../drawing/colors';
import type { Spot } from '../../drawing/curves';
import { tones } from '../../drawing/tones';
import { YOUNG_HEAD } from '../person/person-style';
import type { PersonScene, PersonStyle } from '../person/person-style';
import { poseTrack } from '../pose';
import type { Pose } from '../pose';
import { NPC_POSE, npcLook } from './npc-kit';
import type { NpcArt } from './npc-kit';

const IRON = tones('#262c3a', '#566074', '#a4b0c4');
const HANDLE = tones('#4a2e1c', '#8a5c38', '#c8965c');
const BRASS = tones('#6c4418', '#c08c3c', '#f4d488');
const APRON = tones('#3a2018', '#70432c', '#a87048');
const BAND = tones('#8a2420', '#d8483c', '#ff9a78');
/** Thép nung: chỗ nguội đỏ sẫm, chỗ nóng vàng trắng. */
const HOT_STEEL = tones('#8c1c10', '#f4742c', '#fff0a8');
const ANVIL = { x: 66, y: 61.4, top: 50.8 };
/** Búa chạm đe ở những lúc này của vòng làm việc. */
const STRIKES = [0.2, 0.44];

const BASE: Pose = { ...NPC_POSE, frontFootX: 5, backFootX: -5, backUpperArm: 1.2, backForearm: 0.35 };
const RAISED: Partial<Pose> = { upperArm: -1.4, forearm: -2.1, lean: -0.14, y: -0.5 };
const STRUCK: Partial<Pose> = { upperArm: 0.75, forearm: 0.35, lean: 0.24, y: 1.6, blink: 2 };
/** Nện hai búa, dừng tay lau mồ hôi, soi lại lưỡi thép. */
const hammer = poseTrack(BASE, [
  [0, { upperArm: 0.9, forearm: 0.4 }],
  [0.12, RAISED],
  [STRIKES[0], STRUCK, 'in'],
  [0.25, { upperArm: 0.5, forearm: 0, lean: 0.18, y: 1 }],
  [0.36, RAISED],
  [STRIKES[1], STRUCK, 'in'],
  [0.5, { upperArm: 0.6, forearm: 0.2, lean: 0.16, y: 1 }],
  [0.62, { upperArm: 1.4, forearm: 0.9, backUpperArm: 0.4, backForearm: -1.4, headY: -0.4 }],
  [0.78, { upperArm: 1.4, forearm: 0.9, backUpperArm: 0.3, backForearm: -1.5, blink: 1 }],
  [0.88, { upperArm: 1.2, forearm: 0.7, lean: 0.14, headX: 1 }],
  [1, { upperArm: 0.9, forearm: 0.4 }],
]);
/** Giơ búa lên chào, ngực ưỡn. */
const RESTING: Partial<Pose> = {
  upperArm: 0.9,
  forearm: -0.35,
  backUpperArm: 1.9,
  backForearm: 0.6,
  lean: -0.08,
  headY: -0.5,
};
const greet = poseTrack(BASE, [
  [0, { upperArm: 0.9, forearm: 0.4 }],
  [0.24, RESTING, 'out'],
  [0.6, { ...RESTING, headY: -0.1, lean: -0.05 }],
  [1, RESTING],
]);

/** Tạp dề da có túi, dây vòng cổ, mép dưới cháy sém. */
function drawApron({ painter, joints, outfit }: PersonScene) {
  const { chest, hip } = joints;
  const lowX = (joints.frontKnee.x + joints.backKnee.x) / 2;
  painter
    .cloth(
      (u, v) => {
        const half = 3 + Math.min(1, v * 3) * 1.7;
        const middle =
          chest.x + 1.4 + (v < 0.5 ? (hip.x - chest.x) * v * 2 : hip.x - chest.x + (lowX - hip.x) * (v - 0.5) * 2);
        return [middle + (u * 2 - 1) * half, chest.y + 0.6 + v * (hip.y + 8.4 - chest.y)];
      },
      (u, v) => 0.4 + u * 0.3 + Math.sin(v * 11 + u * 3) * 0.05 - (v > 0.9 ? 0.26 : 0),
      (u, v) => (v < 0.06 || u < 0.07 || u > 0.93 ? HANDLE : APRON),
      10,
      17,
    )
    .endPart();
  painter.plate(
    [hip.x + 0.4, hip.y + 2.6, hip.x + 4.4, hip.y + 2.4, hip.x + 4.6, hip.y + 5.6, hip.x + 0.8, hip.y + 5.8],
    APRON,
    0.9,
    0.12,
  );
  painter.endPart(1, 1);
  const strap: Spot[] = [
    [chest.x - 1.2, chest.y - 2],
    [chest.x + 0.6, chest.y + 1],
  ];
  painter.stroke(strap, 0.5, 0.5, HANDLE, () => 0.5).endPart(1, 0);
  painter.capsule(hip.x - 5, hip.y - 0.6, 0.9, hip.x + 5, hip.y - 0.8, 0.9, outfit.boot).endPart(1, 0);
}

/** Râu quai nón rậm, khăn đỏ buộc trán, hai đuôi khăn bay sau gáy. */
function drawBeardAndBand({ painter, joints, outfit, soft }: PersonScene) {
  const { x, y } = joints.head;
  for (const [root, tip, length, light] of [
    [-2.6, -2.2, 4.6, 0.3],
    [5.2, 4.8, 4.2, 0.42],
    [-1, -0.8, 6.2, 0.36],
    [4, 3.6, 6.2, 0.46],
    [1.4, 1.6, 7.6, 0.5],
  ]) {
    const path: Spot[] = [
      [x + root, y + 2.4],
      [x + root + 0.2, y + 2.4 + length * 0.55],
      [x + tip, y + 2.4 + length],
    ];
    painter
      .stroke(path, 1.6, 0.3, outfit.hair, (t, side) => light + side * 0.16 + Math.sin(t * 9) * 0.05, 0.4)
      .endPart(1, 0);
  }
  for (const side of [-1, 1]) {
    const path: Spot[] = [
      [x + 2.9, y + 2.9],
      [x + 2.9 + side * 2, y + 2.8],
      [x + 2.9 + side * 3.2, y + 4.6],
    ];
    painter.stroke(path, 0.7, 0.3, outfit.hair, (_, across) => 0.5 + across * 0.2).endPart(1, 0);
  }
  painter
    .stroke(
      [
        [x + 1.5, y + 4.6],
        [x + 4.1, y + 4.6],
      ],
      0.35,
      0.3,
      outfit.skin,
      () => 0.34,
    )
    .endPart(0, 0);
  const band: Spot[] = [
    [x - 6.4, y - 1.8],
    [x - 1.4, y - 4.6],
    [x + 5.8, y - 3.2],
  ];
  const knot = soft.ribbon;
  for (const shift of [0, 1.4]) {
    const tail: Spot[] = [
      [x - 6, y - 1.8],
      [knot[1].x - 1.4, knot[1].y + 4 + shift],
      [knot[2].x - 1.8, knot[2].y + 3.6 + shift * 1.4],
    ];
    painter.stroke(tail, 0.6, 1, BAND, (t, side) => 0.44 + side * 0.2 - t * 0.1).endPart(1, 0);
  }
  painter.stroke(band, 1.15, 1.05, BAND, (t, side) => 0.5 + side * 0.24 + t * 0.12).endPart(2, 0);
  painter.ellipse(x - 6, y - 1.8, 1.1, 1.1, BAND).endPart(1, 0);
}

function drawAnvil({ painter, progress }: PersonScene) {
  const { x, y, top } = ANVIL;
  // khúc gỗ kê đe
  painter.shape(x - 5, y - 4.6, x + 5, y + 0.4, HANDLE, (px, py) => {
    const across = (px - x) / 4.8;
    if (Math.abs(across) > 1 || py > y) return NaN;
    return 0.5 + across * 0.24 + (hashStripe(px) ? -0.12 : 0) + (py < y - 3.8 ? 0.2 : 0);
  });
  painter.endPart(1, 1);
  painter
    .plate([x - 3, y - 4.4, x - 2, top + 4, x + 2.4, top + 4, x + 3.6, y - 4.4], IRON, 1.2)
    .plate(
      [
        x - 9.4,
        top + 0.6,
        x - 4,
        top,
        x + 7.4,
        top,
        x + 7,
        top + 3,
        x + 3,
        top + 4.4,
        x - 3.4,
        top + 4.4,
        x - 5,
        top + 2.6,
      ],
      IRON,
      1.1,
      0.06,
    )
    .endPart(2, 1);
  const sinceStrike = Math.min(...STRIKES.map(strike => (progress >= strike ? progress - strike : 1)));
  const heat = Math.max(0.46, 0.86 - sinceStrike * 1.6);
  const steel: Spot[] = [
    [x - 7.4, top - 0.6],
    [x + 2, top - 0.9],
    [x + 6.4, top - 0.7],
  ];
  painter.stroke(steel, 0.8, 0.4, HOT_STEEL, (t, side) => heat + side * 0.16 - Math.abs(t - 0.4) * 0.3).endPart(1, 0);
  for (const strike of STRIKES) {
    drawSparks(painter, (progress - strike) / 0.13);
  }
}
const hashStripe = (x: number) => Math.floor(x * 0.9) % 3 === 0;
const SPARK_COLORS = ['#fff6c8', '#ffc452', '#f0702c'];
/** Hơi trong để không bị viền mực bao quanh. */
const SPARK_ALPHA = 0.77;
/** Hoa lửa văng khi búa chạm thép, `t` là đã bay bao lâu. */
function drawSparks(painter: PersonScene['painter'], t: number) {
  if (t <= 0 || t >= 1) return;
  for (let i = 0; i < 16; i++) {
    const angle = -Math.PI * (0.06 + (i / 15) * 0.88);
    const reach = 3 + t * (10 + ((i * 7) % 5) * 2.4);
    const color = rgb(SPARK_COLORS[Math.min(2, Math.floor(t * 3))], SPARK_ALPHA);
    const x = ANVIL.x + Math.cos(angle) * reach;
    const y = ANVIL.top - 1.5 + Math.sin(angle) * reach + t * t * 11;
    painter.dot(x, y, color);
    if (t < 0.5) {
      painter
        .dot(x - Math.cos(angle) * 0.6, y - Math.sin(angle) * 0.6, color)
        .dot(x - Math.cos(angle) * 1.2, y - Math.sin(angle) * 1.2, color);
    }
  }
}
/** Búa tạ cán gỗ, đầu sắt hai mặt. */
function drawHammer(scene: PersonScene) {
  const { painter, joints, outfit } = scene;
  drawAnvil(scene);
  const { hand, elbow } = joints;
  const angle = Math.atan2(hand.y - elbow.y, hand.x - elbow.x) - 0.5;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  painter
    .capsule(hand.x - cos * 3, hand.y - sin * 3, 0.85, hand.x + cos * 9, hand.y + sin * 9, 0.85, HANDLE)
    .endPart(2, 1);
  const at = (along: number, aside: number) => [hand.x + cos * along - sin * aside, hand.y + sin * along + cos * aside];
  painter
    .plate(
      [...at(7, -4.4), ...at(11.4, -4.4), ...at(11.8, 0), ...at(11.4, 4.4), ...at(7, 4.4), ...at(6.6, 0)],
      IRON,
      1.5,
    )
    .endPart(2, 1);
  painter.plate([...at(6.8, -1), ...at(11.6, -1), ...at(11.6, 1), ...at(6.8, 1)], BRASS, 0.6).endPart(0, 0);
  painter.ellipse(hand.x, hand.y, 1.9, 1.8, outfit.skin).endPart(1, 1);
}

const STYLE: PersonStyle = {
  arms: { kind: 'bare' },
  isPlain: true,
  head: {
    ...YOUNG_HEAD,
    backLocks: [],
    fringe: [
      {
        path: [
          [-1, -6.4],
          [-3, -7.4],
          [-5, -7.6],
        ],
        width: 0.9,
        light: 0.4,
      },
      {
        path: [
          [1, -6.6],
          [2.4, -8.2],
          [4.4, -8.6],
        ],
        width: 0.9,
        light: 0.46,
      },
      {
        path: [
          [0, -6.6],
          [-0.4, -8.6],
          [0.6, -10],
        ],
        width: 0.9,
        light: 0.42,
      },
    ],
    sideLock: 0,
    hairline: -4,
    topknot: 'none',
    hasRibbons: false,
    eyes: [
      { x: 1, y: 0, rows: ['KKKKK', '.WDI.', '.wDk.'] },
      { x: 8, y: 0, rows: ['KKK', 'WDI', 'wDk'] },
    ],
    brows: [
      { x: 0, y: -3, rows: ['.KKKKK', 'KKKKK.'] },
      { x: 8, y: -3, rows: ['KKKK', 'KKK.'] },
    ],
    tenseBrows: [
      { x: 0, y: -3, rows: ['KKKK..', '.KKKKK'] },
      { x: 8, y: -3, rows: ['.KKK', 'KKK.'] },
    ],
    mouth: { x: 0, y: 0, rows: [] },
    tenseMouth: { x: 0, y: 0, rows: [] },
    marks: [{ x: 0, y: 3, rows: ['s..', '.s.', '..s'] }],
    iris: ['#2a1810', '#5c3420', '#a06c40'],
  },
  onBody: drawApron,
  overHead: drawBeardAndBand,
  front: drawHammer,
};

export const daiNguu: NpcArt = {
  clip: { pose: hammer },
  greet,
  look: npcLook(
    ramp('#5c2e22', '#8a4a36', '#b8694c'),
    ramp('#1e1512', '#3a2a22', '#6a5042'),
    ramp('#2a2220', '#453834', '#66564e'),
    {
      wide: 3,
      skin: ramp('#a86c48', '#d2946a', '#f0bc92'),
      collar: rgb('#5c2e22'),
    },
  ),
  style: STYLE,
};
