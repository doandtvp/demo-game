import { CLASS_IDS, CLASSES, isHeartDemon, MAPS, MOBS, NPCS, SLOTS, TIER_LEVEL } from '@ctl/shared';
import type { ClassId, MobId } from '@ctl/shared';
import { heroClipAtlas } from '../../packages/client/src/art/characters/hero/hero-atlas';
import { HERO_CLIPS } from '../../packages/client/src/art/characters/hero/hero-clips';
import type { ClipName } from '../../packages/client/src/art/characters/hero/hero-clips';
import { bakeTrails } from '../../packages/client/src/art/characters/hero/weapon-trails';
import { drawPortrait, NPC_FRAME, npcArtKey, bakeNpc } from '../../packages/client/src/art/characters/npcs/npc-atlas';
import { atlasFrameCanvas, bakeNow } from '../../packages/client/src/art/drawing/atlas';
import {
  classEffects,
  CORE_EFFECTS,
  effectAnimation,
  LATE_EFFECTS,
} from '../../packages/client/src/art/effects/effect-library';
import { drawHills } from '../../packages/client/src/art/environment/hills';
import { bakeMap } from '../../packages/client/src/art/environment/map-painter';
import { PALETTES } from '../../packages/client/src/art/environment/palettes';
import { drawParticleSprites } from '../../packages/client/src/art/environment/particle-sprites';
import { drawPaintedProps, drawPropSprites } from '../../packages/client/src/art/environment/prop-sprites';
import { drawMist, drawSky } from '../../packages/client/src/art/environment/sky';
import { itemIcon } from '../../packages/client/src/art/icons/item-icon';
import { skillIcon } from '../../packages/client/src/art/icons/skill-icon';
import { mobSheetNow } from '../../packages/client/src/art/mobs/mob-sheets';
import type { ArtMobId } from '../../packages/client/src/art/mobs/mob-table';
import { hashAtlas, hashCanvas, hashText } from './pixel-hash';

type Prints = Record<string, string>;
const TIERS = TIER_LEVEL.map((_, tier) => tier);
const SKILLS = [0, 1, 2, 3, 4, 5, 6, 7];
/** Tâm ma vẽ bằng hình người chơi, bóng trùm cũ mượn hình trùm, đồ giả là đồ vật: không có hình riêng. */
const DRAWN_MOBS = (Object.keys(MOBS) as MobId[]).filter(
  (id): id is ArtMobId => !isHeartDemon({ def: MOBS[id] }) && !MOBS[id].illusion,
);

const hashImage = (image: HTMLCanvasElement | string) =>
  typeof image === 'string' ? hashText(image) : hashCanvas(image);

function printMaps(prints: Prints) {
  for (const map of Object.values(MAPS)) {
    const { back, front, trees } = bakeMap(map);
    prints[`bản đồ ${map.id} sau`] = hashCanvas(back);
    prints[`bản đồ ${map.id} trước`] = hashCanvas(front);
    prints[`bản đồ ${map.id} cây`] = hashText(JSON.stringify(trees));
  }
  for (const theme of Object.keys(PALETTES) as (keyof typeof PALETTES)[]) {
    prints[`trời ${theme}`] = hashCanvas(drawSky(theme));
    prints[`sương ${theme}`] = hashCanvas(drawMist(theme));
    for (const layer of [0, 1, 2] as const) {
      prints[`núi ${theme} lớp ${layer}`] = hashCanvas(drawHills(theme, layer));
    }
  }
}
function printMobs(prints: Prints) {
  for (const id of DRAWN_MOBS) {
    for (const rank of [0, 1, 2] as const) {
      const { atlas, ...clips } = mobSheetNow(id, rank);
      prints[`quái ${id} bậc ${rank}`] = hashAtlas(atlas);
      prints[`quái ${id} bậc ${rank} động tác`] = hashText(JSON.stringify(clips));
    }
  }
}
function printCharacters(prints: Prints) {
  for (const id of Object.keys(NPCS) as (keyof typeof NPCS)[]) {
    const atlas = bakeNow(bakeNpc(id));
    prints[`nhân vật ${id}`] = hashAtlas(atlas);
    prints[`chân dung ${id}`] = hashImage(drawPortrait(atlasFrameCanvas(atlas), NPC_FRAME).toDataURL());
  }
  for (const classId of Object.keys(CLASSES) as ClassId[]) {
    prints[`sư tôn ${classId}`] = hashAtlas(bakeNow(bakeNpc(npcArtKey('su_ton', classId))));
    prints[`vệt binh khí ${classId}`] = hashAtlas(bakeNow(bakeTrails(classId)));
    for (const tier of TIERS) {
      const look = { classId, robe: tier, weapon: tier };
      const clips = Object.keys(HERO_CLIPS[classId]) as ClipName[];
      prints[`người chơi ${classId} bậc ${tier}`] = hashText(
        clips.map(clip => hashAtlas(heroClipAtlas(look, clip))).join(),
      );
      for (const slot of SLOTS) {
        prints[`đồ ${slot} bậc ${tier} ${classId}`] = hashImage(itemIcon({ slot, tier, classId }));
      }
    }
    for (const skill of SKILLS) {
      prints[`chiêu ${classId} ${skill}`] = hashImage(skillIcon(classId, skill));
    }
  }
}
function printEffects(prints: Prints) {
  for (const id of [...CORE_EFFECTS, ...LATE_EFFECTS, ...CLASS_IDS.flatMap(classEffects)]) {
    const { atlas, frameCount, duration, loop, originX, originY } = effectAnimation(id);
    prints[`hiệu ứng ${id}`] = hashAtlas(atlas);
    prints[`hiệu ứng ${id} nhịp`] = [frameCount, duration, loop, originX, originY].join();
  }
  for (const [name, canvas] of Object.entries({ ...drawPropSprites(), ...drawPaintedProps() })) {
    prints[`vật ${name}`] = hashCanvas(canvas);
  }
  for (const [name, canvas] of Object.entries(drawParticleSprites())) {
    prints[`hạt ${name}`] = hashCanvas(canvas);
  }
}

export function run(part: 'maps' | 'mobs' | 'others'): Prints {
  const prints: Prints = {};
  if (part === 'maps') {
    printMaps(prints);
  } else if (part === 'mobs') {
    printMobs(prints);
  } else {
    printCharacters(prints);
    printEffects(prints);
  }
  return prints;
}
