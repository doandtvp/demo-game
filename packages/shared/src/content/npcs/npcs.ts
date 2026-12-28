/** Nhân vật trong truyện: tên, vai và câu nói thường ngày. */
import type { ClassId, NpcId } from '../../core/types';
import { CLASSES } from '../classes/classes';
import { SECTS } from '../sects';
import { LAND_NPCS } from './land-npcs';
import type { NpcInfo } from './npc-types';
import { SEA_NPCS } from './sea-npcs';

/** Những người mở lò luyện khí, xếp theo thứ tự gặp trong truyện. */
export const SMITHS: NpcId[] = ['dai_nguu', 'hoa_lao', 'lo_tam'];

/** Mọi người trừ sư tôn: sư tôn nằm trong bảng tông môn ở sects.ts. */
export const NPCS: Record<Exclude<NpcId, 'su_ton'>, NpcInfo> = { ...LAND_NPCS, ...SEA_NPCS };

/** Sư tôn mỗi tông môn là một người khác nhau, dùng chung mã su_ton. */
export const npcInfo = (id: NpcId, classId: ClassId): NpcInfo =>
  id === 'su_ton' ? SECTS[CLASSES[classId].sect].master : NPCS[id];

/** Mọi người có thể nói chuyện, kể cả sư tôn vốn không nằm trong NPCS. */
export const NPC_IDS = [...Object.keys(NPCS), 'su_ton'] as NpcId[];
