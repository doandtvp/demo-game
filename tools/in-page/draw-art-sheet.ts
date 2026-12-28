import type { Rank } from '@ctl/shared';
import { npcAtlas, NPC_FRAME } from '../../packages/client/src/art/characters/npcs/npc-atlas';
import { frameOrigin } from '../../packages/client/src/art/drawing/atlas';
import type { Atlas } from '../../packages/client/src/art/drawing/atlas';
import { effectAnimation } from '../../packages/client/src/art/effects/effect-library';
import type { EffectId } from '../../packages/client/src/art/effects/effect-library';
import { drawPropSprites } from '../../packages/client/src/art/environment/prop-sprites';
import { mobSheet } from '../../packages/client/src/art/mobs/mob-sheets';
import type { ArtMobId } from '../../packages/client/src/art/mobs/mob-table';

const BACKGROUND = '#4a5a66';
/** Mỗi đoạn chỉ bày từng này khung, rải đều từ đầu tới cuối. */
const FRAMES_PER_ROW = 8;
const ROW_WIDTH = 1500;

function addRow(title: string, frames: { source: CanvasImageSource; x: number; y: number; w: number; h: number }[]) {
  const { w, h } = frames[0];
  const scale = Math.max(1, Math.min(4, Math.floor(ROW_WIDTH / (w * frames.length))));
  const label = document.createElement('div');
  label.textContent = title;
  const canvas = document.createElement('canvas');
  canvas.width = w * frames.length * scale;
  canvas.height = h * scale;
  const context = canvas.getContext('2d')!;
  context.imageSmoothingEnabled = false;
  frames.forEach((frame, index) => {
    context.drawImage(frame.source, frame.x, frame.y, w, h, index * w * scale, 0, w * scale, h * scale);
    context.strokeStyle = 'rgba(255,255,255,.15)';
    context.strokeRect(index * w * scale, 0, w * scale, h * scale);
  });
  document.body.append(label, canvas);
}

function addAtlasRow(title: string, atlas: Atlas, firstFrame: number, frameCount: number) {
  const shown = Math.min(frameCount, FRAMES_PER_ROW);
  addRow(
    title,
    Array.from({ length: shown }, (_, index) => {
      const frame = firstFrame + Math.round((index * (frameCount - 1)) / Math.max(1, shown - 1));
      return { source: atlas.canvas, ...frameOrigin(atlas, frame), w: atlas.w, h: atlas.h };
    }),
  );
}

const DRAWERS: Record<string, (id: string, rank: Rank) => void> = {
  mob(id, rank) {
    const { atlas, clips } = mobSheet(id as ArtMobId, rank)!;
    for (const [name, { firstFrame, frameCount }] of Object.entries(clips)) {
      addAtlasRow(name, atlas, firstFrame, frameCount);
    }
  },
  npc(id) {
    addAtlasRow(id, npcAtlas(id as Parameters<typeof npcAtlas>[0]), 0, NPC_FRAME.frameCount);
  },
  effect(id) {
    const { atlas, frameCount } = effectAnimation(id as EffectId);
    addAtlasRow(id, atlas, 0, frameCount);
  },
  prop(id) {
    for (const [name, source] of Object.entries(drawPropSprites())) {
      if (name.startsWith(id)) addRow(name, [{ source, x: 0, y: 0, w: source.width, h: source.height }]);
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
