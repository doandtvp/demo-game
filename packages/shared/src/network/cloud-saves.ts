/** Nhân vật chơi một mình gửi thêm một bản lên mạng: gói tin, mã riêng, và chọn bản nào khi chơi trên nhiều máy. */
import type { Character } from '../core/types';

/** Không có I, L, O, U để chép tay khỏi nhầm. */
export const SAVE_CODE_LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const SAVE_CODE_LENGTH = 12;
const LETTERS_PER_GROUP = 4;

/** Bản đang có trên mạng. */
export interface CloudSave {
  character: Character;
  /** Tăng sau mỗi lần lưu, máy nào lưu cũng vậy. */
  revision: number;
  /** Máy đã gửi bản này. */
  writer: string;
  /** Bản cuối cùng nhận từ mỗi máy. */
  lastRevisions: Record<string, number>;
  savedAt: number;
}
export interface UploadSaveRequest {
  device: string;
  revision: number;
  /** Bản trên mạng mà bản này chơi tiếp từ đó. */
  base: number;
  character: Character;
}

/** Một máy nhớ gì về bản trên mạng của một nhân vật. */
export interface SaveLink {
  code: string;
  /** Bản cuối máy này đã gửi hoặc lấy về. Gửi lúc đóng trang thì không kịp biết có tới nơi hay không. */
  revision: number;
  /** Bản cuối biết chắc đang có trên mạng. */
  base: number;
  /** Đã chơi thêm từ lần gửi cuối. */
  isDirty: boolean;
}

/** Đọc mã người chơi gõ: bỏ dấu cách, gạch nối, chữ thường và những chữ dễ nhầm. Sai dạng thì trả về null. */
export function parseSaveCode(text: string): string | null {
  const code = text.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  const isValid = code.length === SAVE_CODE_LENGTH && [...code].every(letter => SAVE_CODE_LETTERS.includes(letter));
  return isValid ? code : null;
}
export const formatSaveCode = (code: string) =>
  code.match(new RegExp(`.{1,${LETTERS_PER_GROUP}}`, 'g'))?.join('-') ?? '';

/**
 * Vào chơi thì dùng bản nào: ở máy này, trên mạng, hay phải hỏi vì hai máy đã chơi rẽ nhau.
 * Chỉ hỏi khi chọn bên nào cũng mất một đoạn đã chơi.
 */
export function chooseSave(link: SaveLink, device: string, cloud: CloudSave): 'local' | 'cloud' | 'ask' {
  const isCloudFromHere = cloud.writer === device || cloud.revision === link.base;
  if (isCloudFromHere) return 'local';
  const hasCloudEverythingHere = link.revision === link.base || cloud.lastRevisions[device] === link.revision;
  return hasCloudEverythingHere && !link.isDirty ? 'cloud' : 'ask';
}
