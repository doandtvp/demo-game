/** Nửa dưới của người: chân, ống quần, tà áo, áo thụng, thế ngồi xếp bằng. */
import { curveAt, mixSpots } from '../../drawing/curves';
import type { Spot } from '../../drawing/curves';
import { lerp } from '../../drawing/math';
import { toneColor } from '../../drawing/tones';
import type { PersonFrame } from './person-frame';
import type { SkirtStyle } from './person-style';

const DEFAULT_SKIRT: SkirtStyle = { reach: 0.66 };
/** Tà ngắn hơn mức này thì thấy ống quần. */
const SHOWS_PANTS_BELOW = 0.5;

/** Hoa văn mây thêu ở gấu áo, lệch theo điểm ảnh; dòng trên sáng, dòng dưới tối. */
const CLOUD_STITCHES = [
  [-1, 0],
  [0, -1],
  [1, -1],
  [2, 0],
  [1, 1],
  [-2, 1],
  [0, 1],
];

export function drawLowerBody(frame: PersonFrame) {
  const { pose, style } = frame;
  if (pose.sit) {
    drawCrossedLegs(frame);
    return;
  }
  drawRobeTail(frame);
  if (style.hasLongGown) {
    drawGown(frame);
    return;
  }
  drawLeg(frame, true);
  drawLeg(frame, false);
  drawSkirt(frame, style.skirt ?? DEFAULT_SKIRT);
}

