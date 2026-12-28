import type { Character, MapId } from '@ctl/shared';

/** stand: đứng yên. keys: chạy nhảy tung chiêu. fly: như trên và ngự kiếm. events: phát lần lượt mọi sự kiện. */
export type SceneScript = 'stand' | 'keys' | 'fly' | 'farm' | 'dungeon' | 'tribulation' | 'events';
export interface Scene {
  name: string;
  /** Khóa trong story-saves. */
  save: string;
  place: Partial<Character>;
  script: SceneScript;
}
const at = (map: MapId, x: number, y: number) => ({ map, x, y });

/** Mỗi vùng đất ít nhất một cảnh, các đạo tu xen kẽ; phái nào cũng có một cảnh đánh và một cảnh sự kiện. */
export const SCENES: Scene[] = [
  { name: 'thanh-van', save: 'kiem-q8+', place: {}, script: 'stand' },
  { name: 'linh-dien', save: 'kiem-q12+', place: at('linh_dien', 60, 30), script: 'farm' },
  { name: 'truc-lam', save: 'kiem-q17', place: at('truc_lam', 60, 30), script: 'keys' },
  { name: 'hac-phong', save: 'phap-q17', place: at('hac_phong', 60, 30), script: 'farm' },
  { name: 'van-hai', save: 'phap-q24', place: at('van_hai', 12, 46), script: 'fly' },
  { name: 'huyet-lam', save: 'phap-q30', place: at('huyet_lam', 60, 30), script: 'farm' },
  { name: 'co-chien', save: 'kiem-end', place: at('co_chien', 100, 30), script: 'farm' },
  { name: 'tien-mon', save: 'kiem-end', place: at('tien_mon', 40, 30), script: 'keys' },
  { name: 'bi-canh', save: 'kiem-end', place: at('tien_mon', 61, 32), script: 'dungeon' },
  { name: 'do-kiep', save: 'phap-q18+', place: at('truc_lam', 146, 8), script: 'tribulation' },
  { name: 'su-kien-kiem', save: 'kiem-end', place: at('huyet_lam', 40, 30), script: 'events' },
  { name: 'su-kien-phap', save: 'phap-end', place: at('van_hai', 12, 46), script: 'events' },
  { name: 'the-tu', save: 'the-end', place: at('huyet_lam', 60, 30), script: 'keys' },
  { name: 'cung-tu', save: 'cung-end', place: at('van_hai', 12, 46), script: 'fly' },
  { name: 'cam-tu', save: 'cam-end', place: at('hac_phong', 60, 30), script: 'keys' },
  { name: 'anh-tu', save: 'anh-end', place: at('truc_lam', 60, 30), script: 'keys' },
  { name: 'su-kien-the', save: 'the-end', place: at('linh_dien', 60, 30), script: 'events' },
  { name: 'su-kien-cung', save: 'cung-end', place: at('truc_lam', 60, 30), script: 'events' },
  { name: 'su-kien-cam', save: 'cam-end', place: at('huyet_lam', 40, 30), script: 'events' },
  { name: 'su-kien-anh', save: 'anh-end', place: at('hac_phong', 60, 30), script: 'events' },
  { name: 'vong-hai', save: 'cam-q39+', place: at('vong_hai', 70, 28), script: 'stand' },
  { name: 'toai-tinh', save: 'kiem-q43+', place: at('toai_tinh', 60, 44), script: 'farm' },
  { name: 'bien-sau', save: 'cung-q43+', place: at('toai_tinh', 124, 21), script: 'fly' },
  { name: 'hai-kiep', save: 'the-q42+', place: at('toai_tinh', 95, 40), script: 'tribulation' },
  { name: 'trum-huyet-phap', save: 'phap-q36+', place: at('co_chien', 225, 30), script: 'keys' },
];
