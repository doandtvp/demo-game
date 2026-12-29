/** Bản lưu trên mạng của nhân vật chơi một mình. Mất mạng thì vẫn chơi bằng bản trong trình duyệt, có mạng lại thì gửi tiếp. */
import { chooseSave, migrateCharacter, SAVE_CODE_LENGTH, SAVE_CODE_LETTERS, SAVE_VERSION } from '@ctl/shared';
import type { Character, CloudSave, SaveLink, UploadSaveRequest } from '@ctl/shared';
import { Api, ApiError } from '../network/api';
import { soloSaves } from './solo-saves';
import type { SoloSave } from './solo-saves';

/** Trang chỉ có chơi một mình (npm run build:solo), không có máy chủ chơi mạng đứng sau. */
export const IS_SOLO_SITE = import.meta.env.MODE === 'solo';

const UPLOAD_INTERVAL_MS = 3 * 60_000;
/** Hỏi bản trên mạng lúc bấm vào chơi: lâu hơn chừng này thì thôi, chơi bản ở máy này. */
const CHECK_TIMEOUT_MS = 4000;
const PATH = '/save';
/** Đừng đổi các tên khóa này, người chơi sẽ mất mã riêng. */
const DEVICE_KEY = 'ctl-device';
const linkKeyOf = (slot: number) => `ctl-cloud-${slot}`;

type UploadState = 'waiting' | 'saved' | 'failed' | 'taken';
interface Playing {
  slot: number;
  character: Character;
  link: SaveLink;
  /** Nội dung ở lần lưu trước, để biết nhân vật có đổi hay không. */
  text: string;
}
/** Kết quả khi so bản ở máy này với bản trên mạng. `cloud` chỉ có khi cần tới. */
type SaveCheck = { choice: 'local' } | { choice: 'cloud' | 'ask'; cloud: CloudSave };

const randomBytes = (count: number) => [...crypto.getRandomValues(new Uint8Array(count))];
const createCode = () =>
  randomBytes(SAVE_CODE_LENGTH)
    .map(byte => SAVE_CODE_LETTERS[byte % SAVE_CODE_LETTERS.length])
    .join('');

function readLink(slot: number): SaveLink | null {
  try {
    return JSON.parse(localStorage.getItem(linkKeyOf(slot)) ?? 'null') as SaveLink | null;
  } catch {
    return null;
  }
}
function write(key: string, text: string) {
  try {
    localStorage.setItem(key, text);
  } catch {
    /* trình duyệt khóa bộ nhớ hoặc đã đầy: chơi tiếp, chỉ là không nhớ được */
  }
}

export class CloudSaves {
  state: UploadState = 'waiting';
  savedAt = 0;
  /** Máy khác vừa lưu nhân vật đang chơi: từ đây máy này thôi gửi, kẻo hai bên đè nhau. */
  onTaken: () => void = () => {};
  private playing: Playing | null = null;
  private sentAt = 0;
  private readonly device: string;

  constructor(private serverUrl: string) {
    this.device =
      localStorage.getItem(DEVICE_KEY) ??
      randomBytes(8)
        .map(byte => byte.toString(16).padStart(2, '0'))
        .join('');
    write(DEVICE_KEY, this.device);
  }

  // ---------- Mã riêng ----------
  /** Mã của nhân vật ở một ô lưu, chưa có thì đặt mới. */
  linkOf(slot: number): SaveLink {
    const link = readLink(slot) ?? { code: createCode(), revision: 0, base: 0, isDirty: true };
    this.remember(slot, link);
    return link;
  }
  /** Còn đoạn chơi chưa chắc đã có trên mạng. */
  hasUnsent(slot: number) {
    const { isDirty, revision, base } = this.linkOf(slot);
    return isDirty || revision !== base;
  }
  private remember(slot: number, link: SaveLink) {
    write(linkKeyOf(slot), JSON.stringify(link));
  }

