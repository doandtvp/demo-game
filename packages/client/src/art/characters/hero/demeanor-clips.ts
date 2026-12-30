/** Phong thái lúc đứng: thế thủ, mệt lả khi máu cạn, trò lúc rảnh. Và những đoạn nối rất ngắn giữa hai động tác. */
import { sinTurn } from '../../drawing/math';
import { poseTrack } from '../pose';
import type { Pose, PoseClip } from '../pose';
import type { Stance } from './class-moves';
import { guardBreath } from './manners';

const stillWind = (t: number): [number, number] => [-46 - 60 * Math.max(0, sinTurn(t * 2)), 10 * sinTurn(t)];

const guardClip = ({ rest, manner }: Stance): PoseClip => ({
  frameCount: 16,
  duration: 1.2,
  loop: true,
  pose: t => {
    const { y, sway } = guardBreath(t);
    const base = { ...rest, blink: 2, ...manner.guard };
    return {
      ...base,
      y: base.y + y,
      upperArm: base.upperArm + sway,
      weaponAngle: base.weaponAngle + sway,
      backForearm: base.backForearm - sway,
    };
  },
  wind: stillWind,
});
/** Gập người ôm bụng thở dốc, thỉnh thoảng nhăn mặt. */
const wearyClip = ({ rest, manner }: Stance): PoseClip => ({
  frameCount: 20,
  duration: 1.5,
  loop: true,
  pose: t => {
    const breath = sinTurn(t * 2);
    // vũ khí đôi thì không còn tay nào ôm vết thương
    const isPaired = manner.guard.backGrip !== undefined;
    return {
      ...rest,
      lean: 0.42 + breath * 0.05,
      y: 2.4 + breath * 0.7,
      headX: 1.2,
      headY: 1.8 - breath * 0.5,
      upperArm: rest.upperArm + 0.25 + breath * 0.05,
      ...(isPaired ? {} : { backUpperArm: 1.25, backForearm: 0.15 + breath * 0.08 }),
      frontFootX: 5,
      backFootX: -5.4,
      blink: t > 0.3 && t < 0.62 ? 3 : 2,
    };
  },
  wind: stillWind,
});
const flairClip = ({ rest, manner: { flair } }: Stance): PoseClip => {
  const move = poseTrack(rest, flair.keys);
  return {
    frameCount: flair.frameCount,
    duration: flair.duration,
    // vẫn thở trong lúc làm trò, để nối liền với thế đứng
    pose: t => {
      const pose = move(t);
      return { ...pose, y: pose.y + 0.55 + sinTurn(t) * 0.4 };
    },
    wind: stillWind,
  };
};

/** Bật chạy: đạp chân sau, chúi người. */
const startClip = ({ rest, grip, manner: { gait } }: Stance): PoseClip => ({
  frameCount: 4,
  duration: 0.08,
  pose: poseTrack(rest, [
    [0, { lean: gait.lean * 0.4, y: 1.6, backFootX: -5.4 }],
    [
      1,
      {
        ...grip.running(-1),
        ...gait.arms?.(-1),
        lean: gait.lean * 1.1,
        y: 0.8,
        backFootX: -8,
        frontFootX: 6,
        frontFootY: -3,
      },
      'out',
    ],
  ]),
  wind: () => [-420, 0],
});
/** Phanh: hai gót cày xuống đất, thân ngả về sau rồi đứng thẳng lại. */
const brakeClip = ({ rest }: Stance): PoseClip => ({
  frameCount: 6,
  duration: 0.13,
  pose: poseTrack(rest, [
    [0, { lean: -0.26, y: 2, frontFootX: 7.4, backFootX: -3, headX: -0.6 }],
    [0.5, { lean: -0.16, y: 1.8, frontFootX: 6.4, backFootX: -4 }],
    [1, {}],
  ]),
  wind: t => [460 * (1 - t), -60],
});
/** Quay ngoắt lúc đang chạy: chân trước chống, thân còn trôi theo đà cũ. */
const turnClip = ({ rest, manner: { gait } }: Stance): PoseClip => ({
  frameCount: 5,
  duration: 0.1,
  pose: poseTrack(rest, [
    [0, { lean: -0.32, y: 2.6, x: -1.6, frontFootX: 4, backFootX: -8.6, backUpperArm: 0.8, backForearm: 0.4 }],
    [1, { lean: gait.lean * 0.7, y: 1.4, frontFootX: 6.6, frontFootY: -2, backFootX: -6.6 }, 'out'],
  ]),
  wind: t => [620 * (1 - t) - 300 * t, 0],
});
/** Rơi từ cao: khuỵu một gối, tay chống, nhấc đầu lên rồi mới đứng dậy. */
const landHardClip = ({ rest }: Stance): PoseClip => {
  const kneeling: Partial<Pose> = {
    y: 6.4,
    lean: 0.62,
    headX: 1,
    headY: 1.6,
    frontFootX: 7,
    backFootX: -7.4,
    upperArm: 1.9,
    forearm: 1.5,
    backUpperArm: 1.5,
    backForearm: 1.3,
    blink: 2,
  };
  return {
    frameCount: 11,
    duration: 0.36,
    pose: poseTrack(rest, [
      [0, { y: 3, lean: 0.3, frontFootX: 5, backFootX: -5, backUpperArm: 2.9, backForearm: 3 }],
      [0.16, kneeling, 'out'],
      [0.42, { ...kneeling, y: 5.8, headY: 0.6 }],
      [1, {}],
    ]),
    wind: t => [-40, -760 * (1 - t)],
  };
};

export const demeanorClips = (stance: Stance) => ({
  guard: guardClip(stance),
  weary: wearyClip(stance),
  flair: flairClip(stance),
  start: startClip(stance),
  brake: brakeClip(stance),
  turn: turnClip(stance),
  landHard: landHardClip(stance),
});
