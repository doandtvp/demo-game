/** Một loài quái được mô tả bằng những gì. */
import type { ElementId, MobState } from '../../core/types';

export type MobAi =
  | 'walk'
  | 'charge'
  | 'spit'
  | 'fly'
  | 'boss'
  | 'shadow'
  | 'dummy'
  | 'blink'
  | 'leap'
  | 'spin'
  | 'guard'
  | 'bomb'
  | 'cast'
  | 'blood'
  | 'dragon'
  | 'pincer'
  | 'lunge'
  | 'island'
  | 'dust'
  | 'moth'
  | 'fishHead'
  | 'heart'
  | 'rooster';

export interface MobDef {
  name: string;
  level: number;
  element: ElementId;
  ai: MobAi;
  hp: number;
  atk: number;
  def: number;
  speed: number;
  w: number;
  h: number;
  aggroRange: number;
  attackRange: number;
  respawnTime: number;
  hint: string;
  /** Khiên hay mai che một phía: đòn từ phía đó chỉ lọt qua `leak` phần, thủ lĩnh thì `leaderLeak`. */
  shield?: {
    side: 'front' | 'back' | 'all';
    leak: number;
    leaderLeak: number;
    /** Những lúc hở. Bỏ trống là lúc ra đòn và lúc thở; danh sách rỗng là không bao giờ. Hở được thì bị giữ chân cũng hở. */
    openIn?: readonly MobState[];
  };
  /** Trùm: một mình một sân, không bị khống chế, ai góp công cũng có phần riêng. */
  boss?: true;
  /** Trùm đánh nhiều chặng thì mỗi chặng chỉ trả bấy nhiêu phần thưởng. */
  rewardShare?: number;
  /** Đi thành đàn: động một con thì đồng loại trong khoảng này quay lại cả. */
  packRange?: number;
}
