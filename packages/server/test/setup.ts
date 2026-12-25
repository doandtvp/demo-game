import fs from 'node:fs';
import { afterAll, beforeAll } from 'vitest';
import { start } from '../src/index';
import { Player } from './client';

/** Bật một máy chủ thật cho mỗi file kiểm thử. dir rỗng thì dữ liệu chỉ ở trong bộ nhớ. */
export function setup(dbDir?: string) {
  const port = 20000 + Math.floor(Math.random() * 20000), o = { port, dbDir, relaxed: true }, all: Player[] = [];
  const x = {
    base: `http://localhost:${port}`, all, s: null as unknown as Awaited<ReturnType<typeof start>>,
    join: async (n: string, lag = 0) => { const p = await new Player(x.base, n).sign(); all.push(p); return (await p.enter(lag)).loop(false); },
    restart: async () => { all.forEach(p => p.stop()); await x.s.stop(); x.s = await start(o); },
  };
  beforeAll(async () => { x.s = await start(o); }, 60000); afterAll(async () => { await Promise.all(all.map(p => p.quit())); await x.s.stop(); if (dbDir) fs.rmSync(dbDir, { recursive: true, force: true }); }, 30000);
  return x;
}
