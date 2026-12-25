import { Api, ChatMsg, Link, PartyInfo } from '../../client/src/online';
import { NetBot } from './sim';

/** Một người chơi thật qua socket, dùng đúng mã mạng của trình duyệt. */
export class Player {
  api: Api; link!: Link; bot: NetBot | null = null; chats: ChatMsg[] = []; parties: (PartyInfo | null)[] = []; invites: { id: number; name: string }[] = []; infos: string[] = []; states: string[] = []; id = 0; worlds = 0; play = false;
  private timer?: NodeJS.Timeout; private last = 0; private n = 0;
  constructor(base: string, public name: string) { this.api = new Api(base); }
  async sign(cls: 'kiem' | 'phap' = 'kiem') { await this.api.sign('register', this.name.toLowerCase().replace(/[^a-z0-9]/g, '_').padEnd(4, '_'), 'mat-khau-thu-1'); this.id = (await this.api.create(this.name, cls, 'hoa')).id; return this; }
  async enter(lag = 0) {
    this.link = new Link(this.api, this.id, {
      game: g => { this.worlds++; if (this.bot) this.bot.use(g); else this.bot = new NetBot(g); this.bot.cmd = (n, ...a) => { this.link.cmd(n as never, ...a as never).catch(() => {}); }; },
      state: (s, w) => this.states.push(w ? `${s}:${w}` : s), chat: m => this.chats.push(m), party: p => this.parties.push(p), invite: m => this.invites.push(m), info: t => this.infos.push(t),
    }, lag);
    await this.link.start(); return this;
  }
  get g() { return this.link.game!; }
  /** Chạy vòng lặp 60 nhịp mỗi giây như trình duyệt. */
  loop(play = true) { this.play = play; this.last = performance.now(); this.timer = setInterval(() => { const now = performance.now(); let k = Math.min(8, Math.floor((now - this.last) / (1000 / 60))); this.last += k * 1000 / 60; if (now - this.last > 200) this.last = now; while (k-- > 0) if (this.bot && !this.link.moving && !this.link.closed) { if (this.play) this.bot.stepNet(this.n++); else this.idle(); } }, 15); return this; }
  idle: () => void = () => { this.g.tick(IDLE()); };
  stop() { clearInterval(this.timer); }
  async quit() { this.stop(); await this.link?.leave(); }
}
import { noInput } from '@ctl/shared';
const IDLE = noInput;
export const until = async (f: () => unknown, ms = 5000, what = 'điều kiện') => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('Chờ quá lâu: ' + what); await new Promise(r => setTimeout(r, 15)); } };
export const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
