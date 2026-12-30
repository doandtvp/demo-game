/** Kiểu dữ liệu mô tả cách vẽ một loài quái. */
import type { PoseClip } from '../characters/pose';
import type { BodyLook } from '../characters/skeleton';
import type { Painter } from '../drawing/painter';
import type { Raster } from '../drawing/raster';

/**
 * Trạng thái của con quái ở một khung hình. stride là pha bước chân, strideStrength là độ mạnh của bước, breath là nhịp thở,
 * time là thời gian trong đoạn; còn lại là tiến độ 0..1 của từng động tác. isLeader: bản thủ lĩnh, thêm giáp trụ và đổi màu.
 */
export interface MobPose {
  stride: number;
  strideStrength: number;
  breath: number;
  wind: number;
  act: number;
  hurt: number;
  time: number;
  howl: number;
  rush: number;
  tail: number;
  isLeader: boolean;
}

export type MobClip = 'idle' | 'walk' | 'wind' | 'act' | 'hurt' | 'die' | 'rush' | 'howl' | 'tail';

/** Loài vẽ theo cách mới dùng paint. Loài chưa vẽ lại: dáng thú tự vẽ bằng draw, dáng người mượn bộ xương của nhân vật (rig). */
export interface MobArt {
  w: number;
  h: number;
  walkDuration: number;
  dissolveColor?: string;
  paint?: (painter: Painter, pose: MobPose, centerX: number, groundY: number) => void;
  draw?: (raster: Raster, pose: MobPose, centerX: number, groundY: number) => void;
  rig?: (isLeader: boolean, groundY: number) => { look: BodyLook; clips: Partial<Record<MobClip, PoseClip>> };
  /** Chừa thêm chỗ dưới mặt đất: cánh quạt xuống quá chân, cổ cá trồi lên từ dưới nước. */
  below?: number;
  /** Thấp hơn mặt đất từng này điểm ảnh là mặt nước: từ đó trở xuống mờ dần cho tới hết khung. */
  sinksAt?: number;
  scale?: number;
  rushDuration?: number;
  hasHowl?: boolean;
  hasTail?: boolean;
  flies?: boolean;
  /** Lao tới bằng cách phi nước đại, chân quạt mạnh. */
  gallops?: boolean;
  /** Hình nộm: trúng đòn thì lắc qua lắc lại thay vì giật lùi. */
  wobbles?: boolean;
}
