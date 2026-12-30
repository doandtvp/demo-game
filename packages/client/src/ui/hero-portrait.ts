import type { Character, ClassId, NpcId } from '@ctl/shared';
import { HERO_FRAME, heroStill } from '../art/characters/hero/hero-atlas';
import { drawPortrait, NPC_FRAME, npcArtKey, npcStill } from '../art/characters/npcs/npc-atlas';
import { atlasFrameCanvas } from '../art/drawing/atlas';
import { ART_DENSITY } from '../art/drawing/painter';
import { cachedImage } from '../art/icons/image-cache';

export const robeTierOf = (character: Character) => character.equipment.ao?.tier ?? 0;
export const weaponTierOf = (character: Character) => character.equipment.vu_khi?.tier ?? 0;

/** Khung cắt quanh người đứng, tính bằng đơn vị game; footY là chỗ gót chân. */
const STANDING = { w: 60, h: 56, footY: 52 };

/** Một hình đứng của nhân vật, cắt gọn quanh người. */
export const heroPortrait = (classId: ClassId, robe: number, weapon: number) =>
  cachedImage(`hero-${classId}-${robe}-${weapon}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = STANDING.w * ART_DENSITY;
    canvas.height = STANDING.h * ART_DENSITY;
    canvas
      .getContext('2d')!
      .drawImage(
        heroStill({ classId, robe, weapon }),
        (STANDING.w / 2 - HERO_FRAME.anchorX) * ART_DENSITY,
        (STANDING.footY - HERO_FRAME.anchorY) * ART_DENSITY,
      );
    return canvas;
  });

/** Chân dung người đang nói trong hội thoại. */
export function speakerPortrait(speaker: NpcId | 'me', character: Character) {
  const { classId } = character;
  if (speaker === 'me') {
    const robe = robeTierOf(character);
    return cachedImage(`me-${classId}-${robe}`, () =>
      drawPortrait(heroStill({ classId, robe, weapon: 0 }, false), HERO_FRAME),
    );
  }
  const artKey = npcArtKey(speaker, classId);
  return cachedImage(`npc-${artKey}`, () => drawPortrait(atlasFrameCanvas(npcStill(artKey)), NPC_FRAME));
}
