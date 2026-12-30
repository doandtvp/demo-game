/** Tay người: tay áo rộng rủ theo trọng lực, tay áo bó quấn cổ tay, hay để trần tới vai. */
import { mixSpots } from '../../drawing/curves';
import type { Spot } from '../../drawing/curves';
import { lerp } from '../../drawing/math';
import type { Point } from '../../drawing/math';
import { toneColor } from '../../drawing/tones';
import type { Tones } from '../../drawing/tones';
import type { PersonFrame } from './person-frame';
import type { ArmStyle } from './person-style';

interface Arm {
  shoulder: Point;
  elbow: Point;
  hand: Point;
  isBack: boolean;
}

export function drawArm(frame: PersonFrame, isBack: boolean) {
  const { joints, style } = frame;
  const arm: Arm = isBack
    ? { shoulder: joints.backShoulder, elbow: joints.backElbow, hand: joints.backHand, isBack }
    : { shoulder: joints.frontShoulder, elbow: joints.elbow, hand: joints.hand, isBack };
  const { kind = 'sleeve', droop = 1, wrap } = style.arms ?? ({} as Partial<ArmStyle>);
  if (kind === 'sleeve') {
    drawSleeve(frame, arm, droop);
  } else if (kind === 'fitted') {
    drawFittedArm(frame, arm, wrap);
  } else {
    drawBareArm(frame, arm, wrap);
  }
}

const along = ({ elbow, hand }: Arm, t: number): Spot => [lerp(elbow.x, hand.x, t), lerp(elbow.y, hand.y, t)];

function drawFist({ painter, outfit }: PersonFrame, { hand, isBack }: Arm, size = 1) {
  painter.ellipse(hand.x, hand.y, 1.9 * size, 1.8 * size, isBack ? outfit.skinBack : outfit.skin).endPart(1, 1);
}
/** Quấn cẳng tay: miếng da có đai, thừng quấn vòng, xích sắt, hay vòng vàng. */
function drawWrap({ painter, outfit }: PersonFrame, arm: Arm, wrap: NonNullable<ArmStyle['wrap']>, radius: number) {
  const material: Tones = { leather: outfit.leather, rope: outfit.rope, chain: outfit.metal, gold: outfit.gold }[wrap];
  const [from, to] = [along(arm, 0.3), along(arm, 0.88)];
  const { elbow, hand } = arm;
  const length = Math.hypot(hand.x - elbow.x, hand.y - elbow.y) || 1;
  const across: Spot = [-(hand.y - elbow.y) / length, (hand.x - elbow.x) / length];
  if (wrap !== 'chain') {
    painter.capsule(...from, radius, ...to, radius * 0.86, material, arm.isBack ? -0.2 : 0).endPart(1, 1);
  }
  // vòng thừng, đai da, mắt xích: những nét chéo cách đều
  const rings = wrap === 'gold' ? [0.34, 0.84] : [0.36, 0.52, 0.68, 0.84];
  for (const t of rings) {
    const [x, y] = along(arm, t);
    const lean = wrap === 'rope' ? 0.5 : 0;
    const ends: [Spot, Spot] = [
      [x - across[0] * radius - across[1] * lean, y - across[1] * radius + across[0] * lean],
      [x + across[0] * radius + across[1] * lean, y + across[1] * radius - across[0] * lean],
    ];
    const ring = wrap === 'leather' ? outfit.gold : material;
    const bright = wrap === 'rope' ? 0.24 : 0.7;
    if (wrap === 'leather' && t > 0.4 && t < 0.8) continue;
    painter.stroke(ends, 0.35, 0.35, ring, side => bright - side * 0.3 - (arm.isBack ? 0.2 : 0));
  }
  painter.endPart(wrap === 'chain' ? 1 : 0, 0);
}
/** Tay trần vạm vỡ: bắp tay phình ở giữa, cẳng tay quấn. */
function drawBareArm(frame: PersonFrame, arm: Arm, wrap: ArmStyle['wrap']) {
  const { painter, outfit } = frame;
  const { shoulder, elbow, hand, isBack } = arm;
  const skin = isBack ? outfit.skinBack : outfit.skin;
  painter
    .capsule(shoulder.x, shoulder.y, 2.9, elbow.x, elbow.y, 2, skin)
    .ellipse(lerp(shoulder.x, elbow.x, 0.5), lerp(shoulder.y, elbow.y, 0.5), 2.8, 2.8, skin)
    .endPart();
  painter.capsule(elbow.x, elbow.y, 2.3, hand.x, hand.y, 1.5, skin).endPart(1, 1);
  if (wrap) {
    drawWrap(frame, arm, wrap, 2.05);
    drawFist(frame, arm, 1.08);
    painter.ellipse(shoulder.x, shoulder.y - 0.3, 3.1, 2.9, skin, 0, 0.04).endPart();
    return;
  }
  const cuff = isBack ? outfit.bootBack : outfit.boot;
  painter.capsule(...along(arm, 0.62), 2, ...along(arm, 0.9), 1.8, cuff).endPart(1, 1);
  drawFist(frame, arm);
  painter.ellipse(shoulder.x - 0.2, shoulder.y - 0.6, 3.3, 2.7, isBack ? outfit.robeBack : outfit.robe).endPart();
}
/** Tay áo bó sát, cẳng tay có quấn. */
function drawFittedArm(frame: PersonFrame, arm: Arm, wrap: ArmStyle['wrap'] = 'leather') {
  const { painter, outfit } = frame;
  const { shoulder, elbow, isBack } = arm;
  const robe = isBack ? outfit.robeBack : outfit.robe;
  drawFist(frame, arm, 0.86);
  painter.capsule(elbow.x, elbow.y, 1.9, ...along(arm, 0.8), 1.4, robe).endPart(1, 1);
  painter.capsule(shoulder.x, shoulder.y, 2.5, elbow.x, elbow.y, 1.9, robe).endPart();
  drawWrap(frame, arm, wrap, 1.75);
}

