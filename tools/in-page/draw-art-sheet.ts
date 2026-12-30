import type { ClassId, Rank } from '@ctl/shared';
import { heroClipAtlas } from '../../packages/client/src/art/characters/hero/hero-atlas';
import type { ClipName } from '../../packages/client/src/art/characters/hero/hero-clips';
import { bakeNpc, NPC_FRAME } from '../../packages/client/src/art/characters/npcs/npc-atlas';
import type { NpcArtKey } from '../../packages/client/src/art/characters/npcs/npc-atlas';
import { bakeNow, drawAtlasFrame } from '../../packages/client/src/art/drawing/atlas';
import type { Atlas } from '../../packages/client/src/art/drawing/atlas';
import { effectAnimation } from '../../packages/client/src/art/effects/effect-library';
import type { EffectId } from '../../packages/client/src/art/effects/effect-library';
import { drawPaintedProps, drawPropSprites } from '../../packages/client/src/art/environment/prop-sprites';
import { mobSheetNow } from '../../packages/client/src/art/mobs/mob-sheets';
import type { ArtMobId } from '../../packages/client/src/art/mobs/mob-table';

const BACKGROUND = '#4a5a66';
/** Mỗi đoạn chỉ bày từng này khung, rải đều từ đầu tới cuối. */
const FRAMES_PER_ROW = 8;
const ROW_WIDTH = 1500;

type DrawFrame = (context: CanvasRenderingContext2D) => void;

function addRow(title: string, w: number, h: number, frames: DrawFrame[]) {
  const scale = Math.max(1, Math.min(4, Math.floor(ROW_WIDTH / (w * frames.length))));
  const label = document.createElement('div');
  label.textContent = title;
  const canvas = document.createElement('canvas');
  canvas.width = w * frames.length * scale;
  canvas.height = h * scale;
  const context = canvas.getContext('2d')!;
  context.imageSmoothingEnabled = false;
  frames.forEach((frame, index) => {
    context.save();
    context.translate(index * w * scale, 0);
    context.scale(scale, scale);
    frame(context);
    context.restore();
    context.strokeStyle = 'rgba(255,255,255,.15)';
    context.strokeRect(index * w * scale, 0, w * scale, h * scale);
  });
  document.body.append(label, canvas);
}

function addAtlasRow(title: string, atlas: Atlas, firstFrame: number, frameCount: number) {
  const shown = Math.min(frameCount, FRAMES_PER_ROW);
  const frames = Array.from({ length: shown }, (_, index): DrawFrame => {
    const frame = firstFrame + Math.round((index * (frameCount - 1)) / Math.max(1, shown - 1));
    return context => drawAtlasFrame(context, atlas, frame, 0, 0);
  });
  addRow(title, atlas.w, atlas.h, frames);
}

/** hero:kiem, hero:the-5: phái và bậc trang bị. */
const HERO_SHOWCASE: ClipName[] = ['idle', 'run', 'atk0', 'atk2', 'cast2', 'flip', 'fly', 'sit'];

const DRAWERS: Record<string, (id: string, rank: Rank) => void> = {
  mob(id, rank) {
    const { atlas, clips } = mobSheetNow(id as ArtMobId, rank);
    for (const [name, { firstFrame, frameCount }] of Object.entries(clips)) {
      addAtlasRow(name, atlas, firstFrame, frameCount);
    }
  },
  hero(id) {
    const [classId, tier = '3'] = id.split('-');
    for (const clip of HERO_SHOWCASE) {
      const atlas = heroClipAtlas({ classId: classId as ClassId, robe: Number(tier), weapon: Number(tier) }, clip);
      addAtlasRow(`${id} ${clip}`, atlas, 0, atlas.frameCount);
    }
  },
  npc(id) {
    addAtlasRow(id, bakeNow(bakeNpc(id as NpcArtKey)), 0, NPC_FRAME.frameCount);
  },
  effect(id) {
    const { atlas, frameCount } = effectAnimation(id as EffectId);
    addAtlasRow(id, atlas, 0, frameCount);
  },
  prop(id) {
    for (const [name, source] of Object.entries({ ...drawPropSprites(), ...drawPaintedProps() })) {
      if (name.startsWith(id)) addRow(name, source.width, source.height, [context => context.drawImage(source, 0, 0)]);
    }
  },
};

/** Thay cả trang bằng các khung hình được hỏi. `items` có dạng loại:mã, ví dụ mob:kiem_ngu. */
export function run(items: string[], rank: Rank) {
  document.body.replaceChildren();
  document.body.style.cssText = `overflow: auto; height: auto; background: ${BACKGROUND}; color: #fff; font: 14px sans-serif`;
  for (const item of items) {
    const [kind, id = ''] = item.split(':');
    const draw = DRAWERS[kind];
    if (!draw) throw new Error(`Không có loại "${kind}", chỉ có ${Object.keys(DRAWERS).join(', ')}`);
    draw(id, rank);
  }
}
