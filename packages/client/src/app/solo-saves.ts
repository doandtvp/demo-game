/** Nhân vật chơi một mình, mỗi ô lưu một người, nằm trong trình duyệt. */
import { MAX_CHARACTERS, migrateCharacter } from '@ctl/shared';
import type { Character } from '@ctl/shared';

export interface SoloSave {
  slot: number;
  character: Character;
}

/** Đừng đổi tên khóa. Ô 1 cũng là chỗ lưu duy nhất của các bản trước, nên người chơi cũ vẫn còn nhân vật. */
const keyOf = (slot: number) => `ctl-save-${slot}`;
const SLOTS = Array.from({ length: MAX_CHARACTERS }, (_, index) => index + 1);

function read(slot: number): SoloSave[] {
  try {
    const text = localStorage.getItem(keyOf(slot));
    return text ? [{ slot, character: migrateCharacter(JSON.parse(text)) }] : [];
  } catch {
    return []; // bản lưu hỏng: không hiện, nhưng cũng không để ai ghi đè lên
  }
}

export const soloSaves = {
  list: (): SoloSave[] => SLOTS.flatMap(read),
  /** Ô trống đầu tiên, null là đã đủ người. */
  freeSlot: () => SLOTS.find(slot => localStorage.getItem(keyOf(slot)) === null) ?? null,
  write({ slot, character }: SoloSave) {
    try {
      localStorage.setItem(keyOf(slot), JSON.stringify(character));
    } catch {
      /* trình duyệt khóa bộ nhớ hoặc đã đầy: chơi tiếp, chỉ là không lưu được */
    }
  },
  remove: (slot: number) => localStorage.removeItem(keyOf(slot)),
};
