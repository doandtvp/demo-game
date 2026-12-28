/** Tùy chọn tự đánh, lưu trong máy người chơi. */
import { SKILL_SLOT_COUNT } from '../content/classes/class-types';

export interface FarmOptions {
  /** Chiêu nào được dùng, theo ô chiêu. */
  skills: boolean[];
  /** Uống đan khi còn dưới bấy nhiêu phần trăm, 0 là không uống. */
  hpThreshold: number;
  mpThreshold: number;
  /** quest: ưu tiên quái nhiệm vụ đang cần. */
  prey: 'all' | 'quest';
  /** Chỉ săn quanh chỗ bật. */
  stayNearby: boolean;
  huntElites: boolean;
  huntLeaders: boolean;
  pickUpDrops: boolean;
  wearBetterItems: boolean;
  dismantleJunk: boolean;
}

export const DEFAULT_FARM_OPTIONS: FarmOptions = {
  skills: Array<boolean>(SKILL_SLOT_COUNT).fill(true),
  hpThreshold: 55,
  mpThreshold: 30,
  prey: 'all',
  stayNearby: false,
  huntElites: true,
  huntLeaders: false,
  pickUpDrops: true,
  wearBetterItems: true,
  dismantleJunk: true,
};

/** Tên cũ của các tùy chọn, trong bản lưu trước 0.5. */
const OLD_NAMES: Partial<Record<keyof FarmOptions, string>> = {
  hpThreshold: 'hp',
  mpThreshold: 'mp',
  prey: 'who',
  stayNearby: 'stay',
  huntElites: 'elite',
  huntLeaders: 'lead',
  pickUpDrops: 'loot',
  wearBetterItems: 'equip',
  dismantleJunk: 'junk',
};

/** Đọc tùy chọn đã lưu, bỏ mọi giá trị lạ. */
export function parseFarmOptions(raw: unknown): FarmOptions {
  const saved = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const read = (name: keyof FarmOptions) => saved[name] ?? saved[OLD_NAMES[name] ?? name];
  const toggle = (
    name: 'stayNearby' | 'huntElites' | 'huntLeaders' | 'pickUpDrops' | 'wearBetterItems' | 'dismantleJunk',
  ) => {
    const value = read(name);
    return typeof value === 'boolean' ? value : DEFAULT_FARM_OPTIONS[name];
  };
  const percent = (name: 'hpThreshold' | 'mpThreshold') => {
    const value = read(name);
    return typeof value === 'number' && value >= 0 && value <= 90 ? Math.round(value) : DEFAULT_FARM_OPTIONS[name];
  };
  const skills = Array.isArray(saved.skills) ? saved.skills : [];
  return {
    skills: DEFAULT_FARM_OPTIONS.skills.map((_, slot) => skills[slot] !== false),
    hpThreshold: percent('hpThreshold'),
    mpThreshold: percent('mpThreshold'),
    prey: read('prey') === 'quest' ? 'quest' : 'all',
    stayNearby: toggle('stayNearby'),
    huntElites: toggle('huntElites'),
    huntLeaders: toggle('huntLeaders'),
    pickUpDrops: toggle('pickUpDrops'),
    wearBetterItems: toggle('wearBetterItems'),
    dismantleJunk: toggle('dismantleJunk'),
  };
}
