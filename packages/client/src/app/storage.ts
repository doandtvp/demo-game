/** Mọi thứ trò chơi nhớ trong trình duyệt, trừ nhân vật (xem solo-saves.ts). Đừng đổi các tên khóa này, người chơi cũ sẽ mất dữ liệu. */
const KEYS = {
  settings: 'ctl-settings',
  farmOptions: 'ctl-farm',
  learnedHints: 'ctl-tips',
  token: 'ctl-token',
  username: 'ctl-user',
} as const;
type StorageKey = keyof typeof KEYS;

export const storage = {
  readText: (key: StorageKey) => localStorage.getItem(KEYS[key]) ?? '',
  writeText: (key: StorageKey, text: string) => localStorage.setItem(KEYS[key], text),
  remove: (key: StorageKey) => localStorage.removeItem(KEYS[key]),

  /** Chưa có hoặc hỏng thì trả về null. */
  readJson<T>(key: StorageKey): T | null {
    try {
      return JSON.parse(localStorage.getItem(KEYS[key]) ?? 'null') as T | null;
    } catch {
      return null;
    }
  },
  writeJson(key: StorageKey, value: unknown) {
    try {
      localStorage.setItem(KEYS[key], JSON.stringify(value));
    } catch {
      /* trình duyệt khóa bộ nhớ hoặc đã đầy: chơi tiếp, chỉ là không lưu được */
    }
  },
};
