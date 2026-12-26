import type { Character, ClassId, NpcId } from '@ctl/shared';
import { heroStill } from '../art/characters/hero/hero-atlas';
import { drawPortrait, npcArtKey, npcAtlas } from '../art/characters/npcs/npc-atlas';
import { cachedImage } from '../art/icons/image-cache';

export const robeTierOf = (character: Character) => character.equipment.ao?.tier ?? 0;
export const weaponTierOf = (character: Character) => character.equipment.vu_khi?.tier ?? 0;

/** Một hình đứng của nhân vật, cắt gọn quanh người. */
export const heroPortrait = (classId: ClassId, robe: number, weapon: number) =>
  cachedImage(`hero-${classId}-${robe}-${weapon}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = 60;
    canvas.height = 56;
    canvas.getContext('2d')!.drawImage(heroStill({ classId, robe, weapon }, 'idle', 0.1), -14, -10);
    return canvas;
  });

/** Chân dung người đang nói trong hội thoại. */
export function speakerPortrait(speaker: NpcId | 'me', character: Character) {
  const { classId } = character;
  if (speaker === 'me') {
    const robe = robeTierOf(character);
    return cachedImage(`me-${classId}-${robe}`, () =>
      drawPortrait(heroStill({ classId, robe, weapon: 0 }, 'idle', 0.1, false)),
    );
  }
  const artKey = npcArtKey(speaker, classId);
  return cachedImage(`npc-${artKey}`, () => drawPortrait(npcAtlas(artKey).canvas));
}
