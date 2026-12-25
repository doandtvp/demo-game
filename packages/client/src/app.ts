import { AutoPilot, Character, CmdName, Commands, DT, Game, GameEvent, guide, Guide, nextPortal, noInput, NpcId, portalLock, runCommand, TILE, waypoint, Waypoint } from '@ctl/shared';
import { Audio2 } from './audio';
import { Controls } from './input';
import { Api, Link } from './online';
import type { WorldScene } from './scene';
import type { Ui } from './ui/ui';

const KEY = 'ctl-save-1', SET = 'ctl-settings';
/** Bản dựng nằm cùng chỗ với máy chủ; khi phát triển thì máy chủ ở cổng riêng. */
const SERVER = import.meta.env.VITE_SERVER as string | undefined ?? (import.meta.env.DEV ? `${location.protocol}//${location.hostname}:2567` : location.origin);
export const load = (): Character | null => { try { const c = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return c?.v === 1 ? c : null; } catch { return null; } };

type Auto = { kind: 'guide' } | { kind: 'npc'; npc: NpcId; x: number; y: number };
/** Nối lõi game với hình, tiếng và giao diện. */
export class App {
  game: Game | null = null; audio = new Audio2(); keys = new Controls(); ui!: Ui; scene!: WorldScene;
  acc = 0; alpha = 0; auto: Auto | null = null; private pilot = new AutoPilot(); private saveT = 0; freeze = 0; way: Waypoint | null = null; gd: Guide | null = null; private gdT = 0;
  api = new Api(SERVER); /** Có giá trị khi chơi mạng. */ link: Link | null = null; private live = false;
  constructor() {
    try { const s = JSON.parse(localStorage.getItem(SET) ?? '{}'); this.audio.music = s.music ?? 0.5; this.audio.effects = s.effects ?? 0.7; } catch { /* dùng mặc định */ }
    for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => this.audio.unlock());
    addEventListener('beforeunload', () => this.save()); document.addEventListener('visibilitychange', () => document.hidden && this.save());
    this.keys.enabled = () => !!this.game && !this.ui.blocking;
  }
  /** Chơi mạng: nối vào khu bằng nhân vật đã chọn. Xong khi đã đứng trong game. */
  async join(id: number) {
    const s = this.ui.social, lag = Math.min(1000, Math.max(0, +(new URLSearchParams(location.search).get('lag') ?? 0) || 0));
    this.link = new Link(this.api, id, {
      game: g => { this.game = g; this.acc = 0; this.pilot = new AutoPilot(); this.scene.reset(); this.refreshGuide(); },
      state: (k, why) => { this.live = k === 'on'; if (k !== 'on') this.keys.clear(); s.state(k, why); }, chat: m => s.chat(m), party: p => s.setParty(p), invite: f => s.invite(f), info: t => s.info(t),
    }, lag);
    try { await this.link.start(); } catch (e) { this.link = null; this.game = null; throw e; }
  }
  async quit() { await this.link?.leave(); location.reload(); }
  /** Mọi thao tác trên bảng đi qua đây: chơi một mình thì làm ngay, chơi mạng thì nhờ máy chủ. */
  cmd<K extends CmdName>(name: K, a: Commands[K][0], then: (r: Commands[K][1]) => void = () => {}) {
    const g = this.game, bad = (e: Error) => { this.audio.sound('warn'); this.ui.toast(e.message[0].toUpperCase() + e.message.slice(1), 'warn'); }; if (!g) return;
    if (this.link) { this.link.cmd(name, ...a).then(r => { this.flush(); then(r); }, bad); return; }
    let r: Commands[K][1]; try { r = runCommand(g, name, a) as Commands[K][1]; } catch (e) { return bad(e as Error); } this.flush(); then(r);
  }
  /** Đưa ngay các sự kiện đang chờ ra hình và giao diện. */
  flush() { if (this.game) this.handle(this.game.drain()); }
  start(c: Character) { this.game = new Game(c); this.auto = null; this.acc = 0; this.save(); this.scene.reset(); this.handle(this.game.drain()); }
  save() { if (this.game && !this.link) try { localStorage.setItem(KEY, JSON.stringify(this.game.c)); } catch { /* bộ nhớ trình duyệt bị khóa */ } }
  saveSettings() { localStorage.setItem(SET, JSON.stringify({ music: this.audio.music, effects: this.audio.effects })); }
  wipe() { this.game = null; localStorage.removeItem(KEY); location.reload(); }

  update(ms: number) {
    this.audio.tick();
    const g = this.game; if (!g) return;
    if (this.link) return this.updateNet(g, ms);
    if (this.freeze > 0) { this.freeze -= ms; return; }
    if (this.ui.blocking) { this.keys.clear(); this.handle(g.drain()); return; } // chơi một mình nên mở bảng thì thế giới dừng
    this.acc = Math.min(0.12, this.acc + ms / 1000);
    while (this.acc >= DT) {
      this.acc -= DT;
      g.tick(this.read(g)); this.handle(g.drain());
      if (this.ui.blocking || this.freeze > 0) break;
    }
    this.alpha = this.acc / DT;
    if ((this.gdT -= ms) <= 0) { this.gdT = 150; this.refreshGuide(); }
    if ((this.saveT += ms) > 8000) { this.saveT = 0; this.save(); }
  }
  private read(g: Game) { const inp = this.keys.take(g.me.flying); if (!this.auto) return inp; if (this.keys.moving || Math.abs(inp.move) > 0.3 || inp.jump) { this.stopAuto(); return inp; } return this.autoInput(g) ?? inp; }
  /** Thế giới chung không dừng khi mở bảng: lúc đó nhân vật chỉ đứng yên. */
  private updateNet(g: Game, ms: number) {
    this.freeze = 0; if (!this.live) { this.acc = 0; this.flush(); return; }
    this.acc = Math.min(0.12, this.acc + ms / 1000);
    while (this.acc >= DT) { this.acc -= DT; const busy = this.ui.blocking || this.ui.social.typing; if (busy) this.keys.clear(); g.tick(busy ? noInput() : this.read(g)); this.handle(g.drain()); if (this.game !== g) return; }
    this.alpha = this.acc / DT; if ((this.gdT -= ms) <= 0) { this.gdT = 150; this.refreshGuide(); }
  }
  refreshGuide() { const g = this.game; if (!g) return; this.gd = guide(g.c); this.way = g.trib ? null : waypoint(g, this.gd); }

  // ---------- Tự chạy theo chỉ dẫn ----------
  toggleAuto() {
    const g = this.game; if (!g || this.ui.blocking) return;
    if (this.auto) return this.stopAuto();
    this.refreshGuide(); const gd = this.gd!;
    if (gd.act === 'ui' && gd.ui !== 'forge') return this.ui.open(gd.ui!);
    if (!this.way) {
      const p = gd.map && gd.map !== g.map.id ? nextPortal(g.c, gd.map) : null;
      const lock = g.map.portals.map(k => portalLock(g.c, k)).find(Boolean);
      return this.ui.toast(p ? 'Chưa tìm được đường' : lock ?? 'Không có điểm đến', 'warn');
    }
    this.auto = { kind: 'guide' }; this.pilot = new AutoPilot();
  }
  goNpc(npc: NpcId, x: number, y: number) { this.auto = { kind: 'npc', npc, x, y }; this.pilot = new AutoPilot(); }
  stopAuto() { this.auto = null; }
  private autoInput(g: Game) {
    const a = this.auto!;
    if (a.kind === 'npc') {
      const s = this.pilot.step(g, a.x, a.y); if (s) return s;
      this.auto = null; if (this.pilot.failed) this.ui.toast('Không có đường tới đó', 'warn'); return { ...noInput(), interact: !this.pilot.failed };
    }
    this.refreshGuide(); const w = this.way, gd = this.gd!; if (!w) { this.auto = null; return null; }
    const hunt = !w.portal && (gd.act === 'kill' || gd.act === 'grind');
    if (hunt && Math.abs(g.me.x - w.x * TILE) < 110 && Math.abs(g.me.y - w.y * TILE) < 30) { this.auto = null; return null; } // tới bãi quái thì trả lại quyền điều khiển
    const s = this.pilot.step(g, w.x, w.y, hunt ? 60 : 12); if (s) return s;
    const fail = this.pilot.failed > 0;
    if (fail) { this.auto = null; this.ui.toast('Đoạn này phải tự tìm đường. Thử leo từ chỗ khác xem!', 'warn'); return null; }
    if (w.portal) return { ...noInput(), interact: true };
    const many = w.prop && (w.prop.kind === 'ring' || w.prop.kind === 'bell' || w.prop.kind === 'herb');
    if (!many) this.auto = null;
    return { ...noInput(), interact: true };
  }

  private handle(ev: GameEvent[]) { for (const e of ev) { this.scene.on(e); this.ui.on(e); this.sound(e); } if (ev.some(e => ['reward', 'level', 'secret', 'accept', 'map'].includes(e.t))) { this.refreshGuide(); this.save(); } }
  private sound(e: GameEvent) {
    const s = this.audio;
    switch (e.t) {
      case 'dmg': s.sound(!e.mine ? 'hurt' : e.crit ? 'crit' : 'hit'); break;
      case 'motion': if (e.m !== 'drop') s.sound(e.m); break;
      case 'swing': s.sound('swing'); break;
      case 'cast': s.sound(this.game!.c.cls === 'phap' ? (['fire', 'ice', 'thunder'] as const)[e.skill] : 'sword'); break;
      case 'fx': if (e.k === 'boom' || e.k === 'slam') s.sound('boom'); else if (e.k === 'thunder' || e.k === 'bolt') s.sound('thunder'); else if (e.k === 'ice') s.sound('ice'); else if (e.k === 'swords') s.sound('sword'); break;
      case 'die': s.sound('die'); break; case 'loot': s.sound(e.k === 'gold' ? 'coin' : 'item'); break; case 'level': s.sound('level'); break;
      case 'reward': case 'bounty': s.sound('quest'); break; case 'accept': s.sound('accept'); break; case 'secret': s.sound('secret'); break;
      case 'prop': s.sound(e.prop.kind === 'bell' || e.prop.kind === 'ring' ? 'bell' : 'item'); break; case 'map': s.sound('portal'); s.mood = this.game!.map.theme; break;
      case 'heal': s.sound('heal'); break; case 'warn': case 'locked': s.sound('warn'); break; case 'boss': s.sound('roar'); break; case 'trib': if (e.k === 'wave') s.sound('thunder'); break; case 'dead': s.sound('fail'); break;
    }
  }
}
