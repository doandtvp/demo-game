/** Phần chung của các NPC: thế đứng, nhịp thở, bộ màu. */
import { ramp, rgb } from '../../drawing/colors';
import type { Ramp } from '../../drawing/colors';
import { sinTurn } from '../../drawing/math';
import type { Raster } from '../../drawing/raster';
import { BASE_POSE } from '../pose';
import type { Pose, PoseClip } from '../pose';
import type { PersonStyle } from '../person/person-style';
import type { BodyLook } from '../skeleton';

export interface NpcArt {
  look: BodyLook;
  clip: Omit<PoseClip, 'frameCount' | 'duration' | 'loop'>;
  /** Người đã vẽ lại bằng bút mới thì có dòng này. */
  style?: PersonStyle;
  /** Cao hơn người thường bao nhiêu lần. */
  size?: number;
  /** Có khách lại gần thì dừng tay chào: từ thế nghỉ đầu vòng tới thế chào, rồi giữ thế ấy. */
  greet?: PoseClip['pose'];
}

export const NPC_POSE: Pose = {
  ...BASE_POSE,
  frontFootX: 3.2,
  backFootX: -3.4,
  upperArm: 1.5,
  forearm: 1.1,
  backUpperArm: 1.75,
  backForearm: 1.4,
};

export const breatheIdle = (pose: Pose, t: number, strength = 1): Pose => ({
  ...pose,
  y: pose.y + 0.5 + sinTurn(t * 2) * 0.45 * strength,
  headY: pose.headY + sinTurn(t * 2) * 0.3 * strength,
  blink: pose.blink || (t > 0.45 && t < 0.475) || (t > 0.93 && t < 0.955) ? 1 : 0,
});

export const npcLook = (robe: Ramp, hair: Ramp, sash: Ramp, overrides: Partial<BodyLook> = {}): BodyLook => ({
  robe,
  hair,
  sash,
  pants: ramp('#3c3548', '#554c66', '#6e6482'),
  skin: ramp('#d6a07e', '#f2cfae', '#ffe4cc'),
  boot: ramp('#2a2028', '#443642', '#5e4c5a'),
  collar: rgb('#f2ead8'),
  eye: rgb('#231a2c'),
  glint: true,
  ...overrides,
});

export const drawBeard = (raster: Raster, x: number, y: number, length: number, sway: number, ramp: Ramp) => {
  raster
    .beginPart()
    .polygon(
      [x - 1.6, y, x + 5, y - 0.4, x + 3.6 + sway * 0.5, y + length * 0.6, x + 1.6 + sway, y + length],
      ramp,
      1.2,
    );
  raster.line(x, y - 1.4, x + 4, y - 1.2, ramp[2]);
};

export const WHITE_HAIR = ramp('#b8b4ac', '#e8e4da', '#ffffff');

export const WOOD = ramp('#5a3e28', '#7e5a3a', '#a87e54');

export const SKIN = ramp('#d6a07e', '#f2cfae', '#ffe4cc');
