/** Động tác theo tình trạng: trúng đòn, ngã, ngự kiếm, tĩnh tọa. */
import { sinTurn } from '../../drawing/math';
import { poseTrack } from '../pose';
import type { PoseClip } from '../pose';
import type { Stance } from './class-moves';

const hurtClip = ({ rest, isSword }: Stance): PoseClip => ({
  frameCount: 6,
  duration: 0.28,
  pose: poseTrack(rest, [
    [0, { lean: -0.2, blink: 1 }],
    [
      0.3,
      {
        lean: -0.42,
        x: -2.5,
        headX: -1.4,
        headY: 1,
        frontFootX: 5.5,
        frontFootY: -1.5,
        backFootX: -5,
        upperArm: 0.5,
        forearm: 0.1,
        weaponAngle: isSword ? -0.2 : -1.2,
        backUpperArm: 0.6,
        backForearm: 0.3,
        blink: 1,
      },
      'out',
    ],
    [1, { blink: 1 }],
  ]),
  wind: () => [500, 0],
});

const deadClip = ({ rest, isSword }: Stance): PoseClip => ({
  frameCount: 16,
  duration: 0.75,
  pose: poseTrack(rest, [
    [0, { lean: -0.3, blink: 1 }],
    [
      0.35,
      {
        spin: -0.75,
        y: 1,
        x: -3,
        upperArm: -0.4,
        forearm: -0.8,
        weaponAngle: -0.8,
        backUpperArm: 3.6,
        backForearm: 3.9,
        frontFootX: 5,
        frontFootY: -4,
        backFootX: 0,
        blink: 1,
      },
      'io',
    ],
    [
      0.7,
      {
        spin: -1.5,
        y: 9.4,
        x: -5,
        upperArm: 2.6,
        forearm: 2.9,
        weaponAngle: isSword ? 1.75 : 1.5,
        backUpperArm: 3.4,
        backForearm: 3.7,
        frontFootX: 1.5,
        frontFootY: 0,
        backFootX: -1,
        backFootY: -0.5,
        blink: 1,
      },
      'in',
    ],
    [
      1,
      {
        spin: -1.53,
        y: 9.6,
        x: -5,
        upperArm: 2.7,
        forearm: 3.0,
        weaponAngle: isSword ? 1.75 : 1.5,
        backUpperArm: 3.4,
        backForearm: 3.6,
        frontFootX: 1.5,
        frontFootY: 0.4,
        backFootX: -1,
        backFootY: 0.4,
        blink: 1,
      },
    ],
  ]),
});

const flyClip = ({ rest, isSword }: Stance): PoseClip => ({
  frameCount: 18,
  duration: 1.4,
  loop: true,
  pose: t => ({
    ...rest,
    y: 1.6 + sinTurn(t) * 0.5,
    lean: 0.2,
    frontFootX: 6,
    backFootX: -6,
    upperArm: isSword ? 2.5 : 0.9,
    forearm: isSword ? 2.2 : 0.1,
    weaponAngle: isSword ? 2.55 : -1.35,
    backUpperArm: 2.7,
    backForearm: 2.9 + sinTurn(t) * 0.08,
    weaponShown: 1,
  }),
  wind: t => [-900, -260 + 200 * sinTurn(t * 2) + 90 * sinTurn(t * 3)],
});

const sitClip = ({ rest }: Stance): PoseClip => ({
  frameCount: 24,
  duration: 3.2,
  loop: true,
  pose: t => ({
    ...rest,
    y: 7.6 + sinTurn(t) * 0.4,
    lean: 0,
    headY: 0.4 + sinTurn(t) * 0.3,
    upperArm: 1.25,
    forearm: 0.9,
    backUpperArm: 1.95,
    backForearm: 1.6,
    sit: 1,
    weaponShown: 0,
    blink: 1,
  }),
  wind: t => [-30 + 24 * sinTurn(t), -60 - 40 * sinTurn(t * 2)],
});

export const conditionClips = (stance: Stance) => ({
  hurt: hurtClip(stance),
  dead: deadClip(stance),
  fly: flyClip(stance),
  sit: sitClip(stance),
});
