import { cultivationTitle } from '../character/character';
import { PRIVATE_MAPS } from '../content/maps/maps';
import type { Character } from '../core/types';
import type { CharacterSummary } from './messages';

/** Dòng của một nhân vật trong danh sách chọn. id là mã trên máy chủ, hoặc số ô lưu khi chơi một mình. */
export const summarizeCharacter = (id: number, character: Character): CharacterSummary => ({
  id,
  name: character.name,
  classId: character.classId,
  level: character.level,
  realm: cultivationTitle(character),
  map: PRIVATE_MAPS[character.map]?.map ?? character.map,
  robeTier: character.equipment.ao?.tier ?? 0,
  weaponTier: character.equipment.vu_khi?.tier ?? 0,
});
