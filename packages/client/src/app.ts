import { AutoPilot, Character, DT, Game, GameEvent, guide, Guide, nextPortal, noInput, NpcId, portalLock, TILE, waypoint, Waypoint } from '@ctl/shared';
import { Audio2 } from './audio';
import { Controls } from './input';
import type { WorldScene } from './scene';
import type { Ui } from './ui/ui';

const KEY = 'ctl-save-1', SET = 'ctl-settings';
export const load = (): Character | null => { try { const c = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return c?.v === 1 ? c : null; } catch { return null; } };

type Auto = { kind: 'guide' } | { kind: 'npc'; npc: NpcId; x: number; y: number };
/** Nối lõi game với hình, tiếng và giao diện. */
export class App {
  game: Game | null = null; audio = new Audio2(); keys = new Controls(); ui!: Ui; scene!: WorldScene;
  acc = 0; alpha = 0; auto: Auto | null = null; private pilot = new AutoPilot(); private saveT = 0; freeze = 0; way: Waypoint | null = null; gd: Guide | null = null; private gdT = 0;
  constructor() {
    try { const s = JSON.parse(localStorage.getItem(SET) ?? '{}'); this.audio.music = s.music ?? 0.5; this.audio.effects = s.effects ?? 0.7; } catch { /* dùng mặc định */ }
    for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => this.audio.unlock());
    addEventListener('beforeunload', () => this.save()); document.addEventListener('visibilitychange', () => document.hidden && this.save());
    this.keys.enabled = () => !!this.game && !this.ui.blocking;
  }
  start(c: Character) { this.game = new Game(c); this.auto = null; this.acc = 0; this.save(); this.scene.reset(); this.handle(this.game.drain()); }
  save() { if (this.game) try { localStorage.setItem(KEY, JSON.stringify(this.game.c)); } catch { /* bộ nhớ trình duyệt bị khóa */ } }
  saveSettings() { localStorage.setItem(SET, JSON.stringify({ music: this.audio.music, effects: this.audio.effects })); }
  wipe() { this.game = null; localStorage.removeItem(KEY); location.reload(); }

  update(ms: number) {
    this.audio.tick();
    const g = this.game; if (!g) return;
    if (this.freeze > 0) { this.freeze -= ms; return; }
    if (this.ui.blocking) { this.keys.clear(); this.handle(g.drain()); return; } // chơi một mình nên mở bảng thì thế giới dừng
    this.acc = Math.min(0.12, this.acc + ms / 1000);
    while (this.acc >= DT) {
      this.acc -= DT;
      let inp = this.keys.take(g.me.flying);
      if (this.auto) { if (this.keys.moving || Math.abs(inp.move) > 0.3 || inp.jump) this.stopAuto(); else inp = this.autoInput(g) ?? inp; }
      g.tick(inp); this.handle(g.drain());
      if (this.ui.blocking || this.freeze > 0) break;
    }
    this.alpha = this.acc / DT;
    if ((this.gdT -= ms) <= 0) { this.gdT = 150; this.refreshGuide(); }
    if ((this.saveT += ms) > 8000) { this.saveT = 0; this.save(); }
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
