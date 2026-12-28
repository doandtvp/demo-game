import type { ClassId } from '@ctl/shared';
import { mixColor } from '../drawing/colors';
import { Raster } from '../drawing/raster';
import { AXE_SKILL_ICONS } from './axe-skill-icons';
import { BOW_SKILL_ICONS } from './bow-skill-icons';
import { CORE_SKILL_ICONS } from './core-skill-icons';
import { cachedImage } from './image-cache';
import { PASSIVE_SKILL_ICONS } from './passive-skill-icons';
import { ICON_SIZE } from './skill-icon-kit';
import type { IconPainter } from './skill-icon-kit';
import { CRESCENT_SKILL_ICONS } from './crescent-skill-icons';
import { SPELL_SKILL_ICONS } from './spell-skill-icons';
import { SWORD_SKILL_ICONS } from './sword-skill-icons';
import { ZITHER_SKILL_ICONS } from './zither-skill-icons';

/** Theo thứ tự chiêu trong bảng kỹ năng: sáu chiêu bấm, hai tâm pháp, rồi thần thông Kim Đan. */
const SKILL_ICONS: Record<ClassId, IconPainter[]> = {
  kiem: [...SWORD_SKILL_ICONS, ...PASSIVE_SKILL_ICONS.kiem, CORE_SKILL_ICONS.kiem],
  phap: [...SPELL_SKILL_ICONS, ...PASSIVE_SKILL_ICONS.phap, CORE_SKILL_ICONS.phap],
  the: [...AXE_SKILL_ICONS, ...PASSIVE_SKILL_ICONS.the, CORE_SKILL_ICONS.the],
  cung: [...BOW_SKILL_ICONS, ...PASSIVE_SKILL_ICONS.cung, CORE_SKILL_ICONS.cung],
  cam: [...ZITHER_SKILL_ICONS, ...PASSIVE_SKILL_ICONS.cam, CORE_SKILL_ICONS.cam],
  anh: [...CRESCENT_SKILL_ICONS, ...PASSIVE_SKILL_ICONS.anh, CORE_SKILL_ICONS.anh],
};

function drawSkillIcon(classId: ClassId, index: number): HTMLCanvasElement {
  const raster = new Raster(ICON_SIZE, ICON_SIZE);
  SKILL_ICONS[classId][index](raster);
  // tối bốn góc cho hình lọt vào khung ô
  for (let y = 0; y < ICON_SIZE; y++) {
    for (let x = 0; x < ICON_SIZE; x++) {
      const edge = Math.min(x, y, ICON_SIZE - 1 - x, ICON_SIZE - 1 - y);
      const darkness = edge === 0 ? 0.5 : edge === 1 ? 0.22 : 0;
      if (darkness) {
        raster.pixels[y * ICON_SIZE + x] = mixColor(raster.pixels[y * ICON_SIZE + x], 0xff140a10, darkness);
      }
      raster.pixels[y * ICON_SIZE + x] |= 0xff000000;
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = ICON_SIZE;
  canvas
    .getContext('2d')!
    .putImageData(
      new ImageData(new Uint8ClampedArray(raster.pixels.buffer as ArrayBuffer), ICON_SIZE, ICON_SIZE),
      0,
      0,
    );
  return canvas;
}

export const skillIcon = (classId: ClassId, index: number): string =>
  cachedImage(`skill-${classId}-${index}`, () => drawSkillIcon(classId, index));
