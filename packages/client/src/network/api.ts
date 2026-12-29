import type { CharacterSummary, ClassId, CreateCharacterRequest, CredentialsRequest, ElementId } from '@ctl/shared';

const DEFAULT_TIMEOUT_MS = 10_000;

interface CallOptions {
  timeoutMs?: number;
  /** Trang có đóng thì vẫn gửi cho xong. */
  keepalive?: boolean;
}
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
/** Gọi API tài khoản. Không đụng tới trình duyệt để kiểm thử chạy được trong Node. */
export class Api {
  token = '';
  constructor(readonly base: string) {}
  async call<T = Record<string, never>>(
    method: string,
    path: string,
    body?: unknown,
    { timeoutMs = DEFAULT_TIMEOUT_MS, keepalive = false }: CallOptions = {},
  ): Promise<T> {
    let response: Response;
    try {
      response = await fetch(this.base + '/api' + path, {
        method,
        headers: {
          ...(body ? { 'content-type': 'application/json' } : {}),
          ...(this.token ? { authorization: 'Bearer ' + this.token } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(timeoutMs),
        keepalive,
      });
    } catch {
      throw new ApiError('Không nối được tới máy chủ', 0);
    }
    const reply = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
    if (!response.ok || !reply) {
      throw new ApiError(reply?.error ?? 'Máy chủ không trả lời', response.status);
    }
    return reply;
  }
  async authenticate(kind: 'login' | 'register', username: string, password: string) {
    const credentials: CredentialsRequest = { username, password };
    this.token = (await this.call<{ token: string }>('POST', '/' + kind, credentials)).token;
  }
  async listCharacters() {
    return (await this.call<{ characters: CharacterSummary[] }>('GET', '/characters')).characters;
  }
  createCharacter(name: string, classId: ClassId, spiritRoot: ElementId) {
    const request: CreateCharacterRequest = { name, classId, spiritRoot };
    return this.call<{ id: number }>('POST', '/characters', request);
  }
  deleteCharacter(id: number) {
    return this.call('DELETE', '/characters/' + id);
  }
}
