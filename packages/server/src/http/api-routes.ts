import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { PROTOCOL_VERSION } from '@ctl/shared';
import type { Accounts } from '../accounts/accounts';
import type { CharacterStore } from '../characters/character-store';
import type { Hub } from '../hub/hub';
import { UserError } from '../user-error';

/** Bọc một hàm trả lời: kết quả thành JSON, lỗi chuyển cho bộ báo lỗi ở cuối. */
const reply =
  (handle: (request: Request) => Promise<unknown>) => (request: Request, response: Response, next: NextFunction) => {
    handle(request).then(result => response.json(result ?? {}), next);
  };
const tokenOf = (request: Request) => /^Bearer (.+)$/.exec(request.get('authorization') ?? '')?.[1] ?? '';
const ipOf = (request: Request) => request.ip ?? '';

function parseCharacterId(value: unknown): number {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) throw new UserError('Không tìm thấy nhân vật', 404);
  return id;
}

function allowCrossOrigin(request: Request, response: Response, next: NextFunction) {
  response.set({
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'content-type, authorization',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE',
    'Cache-Control': 'no-store',
  });
  if (request.method === 'OPTIONS') {
    response.sendStatus(204);
  } else {
    next();
  }
}

// Express nhận ra bộ báo lỗi nhờ hàm có đủ bốn tham số
function reportError(error: Error & { status?: number }, _request: Request, response: Response, _next: NextFunction) {
  if (error instanceof UserError) {
    response.status(error.status).json({ error: error.message });
  } else if (error.status && error.status < 500) {
    response.status(error.status).json({ error: 'Yêu cầu không hợp lệ' });
  } else {
    console.error('[api]', error);
    response.status(500).json({ error: 'Máy chủ gặp lỗi, thử lại sau' });
  }
}

/** Các đường dẫn /api: tài khoản, danh sách nhân vật và vé vào game. */
export function createApiRoutes(accounts: Accounts, characters: CharacterStore, hub: Hub) {
  const accountOf = (request: Request) => accounts.verify(tokenOf(request));
  const api = express.Router();
  api.use(allowCrossOrigin);
  api.use(express.json({ limit: '4kb' }));

  api.get(
    '/status',
    reply(async () => ({ protocolVersion: PROTOCOL_VERSION, online: hub.online })),
  );
  api.post(
    '/register',
    reply(request => accounts.register(request.body?.username, request.body?.password, ipOf(request))),
  );
  api.post(
    '/login',
    reply(request => accounts.login(request.body?.username, request.body?.password, ipOf(request))),
  );
  api.post(
    '/logout',
    reply(request => accounts.logout(tokenOf(request))),
  );

  api.get(
    '/characters',
    reply(async request => ({ characters: await characters.list(await accountOf(request)) })),
  );
  api.post(
    '/characters',
    reply(async request => ({ id: await characters.create(await accountOf(request), request.body ?? {}) })),
  );
  api.delete(
    '/characters/:id',
    reply(async request => {
      const accountId = await accountOf(request);
      const characterId = parseCharacterId(request.params.id);
      if (hub.sessions.has(characterId) && (await characters.isOwnedBy(accountId, characterId))) {
        throw new UserError('Nhân vật còn ở trong game, hãy chờ một lát', 409);
      }
      await characters.remove(accountId, characterId);
    }),
  );
  api.post(
    '/enter',
    reply(async request => {
      const accountId = await accountOf(request);
      if (request.body?.protocolVersion !== PROTOCOL_VERSION) {
        throw new UserError('Game vừa có bản mới, hãy tải lại trang', 426);
      }
      return { seat: await hub.enterGame(accountId, parseCharacterId(request.body?.characterId)) };
    }),
  );

  api.use((_request, _response, next) => next(new UserError('Không có đường dẫn này', 404)));
  api.use(reportError);
  return api;
}
