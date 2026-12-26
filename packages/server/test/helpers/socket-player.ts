import { setTimeout as sleep } from 'node:timers/promises';
import { noInput } from '@ctl/shared';
import type { ChatMessage, ClassId, NetGame, PartyInvite } from '@ctl/shared';
import { Api } from '../../../client/src/network/api';
import { Link } from '../../../client/src/network/link';
import type { LinkHooks } from '../../../client/src/network/link';
import { NetBot } from './net-bot';

const TICK_MS = 1000 / 60;
const MAX_CATCH_UP_TICKS = 8;
/** Trễ hơn ngần này thì bỏ phần còn lại, không chạy bù. */
const MAX_BACKLOG_MS = 200;

export { sleep };
/** Chờ tới khi điều kiện đúng, quá giờ thì báo lỗi. */
export async function waitFor(isReached: () => unknown, timeoutMs = 5000, what = 'điều kiện') {
  const startedAt = Date.now();
  while (!isReached()) {
    if (Date.now() - startedAt > timeoutMs) throw new Error('Chờ quá lâu: ' + what);
    await sleep(15);
  }
}

/** Một người chơi thật qua socket, dùng đúng mã mạng của trình duyệt. */
export class SocketPlayer {
  api: Api;
  characterId = 0;
  link!: Link;
  bot: NetBot | null = null;
  /** true: bot tự chơi truyện. false: đứng yên hoặc làm theo onIdle. */
  isPlaying = false;
  onIdle: () => void = () => this.game.tick(noInput());
  readonly chats: ChatMessage[] = [];
  readonly invites: PartyInvite[] = [];
  /** Các trạng thái kết nối đã đi qua, dạng "trạng thái" hoặc "trạng thái:lý do". */
  readonly linkStates: string[] = [];
  /** Số lần được dựng lại thế giới: vào game, qua khu, nối lại. */
  worldCount = 0;
  private timer?: NodeJS.Timeout;
  private lastTickAt = 0;
  private tick = 0;
  constructor(
    baseUrl: string,
    readonly name: string,
  ) {
    this.api = new Api(baseUrl);
  }
  get game() {
    return this.link.game!;
  }

  async signUp(classId: ClassId = 'kiem') {
    const username = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '_')
      .padEnd(4, '_');
    await this.api.authenticate('register', username, 'mat-khau-thu-1');
    const { id } = await this.api.createCharacter(this.name, classId, 'hoa');
    this.characterId = id;
    return this;
  }
  async enter(lagMs = 0) {
    const hooks: LinkHooks = {
      onGame: game => this.takeControl(game),
      onState: (state, reason) => {
        this.linkStates.push(reason ? `${state}:${reason}` : state);
      },
      onChat: message => {
        this.chats.push(message);
      },
      onInvite: invite => {
        this.invites.push(invite);
      },
      onParty: () => {},
      onInfo: () => {},
    };
    this.link = new Link(this.api, this.characterId, hooks, lagMs);
    await this.link.start();
    return this;
  }
  private takeControl(game: NetGame) {
    this.worldCount++;
    if (this.bot) {
      this.bot.attachTo(game);
    } else {
      this.bot = new NetBot(game);
      this.bot.sendCommand = (name, ...args) => {
        this.link.runCommand(name as never, ...(args as never)).catch(() => {});
      };
    }
  }

  /** Chạy vòng lặp 60 nhịp mỗi giây như trình duyệt. */
  startLoop(isPlaying = true) {
    this.isPlaying = isPlaying;
    this.lastTickAt = performance.now();
    this.timer = setInterval(() => this.catchUp(), TICK_MS);
    return this;
  }
  private catchUp() {
    const now = performance.now();
    const dueTicks = Math.min(MAX_CATCH_UP_TICKS, Math.floor((now - this.lastTickAt) / TICK_MS));
    this.lastTickAt += dueTicks * TICK_MS;
    if (now - this.lastTickAt > MAX_BACKLOG_MS) {
      this.lastTickAt = now;
    }
    for (let i = 0; i < dueTicks && this.bot && !this.link.moving && !this.link.closed; i++) {
      if (this.isPlaying) {
        this.bot.stepNetwork(this.tick++);
      } else {
        this.onIdle();
      }
    }
  }
  stop() {
    clearInterval(this.timer);
  }
  async quit() {
    this.stop();
    await this.link?.leave();
  }
}
