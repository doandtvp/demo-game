import fs from 'node:fs';
import { afterAll, beforeAll } from 'vitest';
import { startServer } from '../../src/server';
import type { RunningServer } from '../../src/server';
import { SocketPlayer } from './socket-player';

/** Máy chủ thật dành riêng cho một file kiểm thử. */
export class TestServer {
  private readonly port = 20000 + Math.floor(Math.random() * 20000);
  readonly baseUrl = `http://localhost:${this.port}`;
  readonly players: SocketPlayer[] = [];
  running!: RunningServer;
  constructor(private databaseDirectory?: string) {}

  async start() {
    this.running = await startServer({
      port: this.port,
      databaseDirectory: this.databaseDirectory,
      relaxedLimits: true,
    });
  }
  /** Tắt rồi mở lại, dữ liệu trong thư mục còn nguyên. */
  async restart() {
    for (const player of this.players) {
      player.stop();
    }
    await this.running.stop();
    await this.start();
  }
  async stop() {
    await Promise.all(this.players.map(player => player.quit()));
    await this.running.stop();
    if (this.databaseDirectory) {
      fs.rmSync(this.databaseDirectory, { recursive: true, force: true });
    }
  }

  sessionOf({ characterId }: SocketPlayer) {
    return this.running.hub.sessions.get(characterId);
  }
  /** Tạo tài khoản, nhân vật rồi vào game và đứng yên. */
  async join(name: string, lagMs = 0): Promise<SocketPlayer> {
    const player = new SocketPlayer(this.baseUrl, name);
    this.players.push(player);
    await player.signUp();
    await player.enter(lagMs);
    return player.startLoop(false);
  }
}

/** Gọi ở đầu file kiểm thử. Bỏ trống thư mục thì dữ liệu chỉ ở trong bộ nhớ. */
export function useTestServer(databaseDirectory?: string): TestServer {
  const server = new TestServer(databaseDirectory);
  beforeAll(() => server.start(), 60_000);
  afterAll(() => server.stop(), 30_000);
  return server;
}
