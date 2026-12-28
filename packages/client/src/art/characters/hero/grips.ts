/** Cách cầm vũ khí lúc đi lại, bay, trúng đòn. Vũ khí nào cầm khác hẳn thì thêm một cách cầm mới. */
import { sinTurn } from '../../drawing/math';
import type { Pose } from '../pose';

type ArmPose = Pick<Pose, 'upperArm' | 'forearm' | 'weaponAngle'>;

export interface Grip {
  /** Đứng yên thì đầu vũ khí đung đưa bao nhiêu. */
  idleSway: number;
  /** Tay cầm lúc chạy; swing đi từ -1 tới 1 theo nhịp chân. */
  running: (swing: number) => Pick<Pose, 'forearm' | 'weaponAngle'>;
  /** Góc vũ khí lúc nhún chân sắp nhảy. */
  crouchAngle: number;
  rising: ArmPose;
  falling: (t: number) => ArmPose;
  flipAngle: number;
  dashEndAngle: number;
  hurtAngle: number;
  /** Góc vũ khí khi đã ngã xuống đất. */
  lyingAngle: number;
  flying: ArmPose;
}

/** Kiếm: kéo lưỡi về sau lưng khi chạy và bay. */
export const BLADE_GRIP: Grip = {
  idleSway: 0.05,
  running: swing => ({ forearm: 2.5 - swing * 0.3, weaponAngle: 2.86 + swing * 0.09 }),
  crouchAngle: 2.2,
  rising: { upperArm: 2.5, forearm: 2.2, weaponAngle: 2.5 },
  falling: t => ({ upperArm: 2.7, forearm: 2.9 + sinTurn(t) * 0.1, weaponAngle: 2.75 + sinTurn(t) * 0.05 }),
  flipAngle: 2.3,
  dashEndAngle: 2.9,
  hurtAngle: -0.2,
  lyingAngle: 1.75,
  flying: { upperArm: 2.5, forearm: 2.2, weaponAngle: 2.55 },
};

/** Trượng: dựng đầu trượng lên trời. */
export const STAFF_GRIP: Grip = {
  idleSway: 0,
  running: swing => ({ forearm: 1.75 - swing * 0.4, weaponAngle: 2.3 + swing * 0.12 }),
  crouchAngle: -1.2,
  rising: { upperArm: 1.9, forearm: 0.9, weaponAngle: -1.2 },
  falling: t => ({ upperArm: 2, forearm: 0.5 + sinTurn(t) * 0.1, weaponAngle: -1.05 }),
  flipAngle: 1,
  dashEndAngle: 2.7,
  hurtAngle: -1.2,
  lyingAngle: 1.5,
  flying: { upperArm: 0.9, forearm: 0.1, weaponAngle: -1.35 },
};
