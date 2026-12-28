/** Cách cầm vũ khí lúc đi lại, bay, trúng đòn. Vũ khí nào cầm khác hẳn thì thêm một cách cầm mới. */
import { sinTurn } from '../../drawing/math';
import type { Pose } from '../pose';

/** Tay sau thường vung tự do; vũ khí đôi thì phải ghi rõ. */
type FreeArm = Partial<Pick<Pose, 'pull' | 'backUpperArm' | 'backForearm' | 'backGrip'>>;
type ArmPose = Pick<Pose, 'upperArm' | 'forearm' | 'weaponAngle'> & FreeArm;

export interface Grip {
  /** Đứng yên thì đầu vũ khí đung đưa bao nhiêu. */
  idleSway: number;
  /** Tay cầm lúc chạy; swing đi từ -1 tới 1 theo nhịp chân. Không ghi bắp tay thì tay vung theo nhịp. */
  running: (swing: number) => Pick<Pose, 'forearm' | 'weaponAngle'> & Partial<Pick<Pose, 'upperArm'>> & FreeArm;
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

/** Rìu: vác trên vai, cán ngang gáy. */
export const SHOULDER_GRIP: Grip = {
  idleSway: 0.03,
  running: swing => ({ upperArm: 1.85 - swing * 0.08, forearm: -0.8, weaponAngle: -2.86 + swing * 0.07 }),
  crouchAngle: -2.6,
  rising: { upperArm: 1.8, forearm: -0.9, weaponAngle: -2.8 },
  falling: t => ({ upperArm: 1.6, forearm: -1, weaponAngle: -2.7 + sinTurn(t) * 0.06 }),
  flipAngle: 2.6,
  dashEndAngle: 2.9,
  hurtAngle: 0.7,
  lyingAngle: 1.5,
  flying: { upperArm: 1.85, forearm: -0.85, weaponAngle: -2.9 },
};

/** Song nguyệt nha: hai lưỡi dính liền nắm tay nên hướng theo cẳng tay, chạy thì vung trước sau theo nhịp chân. */
export const CRESCENT_GRIP: Grip = {
  idleSway: 0.05,
  running: swing => ({
    upperArm: 1.7 + swing * 0.75,
    forearm: 1.2 + swing,
    weaponAngle: 1.2 + swing,
    backUpperArm: 1.9 - swing * 0.9,
    backForearm: 1.6 - swing * 1.2,
    backGrip: 0,
  }),
  crouchAngle: 2.2,
  rising: { upperArm: 1.9, forearm: 1.6, weaponAngle: 1.6, backUpperArm: 2.8, backForearm: 3.0, backGrip: 0 },
  falling: t => ({
    upperArm: 0.4,
    forearm: -0.2 + sinTurn(t) * 0.08,
    weaponAngle: -0.2 + sinTurn(t) * 0.08,
    backUpperArm: 3.2,
    backForearm: 3.6 + sinTurn(t) * 0.12,
    backGrip: 0,
  }),
  flipAngle: 0.4,
  dashEndAngle: 2.9,
  hurtAngle: 0.1,
  lyingAngle: 0.1,
  flying: { upperArm: 1.5, forearm: 1.2, weaponAngle: 1.2 },
};

/** Cung: lúc nào cũng chìa ra trước người để thấy cả cánh cung lẫn dây. */
export const BOW_GRIP: Grip = {
  idleSway: 0.04,
  running: swing => ({ upperArm: 0.8 - swing * 0.12, forearm: 0.1 - swing * 0.1, weaponAngle: 0.42 + swing * 0.06 }),
  crouchAngle: 0.5,
  rising: { upperArm: 0.7, forearm: 0.2, weaponAngle: 0.25 },
  falling: t => ({ upperArm: 0.5, forearm: 0.1, weaponAngle: 0.35 + sinTurn(t) * 0.05 }),
  flipAngle: 0.6,
  dashEndAngle: 1.4,
  hurtAngle: 0.9,
  lyingAngle: 1.5,
  flying: { upperArm: 0.7, forearm: 0, weaponAngle: 0.38 },
};

/** Đàn: đứng thì đặt ngang tay sau, di chuyển thì tay trước cắp ngang hông, đuôi đàn chĩa về sau. */
export const ZITHER_GRIP: Grip = {
  idleSway: 0.03,
  running: swing => ({
    pull: 0,
    upperArm: 2.2 - swing * 0.1,
    forearm: 1.5 - swing * 0.15,
    weaponAngle: 2.95 + swing * 0.06,
  }),
  crouchAngle: -0.2,
  rising: { pull: 0, upperArm: 2.2, forearm: 1.6, weaponAngle: 2.7 },
  falling: t => ({ pull: 0, upperArm: 2.3, forearm: 1.8 + sinTurn(t) * 0.1, weaponAngle: 2.85 + sinTurn(t) * 0.05 }),
  flipAngle: 0.3,
  dashEndAngle: 2.9,
  hurtAngle: 0.35,
  lyingAngle: 1.5,
  flying: { pull: 0, upperArm: 2.2, forearm: 1.6, weaponAngle: 2.9 },
};
