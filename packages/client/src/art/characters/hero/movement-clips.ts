/** Động tác đi lại, chung cho mọi đạo tu, chỉ khác cách cầm vũ khí. */
import { lerp, sinTurn, smooth } from '../../drawing/math';
import { poseTrack, runLegs } from '../pose';
import type { Pose, PoseClip } from '../pose';
import type { Stance } from './class-moves';

const idleClip = ({ rest, isSword }: Stance): PoseClip => ({
  frameCount: 24,
  duration: 2.6,
  loop: true,
  pose: t => {
    const b = sinTurn(t);
    return {
      ...rest,
      y: 0.55 + b * 0.55,
      headY: b * 0.35,
      upperArm: rest.upperArm + b * 0.05,
      forearm: rest.forearm + b * 0.07,
      backUpperArm: rest.backUpperArm - b * 0.05,
      weaponAngle: rest.weaponAngle + (isSword ? sinTurn(t, -0.1) * 0.05 : 0),
      blink: t > 0.86 && t < 0.93 ? 1 : 0,
    };
  },
  wind: t => [-46 - 60 * Math.max(0, sinTurn(t * 2)), 10 * sinTurn(t)],
});

const runClip = ({ rest, isSword }: Stance): PoseClip => ({
  frameCount: 18,
  duration: 0.5,
  loop: true,
  pose: t => {
    const s = Math.cos(t * Math.PI * 2);
    return runLegs(
      {
        ...rest,
        lean: 0.36,
        headX: 1,
        upperArm: 2.45 - s * 0.35,
        forearm: isSword ? 2.5 - s * 0.3 : 1.75 - s * 0.4,
        weaponAngle: isSword ? 2.86 + s * 0.09 : 2.3 + s * 0.12,
        backUpperArm: 1.75 + s * 0.95,
        backForearm: 0.75 + s * 0.8,
      },
      t,
    );
  },
  wind: t => [-760, -90 + 110 * sinTurn(t * 2)],
});

const risingPose = (isSword: boolean): Partial<Pose> => ({
  y: -0.5,
  lean: 0.12,
  upperArm: isSword ? 2.5 : 1.9,
  forearm: isSword ? 2.2 : 0.9,
  weaponAngle: isSword ? 2.5 : -1.2,
  backUpperArm: -0.4,
  backForearm: -0.9,
  frontFootX: 3.6,
  frontFootY: -6.5,
  backFootX: -3,
  backFootY: -0.5,
});

function jumpClip({ rest, isSword }: Stance): PoseClip {
  const rising = risingPose(isSword);
  return {
    frameCount: 6,
    duration: 0.28,
    pose: poseTrack(rest, [
      [
        0,
        {
          y: 2.6,
          lean: 0.25,
          upperArm: 2.4,
          forearm: 2.2,
          backUpperArm: 2.3,
          backForearm: 2,
          weaponAngle: isSword ? 2.2 : -1.2,
          frontFootX: 4,
          backFootX: -4,
        },
      ],
      [0.35, { ...rising, frontFootY: -3, backFootX: -5, backFootY: 2.5, y: -1.5 }, 'out'],
      [1, rising],
    ]),
    wind: () => [-120, 500],
  };
}

const fallClip = ({ rest, isSword }: Stance): PoseClip => ({
  frameCount: 10,
  duration: 0.5,
  loop: true,
  pose: t => ({
    ...rest,
    lean: 0.05,
    upperArm: isSword ? 2.7 : 2,
    forearm: (isSword ? 2.9 : 0.5) + sinTurn(t) * 0.1,
    weaponAngle: isSword ? 2.75 + sinTurn(t) * 0.05 : -1.05,
    backUpperArm: 3.5,
    backForearm: 3.9 + sinTurn(t) * 0.16,
    frontFootX: 4 + sinTurn(t) * 0.5,
    frontFootY: -3,
    backFootX: -4,
    backFootY: 0.4 + sinTurn(t, 0.4) * 0.5,
  }),
  wind: t => [-420 + 260 * sinTurn(t), -1050],
});

const landClip = ({ rest }: Stance): PoseClip => ({
  frameCount: 7,
  duration: 0.24,
  pose: poseTrack(rest, [
    [0, { y: 1.5, frontFootX: 4, backFootX: -4.5, backUpperArm: 2.9, backForearm: 3 }],
    [
      0.28,
      {
        y: 4.4,
        lean: 0.36,
        frontFootX: 6,
        backFootX: -5.5,
        upperArm: 2.2,
        forearm: 1.4,
        backUpperArm: 2.6,
        backForearm: 2.2,
      },
      'out',
    ],
    [1, {}],
  ]),
  wind: t => [-40, -500 * (1 - t)],
});

const flipClip = ({ rest, isSword }: Stance): PoseClip => ({
  frameCount: 12,
  duration: 0.36,
  pose: t => {
    const s = smooth(t);
    return {
      ...rest,
      spin: s * 6.283,
      y: -2,
      lean: 0.35,
      headY: 1,
      frontFootX: 4.5,
      frontFootY: lerp(-8, -4, t),
      backFootX: -1.5,
      backFootY: lerp(-7, -1, t),
      upperArm: 1.2,
      forearm: 0.2,
      weaponAngle: isSword ? 2.3 : 1,
      backUpperArm: 1.3,
      backForearm: 0.1,
    };
  },
  wind: () => [-120, -120],
});

const dashClip = ({ rest, isSword }: Stance): PoseClip => ({
  frameCount: 6,
  duration: 0.22,
  pose: poseTrack(rest, [
    [0, { lean: 0.5, y: 2, frontFootX: 5, backFootX: -7 }],
    [
      0.3,
      {
        lean: 0.86,
        y: 3,
        x: 1,
        headX: 1,
        frontFootX: 9,
        frontFootY: -1.5,
        backFootX: -12,
        backFootY: -1,
        upperArm: 2.75,
        forearm: 2.95,
        weaponAngle: 3.0,
        backUpperArm: 2.9,
        backForearm: 3.05,
        blink: 2,
      },
      'out',
    ],
    [
      1,
      {
        lean: 0.7,
        y: 2.4,
        frontFootX: 7,
        frontFootY: -1,
        backFootX: -10,
        upperArm: 2.6,
        forearm: 2.8,
        weaponAngle: isSword ? 2.9 : 2.7,
        backUpperArm: 2.7,
        backForearm: 2.6,
        blink: 2,
      },
    ],
  ]),
  wind: () => [-2400, -100],
});

export const movementClips = (stance: Stance) => ({
  idle: idleClip(stance),
  run: runClip(stance),
  jump: jumpClip(stance),
  fall: fallClip(stance),
  land: landClip(stance),
  flip: flipClip(stance),
  dash: dashClip(stance),
});
