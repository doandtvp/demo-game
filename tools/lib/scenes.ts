import type { Character, DungeonId, MapId } from '@ctl/shared';

/** stand: đứng yên. keys: chạy nhảy tung chiêu. fly: như trên và ngự kiếm. events: phát lần lượt mọi sự kiện. */
export type SceneScript = 'stand' | 'keys' | 'fly' | 'farm' | 'dungeon' | 'tribulation' | 'events';
export interface Scene {
  name: string;
  /** Khóa trong story-saves. */
  save: string;
  place: Partial<Character>;
  script: SceneScript;
  /** Kịch bản dungeon vào nơi này, bỏ trống là bí cảnh. room là phòng tới thẳng, bỏ trống là vào từ đầu. */
  dungeon?: { id: DungeonId; room?: number };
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
  { name: 'da-minh', save: 'anh-q46+', place: at('da_minh', 40, 94), script: 'farm' },
  { name: 'rung-sau', save: 'cung-q48+', place: at('da_minh', 70, 62), script: 'keys' },
  { name: 'xuyen-bao', save: 'phap-q45+', place: {}, script: 'dungeon', dungeon: { id: 'xuyen_bao' } },
  { name: 'giu-den', save: 'cam-q50+', place: {}, script: 'dungeon', dungeon: { id: 'giu_den_bien' } },
  { name: 'ngu-tinh', save: 'kiem-q52+', place: {}, script: 'dungeon', dungeon: { id: 'ngu_tinh', room: 0 } },
  { name: 'tim-ca', save: 'the-q52+', place: {}, script: 'dungeon', dungeon: { id: 'ngu_tinh', room: 1 } },
  { name: 'ga-gay-gia', save: 'phap-q52+', place: {}, script: 'dungeon', dungeon: { id: 'ngu_tinh', room: 2 } },
  { name: 'trum-huyet-phap', save: 'phap-q36+', place: at('co_chien', 225, 30), script: 'keys' },
  { name: 'tram-thien', save: 'anh-q54+', place: at('tram_thien', 56, 24), script: 'farm' },
  { name: 'giao-nhan-hau', save: 'cam-q55+', place: at('tram_thien', 44, 60), script: 'keys' },
  { name: 'trong-ngoc', save: 'the-q57+', place: {}, script: 'dungeon', dungeon: { id: 'ky_uc' } },
  { name: 'ta-su', save: 'cung-q59+', place: {}, script: 'dungeon', dungeon: { id: 'than_lau', room: 0 } },
];