function drawRobeTail({ painter, outfit, soft, wide, onSpine, style }: PersonFrame) {
  const reach = style.skirt?.reach ?? DEFAULT_SKIRT.reach;
  // tà ngắn thì vạt sau cũng ngắn
  const tail = soft.robeTail.slice(1).map(({ x, y }): Spot => [x, y]);
  const shown = reach < SHOWS_PANTS_BELOW ? tail.slice(0, 2) : tail;
  painter
    .stroke(
      [onSpine(1, -1.6), ...shown],
      3 + wide * 0.3,
      2.9,
      outfit.robeBack,
      (t, side) => 0.42 + Math.cos(side * 5) * 0.16 - t * 0.12,
    )
    .endPart();
}
function drawLeg(frame: PersonFrame, isBack: boolean) {
  const { painter, outfit, pose, joints, style, hip } = frame;
  const [knee, foot] = isBack ? [joints.backKnee, joints.backFoot] : [joints.frontKnee, joints.frontFoot];
  const boot = isBack ? outfit.bootBack : outfit.boot;
  const isOnGround = (isBack ? pose.backFootY : pose.frontFootY) > -0.6;
  const toeAngle = isOnGround ? pose.spin + 0.02 : Math.atan2(foot.y - knee.y, foot.x - knee.x) - 1.5;
  const toeX = Math.cos(toeAngle);
  const toeY = Math.sin(toeAngle);
  const onShin = (t: number): Spot => [lerp(knee.x, foot.x, t), lerp(knee.y, foot.y, t)];
  const showsPants = (style.skirt?.reach ?? 1) < SHOWS_PANTS_BELOW;
  if (showsPants) {
    // ống quần phồng, túm lại ở cổ giày
    const pants = isBack ? outfit.pantsBack : outfit.pants;
    const thigh = frame.at(hip[0] + (isBack ? -1 : 1), hip[1] + 0.6);
    painter
      .capsule(...thigh, 3, knee.x, knee.y, 2.6, pants)
      .capsule(knee.x, knee.y, 2.6, ...onShin(0.5), 2.2, pants)
      .endPart();
  } else {
    painter.capsule(...onShin(0.1), 2, foot.x, foot.y, 1.6, isBack ? outfit.socksBack : outfit.socks, -0.12).endPart();
  }
  painter
    .capsule(...onShin(showsPants ? 0.42 : 0.5), 1.9, foot.x, foot.y + 0.1, 1.65, boot)
    .capsule(
      foot.x + toeX * 0.4,
      foot.y + toeY * 0.4 + 0.45,
      1.45,
      foot.x + toeX * 2.7,
      foot.y + toeY * 2.7 + 0.75,
      1.05,
      boot,
    )
    .endPart();
  // đế giày sáng màu
  const sole = toneColor(outfit.lining, isBack ? 1 : 3);
  for (let i = -2; i <= 7; i++) {
    painter.dot(foot.x + toeX * i * 0.5 - toeY * 1.7, foot.y + toeY * i * 0.5 + toeX * 1.75, sole);
  }
  // dải thêu cổ giày
  const [bandX, bandY] = onShin(showsPants ? 0.46 : 0.62);
  const band = toneColor(outfit.gold, isBack ? 1 : 3);
  for (let i = -3; i <= 3; i++) {
    painter.dot(bandX + (i * (foot.y - knee.y)) / 12, bandY - (i * (foot.x - knee.x)) / 12, band);
  }
}
/** Tà áo phủ từ đai lưng xuống, hai mép bám theo hai chân, gấu lượn theo nếp. */
function drawSkirt(frame: PersonFrame, { reach, flare = 1, notch, isPlain }: SkirtStyle) {
  const { painter, outfit, wide, joints, soft } = frame;
  const [frontKnee, backKnee, frontFoot, backFoot] = [
    joints.frontKnee,
    joints.backKnee,
    joints.frontFoot,
    joints.backFoot,
  ].map(joint => frame.toBody(joint));
  const legs = [
    { knee: frontKnee, hem: mixSpots(frontKnee, frontFoot, reach) },
    { knee: backKnee, hem: mixSpots(backKnee, backFoot, reach) },
  ].sort((a, b) => b.hem[0] - a.hem[0]);
  const [ahead, behind] = legs;
  const tailEnd = frame.toBody(soft.robeTail[3]);
  const [hipX, hipY] = frame.hip;
  const leanX = Math.sin(frame.pose.lean);
  const side = 3.55 + wide * 0.4;
  const aboveGround = (x: number, y: number): Spot => [x, Math.min(y, -1.7 + Math.max(0, reach - 0.66) * 2)];
  const front: Spot[] = [
    [hipX + side + leanX, hipY - 0.6],
    [Math.max(ahead.knee[0] + 2.5, hipX + side + 0.2), ahead.knee[1]],
    aboveGround(Math.max(ahead.hem[0] + 2.7 * flare, hipX + 3.4), ahead.hem[1] + 0.6),
  ];
  // tà càng ngắn càng ít bị vạt sau kéo đi
  const drag = Math.min(1, 0.4 + reach);
  const back: Spot[] = [
    [hipX - side + leanX, hipY - 0.6],
    [Math.min(behind.knee[0] - 2.6, hipX - side - 0.3), behind.knee[1]],
    aboveGround(
      Math.min(behind.hem[0] - 2.6 * flare, lerp(behind.hem[0], tailEnd[0], 0.5 * drag) - 2.2 * flare),
      Math.max(behind.hem[1] + 0.4, lerp(behind.hem[1], tailEnd[1], 0.35 * drag)),
    ),
  ];
  const spread = Math.abs(front[2][0] - back[2][0]);
  const foldAngle = (3.2 + spread * 0.06) * Math.PI * 2;
  /** Chỗ hai vạt áo chồng lên nhau. */
  const slit = 0.63;
  let knownV = -1;
  let [backX, backY, frontX, frontY] = [0, 0, 0, 0];
  painter.cloth(
    (u, v) => {
      const cut = notch ? v * (1 - notch(u)) : v;
      // cả hàng dùng chung hai mép áo
      if (cut !== knownV) {
        knownV = cut;
        [backX, backY] = curveAt(back, cut);
        [frontX, frontY] = curveAt(front, cut);
      }
      const wave = cut * cut * (0.55 * Math.cos(u * foldAngle + 0.7) - 0.3);
      const sag = cut * cut * Math.sin(u * Math.PI) * 0.8;
      return frame.at(lerp(backX, frontX, u), Math.min(-0.9, lerp(backY, frontY, u) + wave + sag));
    },
    (u, v) => {
      const fold = Math.cos(u * foldAngle + 0.7 + v * 0.5);
      const sharpFold = Math.sign(fold) * Math.sqrt(Math.abs(fold)) * 0.17 * (0.35 + v * 0.75);
      const crease = u > slit - 0.05 && u < slit ? 0.3 : 0;
      const underBelt = v < 0.12 ? 0.16 : 0;
      return 0.5 + sharpFold + (u - 0.45) * 0.34 - v * 0.05 - crease - underBelt;
    },
    (u, v) => (v > 0.925 || (u > slit && u < slit + 0.055) ? outfit.trim : outfit.robe),
    spread + 3,
    14,
  );
  painter.endPart();
  if (isPlain) return;
  for (const u of [0.12, 0.35, 0.64, 0.87]) {
    const [x, y] = mixSpots(curveAt(back, 0.78), curveAt(front, 0.78), u);
    stitchCloud(frame, frame.at(x, y));
  }
}
/** Áo thụng: từ đai lưng rủ thẳng xuống đất, gấu xòe nhẹ ra sau, nếp dọc dài và đều. */
function drawGown(frame: PersonFrame) {
  const { painter, outfit, soft } = frame;
  const [hipX, hipY] = frame.hip;
  const drift = Math.max(-5, Math.min(1, (frame.toBody(soft.robeTail[3])[0] - hipX + 4) * 0.7));
  const slit = 0.66;
  // chỉ mũi giày ló ra dưới gấu
  for (const x of [-1.6, 3]) {
    painter.capsule(...frame.at(hipX + x, -1.1), 1.2, ...frame.at(hipX + x + 2.2, -1), 0.95, outfit.boot).endPart(1, 1);
  }
  painter.cloth(
    (u, v) => {
      const left = lerp(hipX - 3.4, hipX - 4.4 + drift, v ** 1.5);
      const right = lerp(hipX + 3.4, hipX + 3.9 + drift * 0.15, v);
      const hem = -1.2 + Math.sin(u * Math.PI) * 0.5 + (u < 0.3 ? (0.3 - u) * drift * -0.3 : 0);
      return frame.at(lerp(left, right, u), Math.min(-0.5, lerp(hipY - 0.6, hem, v)));
    },
    (u, v) => {
      const fold = Math.cos(u * 21 + v * 0.9) * 0.15 * (0.4 + v * 0.7);
      const crease = u > slit - 0.04 && u < slit ? 0.26 : 0;
      return 0.54 + fold + (u - 0.45) * 0.3 - crease - (v < 0.08 ? 0.14 : 0);
    },
    (u, v) => (v > 0.94 || (u > slit && u < slit + 0.06) ? outfit.trim : outfit.robe),
    13,
    15,
  );
  painter.endPart();
  for (const u of [0.16, 0.42, 0.82]) {
    stitchCloud(frame, frame.at(lerp(hipX - 5 + drift * 0.8, hipX + 4.4, u), -2.6));
  }
}
function stitchCloud({ painter, outfit }: PersonFrame, [x, y]: Spot) {
  const px = Math.round(x * painter.density);
  const py = Math.round(y * painter.density);
  for (const [dx, dy] of CLOUD_STITCHES) {
    painter.dotPixel(px + dx, py + dy, toneColor(outfit.trim, dy < 0 ? 4 : 2));
  }
}
/** Ngồi xếp bằng: áo xòe thành vòng quanh người, hai đầu gối nhô ra, mũi giày lộ một chút. */
function drawCrossedLegs({ painter, outfit, joints, originY, style }: PersonFrame) {
  const { hip } = joints;
  const groundY = originY - 0.6;
  const showsPants = (style.skirt?.reach ?? 1) < SHOWS_PANTS_BELOW;
  const spread = showsPants ? 8.6 : 11.5;
  painter
    .cloth(
      (u, v) => {
        const angle = Math.PI * (1 - u);
        const reach = spread * (0.45 + 0.55 * v);
        return [hip.x + Math.cos(angle) * reach, lerp(hip.y - 1, groundY, v) - Math.sin(angle) * (1 - v) * 1.2];
      },
      (u, v) => 0.36 + Math.cos(u * 30) * 0.13 * v + (u - 0.5) * 0.2,
      (_, v) => (v > 0.88 ? outfit.trimBack : outfit.robeBack),
      24,
      8,
    )
    .endPart();
  const legs = showsPants ? outfit.pants : outfit.robe;
  painter.capsule(hip.x - 6.4, hip.y + 2.6, 2.7, hip.x + 5, hip.y + 2, 3.1, legs).endPart();
  painter.ellipse(hip.x - 5, hip.y + 4.2, 2.2, 1.4, outfit.boot).endPart();
  painter.capsule(hip.x + 7.4, hip.y + 2.4, 2.6, hip.x - 2, hip.y + 3.4, 2.4, legs).endPart();
}
