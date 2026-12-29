/** Phần chạy trên Cloudflare của bản chỉ chơi một mình: giữ nhân vật theo mã riêng. Trang web do Cloudflare tự phát. */
import { parseSaveCode } from '@ctl/shared';
import type { UploadSaveRequest } from '@ctl/shared';
import { SaveStore } from './save-store';
import type { SqlDatabase } from './save-store';

/** Nhân vật đầy túi, đầy kho nặng chừng 15 nghìn chữ. */
const MAX_BODY_LENGTH = 48_000;
const MAX_REVISION = 1e9;
const DEVICE_PATTERN = /^[0-9a-f]{16}$/;

interface Environment {
  DB: SqlDatabase;
}

const reply = (content: unknown, status = 200) =>
  Response.json(content, { status, headers: { 'cache-control': 'no-store' } });
const refuse = (error: string, status: number) => reply({ error }, status);

const isCount = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) >= 0 && (value as number) <= MAX_REVISION;

/** Kiểm gói gửi lên. Nhân vật chỉ người có mã mới đọc lại, nên chỉ cần đúng là một nhân vật. */
function parseUpload(text: string): UploadSaveRequest | null {
  let body: Partial<UploadSaveRequest> | null;
  try {
    body = JSON.parse(text) as Partial<UploadSaveRequest> | null;
  } catch {
    return null;
  }
  const { device, revision, base, character } = body ?? {};
  if (typeof device !== 'string' || !DEVICE_PATTERN.test(device)) return null;
  if (!isCount(revision) || !isCount(base) || base >= revision) return null;
  const isCharacter =
    typeof character?.name === 'string' && typeof character.classId === 'string' && isCount(character.level);
  return isCharacter ? { device, revision, base, character } : null;
}

async function answer(request: Request, { DB }: Environment): Promise<Response> {
  if (new URL(request.url).pathname !== '/api/save') return refuse('Không có đường dẫn này', 404);
  const code = parseSaveCode(request.headers.get('authorization')?.replace(/^Bearer /, '') ?? '');
  if (!code) return refuse('Mã riêng gồm 12 chữ và số, hãy xem lại', 400);
  const store = new SaveStore(DB);
  if (request.method === 'GET') {
    const save = await store.read(code);
    return save ? reply(save) : refuse('Không có nhân vật nào mang mã này', 404);
  }
  if (request.method !== 'PUT') return refuse('Yêu cầu không hợp lệ', 405);
  const text = await request.text();
  const upload = text.length <= MAX_BODY_LENGTH && parseUpload(text);
  if (!upload) return refuse('Yêu cầu không hợp lệ', 400);
  return (await store.write(code, upload)) ? reply({}) : refuse('Nhân vật này vừa được lưu từ máy khác', 409);
}

export default {
  async fetch(request: Request, environment: Environment): Promise<Response> {
    try {
      return await answer(request, environment);
    } catch (error) {
      console.error('[lưu]', error);
      return refuse('Máy chủ gặp lỗi, thử lại sau', 500);
    }
  },
};