/** Tay áo rộng: miệng ống rủ theo trọng lực, tay nằm ngang thì rủ nhiều nhất. */
function drawSleeve(frame: PersonFrame, arm: Arm, droopScale: number) {
  const { painter, outfit, wide } = frame;
  const { shoulder, elbow, hand, isBack } = arm;
  const robe = isBack ? outfit.robeBack : outfit.robe;
  const trim = isBack ? outfit.trimBack : outfit.trim;
  const length = Math.hypot(hand.x - elbow.x, hand.y - elbow.y) || 1;
  const alongX = (hand.x - elbow.x) / length;
  const alongY = (hand.y - elbow.y) / length;
  const [cuffX, cuffY] = along(arm, 0.8);
  // pháp tuyến phía dưới của cẳng tay
  const flip = alongX >= 0 ? 1 : -1;
  const normal: Spot = [-alongY * flip, alongX * flip];
  const droop = (2.1 + Math.abs(alongX) * 2.4) * droopScale;
  const fall: Spot = [
    normal[0] * 1.9 - alongX * 0.6 * droopScale,
    Math.min(normal[1] * 1.9 + droop, frame.originY - 1.4 - cuffY),
  ];
  const openingAt = (v: number): Spot => [
    cuffX + lerp(-normal[0] * 1.7, fall[0], v),
    cuffY + lerp(-normal[1] * 1.7, fall[1], v),
  ];
  // lòng ống tay tối, thò ra sau miệng ống
  painter.cloth(
    (u, v) => {
      const [x, y] = openingAt(v);
      return [x + alongX * u * 0.9, y + alongY * u * 0.9];
    },
    () => 0.06,
    robe,
    1,
    5 + droop,
  );
  painter.endPart(1, 0);
  drawHand(frame, arm, alongX, alongY);
  painter.capsule(shoulder.x, shoulder.y, 2.5 + wide * 0.25, elbow.x, elbow.y, 2.15 + wide * 0.1, robe);
  painter.cloth(
    (u, v) => {
      const ease = u * u * (3 - 2 * u);
      const upper: Spot = [lerp(elbow.x, cuffX, u) - normal[0] * 2, lerp(elbow.y, cuffY, u) - normal[1] * 2];
      const lower: Spot = [
        lerp(elbow.x + normal[0] * 2, cuffX + fall[0], u),
        lerp(elbow.y + normal[1] * 2, cuffY + fall[1], ease),
      ];
      return mixSpots(upper, lower, v);
    },
    (u, v) => 0.68 - v * 0.36 + Math.cos(v * 9 + u * 2.6) * 0.2 * (0.35 + u * 0.8) + (alongX > 0 ? u * 0.06 : 0),
    u => (u > 0.84 ? trim : robe),
    6,
    6 + droop,
  );
  painter.endPart();
}
function drawHand({ painter, outfit }: PersonFrame, arm: Arm, alongX: number, alongY: number) {
  const { hand, isBack } = arm;
  const skin = isBack ? outfit.skinBack : outfit.skin;
  painter
    .capsule(...along(arm, 0.7), 1.05, hand.x, hand.y, 1.3, skin)
    .capsule(hand.x, hand.y, 1.4, hand.x + alongX * 0.9, hand.y + alongY * 0.9, 1.2, skin)
    .endPart();
  const crease = toneColor(skin, 1);
  painter
    .dot(hand.x + alongX * 1.3, hand.y + alongY * 1.3 + 0.2, crease)
    .dot(hand.x + alongX * 0.6, hand.y + alongY * 0.6 + 0.9, crease);
}
