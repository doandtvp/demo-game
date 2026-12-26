import fs from 'node:fs';
import { createServer } from 'node:http';
import { matchMaker, Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import express from 'express';
import { Accounts } from './accounts/accounts';
import { CharacterStore } from './characters/character-store';
import { openDatabase } from './database/database';
import { createApiRoutes } from './http/api-routes';
import { Hub } from './hub/hub';
import { ZoneRoom } from './zone/zone-room';

export interface ServerOptions {
  port: number;
  databaseUrl?: string;
  /** Thư mục lưu của PGlite, chỉ dùng khi không có databaseUrl. Bỏ trống thì dữ liệu chỉ nằm trong bộ nhớ. */
  databaseDirectory?: string;
  /** Thư mục bản dựng của máy khách. */
  clientDirectory?: string;
  /** Nới giới hạn đăng ký và đăng nhập, chỉ dùng khi thử nghiệm. */
  relaxedLimits?: boolean;
  trustProxy?: boolean;
}
export type RunningServer = Awaited<ReturnType<typeof startServer>>;

const ROOM_NAME = 'khu';

/** Ghép các phần lại và mở cổng. */
export async function startServer(options: ServerOptions) {
  const database = await openDatabase({ url: options.databaseUrl, directory: options.databaseDirectory });
  const accounts = new Accounts(database, options.relaxedLimits);
  const characters = new CharacterStore(database);
  const hub = new Hub(characters, {
    reserveById: (roomId, seat) => matchMaker.joinById(roomId, seat),
    create: seat => matchMaker.create(ROOM_NAME, seat),
  });
  ZoneRoom.hub = hub;
  // máy khách không được tự tìm hay mở phòng: mọi chỗ đều do máy chủ đặt sẵn
  matchMaker.controller.exposedMethods = [];

  const setUpRoutes = (app: express.Express) => {
    app.disable('x-powered-by');
    if (options.trustProxy) {
      app.set('trust proxy', 1);
    }
    app.use('/api', createApiRoutes(accounts, characters, hub));
    if (options.clientDirectory && fs.existsSync(options.clientDirectory)) {
      app.use(express.static(options.clientDirectory));
    }
  };
  const server = new Server({
    transport: new WebSocketTransport({
      server: createServer(),
      maxPayload: 16 * 1024,
      pingInterval: 5000,
      pingMaxRetries: 3,
    }),
    greet: false,
    gracefullyShutdown: false,
    express: app => setUpRoutes(app as unknown as express.Express),
  });
  server.define(ROOM_NAME, ZoneRoom);
  await server.listen(options.port);
  const hubTimer = setInterval(() => hub.tick(), 1000);

  let stopping: Promise<void> | null = null;
  const shutDown = async () => {
    clearInterval(hubTimer);
    await hub.saveAllAndClose();
    await server.gracefullyShutdown(false);
    await database.close();
  };
  /** Gọi nhiều lần cũng chỉ tắt một lần. */
  const stop = () => (stopping ??= shutDown());
  return { hub, database, accounts, characters, server, stop };
}
