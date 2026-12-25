import express, { NextFunction, Request, Response } from 'express';
import fs from 'node:fs';
import { createServer } from 'node:http';
import { matchMaker, Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { PROTOCOL } from '@ctl/shared';
import { Accounts, UserError } from './accounts';
import { openDb } from './db';
import { Hub } from './hub';
import { Khu } from './room';

export interface Options { port: number; dbUrl?: string; dbDir?: string; /** thư mục bản dựng của máy khách */ web?: string; /** nới giới hạn đăng ký, chỉ dùng khi thử nghiệm */ relaxed?: boolean; trustProxy?: boolean }

export async function start(o: Options) {
  const db = await openDb({ url: o.dbUrl, dir: o.dbDir }), accounts = new Accounts(db, o.relaxed);
  const hub = new Hub(accounts, { byId: (id, s) => matchMaker.joinById(id, s), create: s => matchMaker.create('khu', s) }); Khu.hub = hub;
  // máy khách không được tự tìm hay mở phòng: mọi chỗ đều do máy chủ đặt sẵn
  matchMaker.controller.exposedMethods = [];
  const server = new Server({ transport: new WebSocketTransport({ server: createServer(), maxPayload: 16 * 1024, pingInterval: 5000, pingMaxRetries: 3 }), greet: false, gracefullyShutdown: false, express: app => routes(app as unknown as express.Express) });
  server.define('khu', Khu);

  function routes(app: express.Express) {
    app.disable('x-powered-by'); if (o.trustProxy) app.set('trust proxy', 1);
    const api = express.Router(); api.use((q, r, next) => { r.set({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, authorization', 'Access-Control-Allow-Methods': 'GET, POST, DELETE', 'Cache-Control': 'no-store' }); if (q.method === 'OPTIONS') r.sendStatus(204); else next(); });
    api.use(express.json({ limit: '4kb' }));
    const on = (f: (q: Request) => Promise<unknown>) => (q: Request, r: Response, next: NextFunction) => { f(q).then(v => r.json(v ?? {}), next); };
    const token = (q: Request) => /^Bearer (.+)$/.exec(q.get('authorization') ?? '')?.[1] ?? '', who = (q: Request) => accounts.verify(token(q)), ip = (q: Request) => q.ip ?? '', id = (v: unknown) => { const n = Number(v); if (!Number.isSafeInteger(n) || n < 1) throw new UserError('Không tìm thấy nhân vật', 404); return n; };
    api.get('/status', on(async () => ({ v: PROTOCOL, online: hub.online })));
    api.post('/register', on(q => accounts.register(q.body?.u, q.body?.p, ip(q))));
    api.post('/login', on(q => accounts.login(q.body?.u, q.body?.p, ip(q))));
    api.post('/logout', on(q => accounts.logout(token(q))));
    api.get('/characters', on(async q => ({ list: await accounts.list(await who(q)) })));
    api.post('/characters', on(async q => ({ id: await accounts.create(await who(q), q.body ?? {}) })));
    api.delete('/characters/:id', on(async q => { const a = await who(q), n = id(q.params.id); if (hub.live.has(n) && await accounts.owns(a, n)) throw new UserError('Nhân vật còn ở trong game, hãy chờ một lát', 409); await accounts.remove(a, n); }));
    api.post('/enter', on(async q => { const a = await who(q); if (q.body?.v !== PROTOCOL) throw new UserError('Game vừa có bản mới, hãy tải lại trang', 426); return { seat: await hub.enter(a, id(q.body?.id)) }; }));
    api.use((_q, _r, next) => next(new UserError('Không có đường dẫn này', 404)));
    api.use((e: Error & { status?: number }, _q: Request, r: Response, _n: NextFunction) => { if (e instanceof UserError) r.status(e.status).json({ error: e.message }); else if (e.status && e.status < 500) r.status(e.status).json({ error: 'Yêu cầu không hợp lệ' }); else { console.error('[api]', e); r.status(500).json({ error: 'Máy chủ gặp lỗi, thử lại sau' }); } });
    app.use('/api', api); if (o.web && fs.existsSync(o.web)) app.use(express.static(o.web));
  }
  await server.listen(o.port);
  const timer = setInterval(() => hub.tick(), 1000);
  let ended: Promise<void> | null = null;
  const stop = () => ended ??= (async () => { clearInterval(timer); await hub.close(); await server.gracefullyShutdown(false); await db.close(); })();
  return { hub, db, accounts, server, stop };
}