  /** Lấy nhân vật về bằng mã. Đã có ở máy này rồi thì không lấy thêm bản nữa. */
  async restore(code: string) {
    if (soloSaves.list().some(({ slot }) => readLink(slot)?.code === code)) {
      throw new Error('Nhân vật này đã có ở máy này');
    }
    const cloud = await this.download(code);
    const slot = soloSaves.freeSlot();
    if (slot === null) throw new Error('Đã đủ nhân vật, hãy bỏ bớt một người');
    this.adopt(slot, code, cloud);
  }
  /** Bỏ nhân vật khỏi máy này. Bản trên mạng còn nguyên, có thể đang được chơi ở máy khác. */
  forget(slot: number) {
    this.playing = null;
    localStorage.removeItem(linkKeyOf(slot));
  }

  // ---------- Chọn bản khi vào chơi ----------
  async check({ slot }: SoloSave): Promise<SaveCheck> {
    const link = this.linkOf(slot);
    if (!link.revision) return { choice: 'local' };
    try {
      const cloud = await this.download(link.code, CHECK_TIMEOUT_MS);
      return { choice: chooseSave(link, this.device, cloud), cloud };
    } catch {
      return { choice: 'local' }; // chưa hỏi được thì cứ chơi, lúc gửi sẽ biết có ai chen vào không
    }
  }
  /** Dùng bản trên mạng, thay cho bản ở máy này. */
  adopt(slot: number, code: string, { character, revision }: CloudSave): SoloSave {
    const save = { slot, character };
    soloSaves.write(save);
    this.remember(slot, { code, revision, base: revision, isDirty: false });
    return save;
  }
  /** Dùng bản ở máy này, lần gửi tới sẽ thay bản trên mạng. */
  keepLocal(slot: number, { revision }: CloudSave) {
    const link = this.linkOf(slot);
    this.remember(slot, { ...link, revision: Math.max(link.revision, revision), base: revision, isDirty: true });
  }

  // ---------- Gửi lên ----------
  /** Theo dõi nhân vật sắp chơi. Còn phần chưa gửi thì gửi ngay. */
  follow({ slot, character }: SoloSave) {
    const link = this.linkOf(slot);
    if (this.playing?.slot !== slot) {
      this.state = 'waiting';
    }
    this.playing = { slot, character, link, text: JSON.stringify(character) };
    this.sentAt = Date.now();
    if (link.isDirty) {
      void this.upload();
    }
  }
  /** Gọi mỗi lần trình duyệt lưu nhân vật. */
  onSaved() {
    const { playing } = this;
    if (!playing) return;
    const text = JSON.stringify(playing.character);
    if (text !== playing.text) {
      playing.text = text;
      this.markDirty(playing);
    }
    if (Date.now() - this.sentAt >= UPLOAD_INTERVAL_MS) {
      void this.upload();
    }
  }
  private markDirty({ slot, link }: Playing) {
    if (link.isDirty) return;
    link.isDirty = true;
    this.remember(slot, link);
  }

  /** Gửi phần chưa gửi. Trang có đóng ngay sau đó thì trình duyệt vẫn gửi nốt. */
  async upload() {
    const { playing } = this;
    if (!playing?.link.isDirty || this.state === 'taken') return;
    const { slot, character, link } = playing;
    this.sentAt = Date.now();
    link.revision++;
    link.isDirty = false;
    this.remember(slot, link);
    const { revision, base } = link;
    const request: UploadSaveRequest = { device: this.device, revision, base, character };
    try {
      await this.apiOf(link.code).call('PUT', PATH, request, { keepalive: true });
      link.base = Math.max(link.base, revision);
      this.state = 'saved';
      this.savedAt = Date.now();
    } catch (error) {
      link.isDirty = true;
      const isTaken = error instanceof ApiError && error.status === 409;
      this.state = isTaken ? 'taken' : 'failed';
      if (isTaken) {
        this.onTaken();
      }
    }
    this.remember(slot, link);
  }

  private async download(code: string, timeoutMs?: number): Promise<CloudSave> {
    const cloud = await this.apiOf(code).call<CloudSave>('GET', PATH, undefined, { timeoutMs });
    if (cloud.character.version > SAVE_VERSION) throw new Error('Game vừa có bản mới, hãy tải lại trang');
    return { ...cloud, character: migrateCharacter(cloud.character) };
  }
  private apiOf(code: string) {
    const api = new Api(this.serverUrl);
    api.token = code;
    return api;
  }
}
