/** Mọi sự kiện mà luật chơi báo ra cho giao diện, âm thanh và máy khách. */
import type { MapTheme, Prop } from '../content/maps/map-types';
import type { MotionEvent } from '../core/physics';
import type { Bounty, DungeonId, Item, MapId, MobId, NpcId, Rank } from '../core/types';
import type { TurnInResult } from '../quests/dialogue';
import type { QuestNote } from '../quests/quest-progress';
import type { Drop, Hazard } from '../world/entities';

/** Hình nổ ra tại một điểm. Vùng đỏ nổ thì dùng luôn tên loại vùng đỏ đó. */
export type WorldEffectName =
  | Hazard['kind']
  | 'arrows'
  | 'blink'
  | 'bloom'
  | 'boom'
  | 'chains'
  | 'cleave'
  | 'coreSword'
  | 'crackle'
  | 'crow'
  | 'domain'
  | 'elementBurst'
  | 'field'
  | 'ghostClaw'
  | 'guard'
  | 'hook'
  | 'ice'
  | 'impact'
  | 'lull'
  | 'meteor'
  | 'omen'
  | 'phoenix'
  | 'puff'
  | 'quake'
  | 'reap'
  | 'ripple'
  | 'sanctum'
  | 'shadeStep'
  | 'shadowSwing'
  | 'shatter'
  | 'smoke'
  | 'song'
  | 'soothe'
  | 'strings'
  | 'swords'
  | 'thunder'
  | 'tornado'
  | 'whale';

export type DungeonPhase =
  | { phase: 'enter'; level: number }
  | { phase: 'room'; index: number; name: string }
  | { phase: 'wave' | 'open'; index: number }
  | { phase: 'timeout' | 'exit' }
  | { phase: 'call'; name: string; level: number }
  /** Ngã mấy lần rồi: có người nói thẳng cách thắng. */
  | { phase: 'advice'; speaker: NpcId; text: string }
  /** Ảo ảnh đổi cảnh quanh sân; bỏ trống là trở lại như cũ. */
  | { phase: 'scenery'; theme?: MapTheme }
  | { phase: 'clear'; time: number; exp: number; gold: number; stones: number; items: Item[] };

export type GameEvent =
  | {
      type: 'damage';
      x: number;
      y: number;
      amount: number;
      crit: boolean;
      byPlayer: boolean;
      elemental?: boolean;
      mobId?: number;
    }
  | { type: 'miss'; x: number; y: number; byPlayer: boolean }
  | { type: 'heal'; amount: number; isMp?: boolean }
  | { type: 'motion'; motion: MotionEvent }
  | { type: 'swing'; combo: number }
  | { type: 'cast'; skill: number }
  | { type: 'effect'; effect: WorldEffectName; x: number; y: number; radius?: number; from?: { x: number; y: number } }
  | { type: 'die'; mobId: number; mobType: MobId; x: number; y: number; rank: Rank }
  | { type: 'spawnElite'; name: string }
  | { type: 'spawnLeader'; mobType: MobId; name: string; text: string }
  | ({ type: 'dungeon'; map: DungeonId } & DungeonPhase)
  | { type: 'exp'; amount: number }
  | { type: 'level'; level: number }
  | { type: 'loot'; kind: Drop['kind']; amount: number; item?: Item }
  | { type: 'note'; note: QuestNote }
  | { type: 'talk'; npc: NpcId }
  | { type: 'reward'; result: TurnInResult }
  | { type: 'accept'; questId: string }
  | { type: 'board' }
  | { type: 'altar' }
  | { type: 'secret'; prop: Prop }
  | { type: 'prop'; prop: Prop; text?: string }
  /** Có người vừa bấm một cơ quan, cả khu cùng thấy. */
  | { type: 'device'; prop: Prop }
  | { type: 'bounty'; bounty: Bounty }
  | { type: 'map'; mapId: MapId; firstVisit: boolean }
  | { type: 'locked'; text: string }
  | { type: 'warn'; text: string }
  | { type: 'dead' }
  | { type: 'fall' }
  | { type: 'tribulation'; phase: 'start' | 'wave' | 'win' | 'lose'; wave?: number }
  | { type: 'boss'; cry: 'roar' | 'rage'; mobType: MobId };

/** Một loại sự kiện cụ thể, để bảng xử lý theo loại biết rõ mình nhận được trường nào. */
export type EventOf<Type extends GameEvent['type']> = Extract<GameEvent, { type: Type }>;
