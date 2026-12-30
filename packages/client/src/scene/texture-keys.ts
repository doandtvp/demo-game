import type { ElementId, MapId } from '@ctl/shared';
import type { EffectId } from '../art/effects/effect-library';
import type { ParticleName } from '../art/environment/particle-sprites';
import type { PropSpriteName } from '../art/environment/prop-sprites';

/**
 * Tên ảnh trong kho của Phaser. Luôn lấy tên qua các hàm này, đừng tự ghép chuỗi:
 * gõ sai tên hình thì trình kiểm kiểu báo ngay, còn chuỗi sai chỉ hiện ô xanh lúc chơi.
 */
export const sceneryKey = (map: MapId, name: string) => `scenery_${map}_${name}`;
export const isSceneryKey = (key: string) => key.startsWith('scenery_');
export const effectTexture = (effect: EffectId) => `effect_${effect}`;
export const particleTexture = (particle: ParticleName) => `particle_${particle}`;
export const elementTexture = (element: ElementId) => `element_${element}`;
export const propTexture = (prop: PropSpriteName) => `prop_${prop}`;
