/** Lăng Vân, sứ giả tiên môn: tóc buộc cao, áo trắng khoác lam tung trong gió, kiếm đeo ngang hông. */
import { ramp } from '../../drawing/colors';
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

const CLOAK = tones('#24407c', '#4a78c4', '#a4ccf4');
const SCABBARD = tones('#1c2850', '#40589c', '#98b4e8');

const HANDS_BEHIND: Partial<Pose> = { upperArm: 2.5, forearm: 2.9, backUpperArm: 2.3, backForearm: 2.7, headY: -0.4 };
/** Chắp tay sau lưng nhìn trời; thỉnh thoảng cúi xuống nhìn làng, nhắm mắt nghe gió. */
const gaze = poseTrack({ ...NPC_POSE, lean: -0.05 }, [
  [0, HANDS_BEHIND],
  [0.3, { ...HANDS_BEHIND, headY: -0.9, headX: -0.4, lean: -0.09 }],
  [0.48, { ...HANDS_BEHIND, headY: -0.9, headX: -0.4, lean: -0.09, blink: 1 }],
  [0.62, { ...HANDS_BEHIND, headY: -0.6, lean: -0.06, blink: 1 }],
  [0.74, { ...HANDS_BEHIND, headX: 0.5, headY: 0.2 }],
  [1, HANDS_BEHIND],
]);
/** Chắp tay thi lễ theo lối tiên môn. */
const SALUTING: Partial<Pose> = {
  upperArm: 0.85,
  forearm: -0.5,
  backUpperArm: 0.95,
  backForearm: -0.42,
  lean: 0.12,
  headY: 0.3,
};
const greet = poseTrack({ ...NPC_POSE, lean: -0.05 }, [
  [0, HANDS_BEHIND],
  [0.3, SALUTING, 'out'],
  [0.65, { ...SALUTING, lean: 0.09, headY: 0 }],
  [1, SALUTING],
]);

/** Áo khoác bay sau lưng; kiếm đeo ngang hông, vỏ chìa ra sau, chuôi chìa ra trước. */
function drawCloakAndSword({ painter, joints, soft, progress }: PersonScene) {
  const { chest, hip } = joints;
  const [, , middle, end] = soft.robeTail;
  const flap = sinTurn(progress * 3) * 1.2;
  painter
    .cloth(
      (u, v) => {
        const topX = chest.x - 3.4 + u * 3.4;
        const lowX = Math.min(end.x, middle.x) - 7 + u * 9 + Math.sin(u * 5 + progress * 12.6) * 0.9;
        const bend = Math.sin(v * Math.PI) * (-2.4 + flap * 0.6);
        return [topX + (lowX - topX) * v ** 1.3 + bend, chest.y - 1 + (hip.y + 9 + flap * u - chest.y) * v];
      },
      (u, v) => 0.44 + Math.cos(u * 13 + v * 2) * 0.17 * (0.4 + v) + u * 0.12,
      (_, v) => (v > 0.93 ? SPIRIT_SWORD.guard : CLOAK),
      12,
      22,
    )
    .endPart();
  const angle = 2.78 + flap * 0.02;
  const [tipX, tipY] = [hip.x - 17, hip.y + 6.4 + flap * 0.4];
  const at = (fromTip: number): Spot => [tipX - Math.cos(angle) * fromTip, tipY - Math.sin(angle) * fromTip];
  drawSword(painter, { tipX, tipY, angle, length: 33, width: 1.6 }, SPIRIT_SWORD);
  painter.capsule(tipX, tipY, 1.5, ...at(23), 1.8, SCABBARD).endPart(2, 1);
  for (const [from, to] of [
    [0, 1.6],
    [9, 9.8],
    [21.6, 23],
  ]) {
    painter.capsule(...at(from), 1.75, ...at(to), 1.8, SPIRIT_SWORD.guard);
  }
  painter.endPart(1, 0);
}

const STYLE: PersonStyle = {
  head: {
    ...YOUNG_HEAD,
    tailLift: 7,
    fringe: [
      {
        path: [
          [-0.4, -5.6],
          [-1.8, -3.4],
          [-2.4, 0],
          [-2.2, 3],
        ],
        width: 0.8,
        light: 0.44,
      },
      {
        path: [
          [0.6, -6],
          [3.4, -5.6],
          [5.4, -3.6],
          [6, -0.4],
          [5.4, 3.4],
        ],
        width: 0.75,
        light: 0.5,
      },
      {
        path: [
          [0, -6],
          [1.6, -4.8],
          [2.6, -3.8],
          [3, -2.8],
        ],
        width: 0.6,
        light: 0.42,
      },
    ],
    sideLock: 8,
    hairline: -3.4,
    // mắt dài, mày kiếm
    eyes: [
      { x: 1, y: -1, rows: ['KKKKK', 'KWDIK', '.wDB.', '..k..'] },
      { x: 8, y: -1, rows: ['KKK', 'WDI', 'wB.', 'k..'] },
      { x: 3, y: 0, rows: ['W'] },
    ],
    brows: [
      { x: 0, y: -4, rows: ['..KKK', 'KKK..'] },
      { x: 8, y: -4, rows: ['KKK'] },
    ],
    mouth: { x: 5, y: 8, rows: ['.mm.'] },
    marks: [],
    iris: ['#1c2c5c', '#2f5cac', '#84bcf4'],
  },
  behind: drawCloakAndSword,
};

export const langVan: NpcArt = {
  clip: {
    pose: t => breatheIdle(gaze(t), t, 0.7),
    wind: t => [-300 - 130 * sinTurn(t * 2), -90 + 90 * sinTurn(t * 3)],
  },
  greet,
  look: npcLook(
    ramp('#a4b8da', '#e8eff9', '#ffffff'),
    ramp('#141726', '#2a3048', '#54607e'),
    ramp('#345aa8', '#5283d4', '#9cc0f4'),
  ),
  style: STYLE,
};
