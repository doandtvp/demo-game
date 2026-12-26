import { MAPS, Prop } from './content/maps';
import { FLY_COST, Game, Input, navFor, noInput } from './game';
import { cellOf, findFlyPath, findPath, nodeBelow, PathFollower } from './nav';
import { PHYS, TILE } from './physics';
import { Guide, guide, nextPortal } from './quests';

/** Mục tiêu trên bản đồ hiện tại: chính đích, hoặc cổng dẫn tới đích. */
export interface Waypoint { x: number; y: number; portal: boolean; prop?: Prop }
export function waypoint(g: Game, gd: Guide = guideOf(g)): Waypoint | null {
  if (gd.gate) return { x: gd.gate.x, y: gd.gate.y, portal: true };
  if (!gd.map || gd.x === undefined) return null;
  if (gd.map !== g.map.id) {
    const p = nextPortal(g.c, gd.map);
    return p ? { x: p.x, y: p.y, portal: true } : null;
  }
  if (gd.props?.length) {
    const near = [...gd.props].sort((a, b) => dist(g, a) - dist(g, b))[0];
    return { x: near.x, y: near.y, portal: false, prop: near };
  }
  if (gd.mob) {
    const m = g.mobs.filter(k => (g.dun ? k.def.ai !== 'dummy' : k.type === gd.mob && (!gd.lead || k.rank === 2)) && g.active(k)).sort((a, b) => dist(g, a.b, 1) - dist(g, b.b, 1))[0];
    if (m) return { x: m.b.x / TILE, y: m.homeY / TILE, portal: false };
  }
  return { x: gd.x, y: gd.y!, portal: false };
}
/** Chỉ dẫn hiện tại: trong bí cảnh thì theo từng phòng, ngoài ra theo mạch truyện. */
export function guideOf(g: Game): Guide {
  const D = g.dun; if (!D) return guide(g.c); const R = MAPS.bi_canh.rooms!, r = R[Math.min(3, Math.max(D.room, 0))], base = { title: MAPS.bi_canh.name, map: 'bi_canh' as const };
  if (D.over) { const p = MAPS.bi_canh.portals[4]; return { ...base, text: D.over === 1 ? 'Rồng đã yên giấc. Bước vào cổng để ra' : 'Trận pháp đang đẩy ngươi ra', act: 'use', x: p.x, y: p.y, gate: p }; }
  if (D.open > D.room) { const n = D.open, p = MAPS.bi_canh.portals[n]; if (g.me.x < (R[n].at - 6) * TILE) return { ...base, text: `Cửa đã mở, sang ${R[n].name}`, act: 'use', x: p.x, y: p.y, gate: p }; return { ...base, text: `Tiến vào ${R[n].name}`, act: 'use', x: R[n].at + 4, y: R[n].y }; }
  const m = g.mobs.find(k => g.active(k)); return { ...base, text: `${r.name}: hạ hết quái${D.waves > 1 ? `, đợt ${Math.min(D.wave + 1, D.waves)}/${D.waves}` : ''}`, act: 'kill', mob: m?.type ?? r.waves[0][0].mob, x: (r.x0 + r.x1) / 2, y: r.y, tip: m?.def.hint };
}
const dist = (g: Game, p: { x: number; y: number }, k = TILE) => Math.abs(p.x * k - g.me.x) + 2 * Math.abs(p.y * k - g.me.y);

/** Tự chạy tới một điểm trên bản đồ hiện tại, bằng chân hoặc ngự kiếm. */
export class AutoPilot {
  private f: PathFollower | null = null; private key = ''; private retry = 0; failed = 0; /** Đang đứng hồi linh lực để bay. */ resting = false;
  /** Đang đi dở một đường. */ get busy() { return !!this.f && !this.f.done; }
  /** null khi đã tới nơi hoặc không có đường. */
  step(g: Game, x: number, y: number, tol = 14): Input | null {
    const inp = noInput(), me = g.me, gx = x * TILE + 8, gy = y * TILE, air = !me.onGround && !me.flying; this.resting = false;
    if (air && me.vy > 60 && g.c.canFly && g.map.allowFly && g.c.mp > 20 && nodeBelow(g.map.tiles, me.x, me.y) === null) { this.f = null; return { ...inp, fly: true }; } // hụt chân khỏi đảo thì gọi phi kiếm
    if (!air && Math.abs(me.x - gx) < (me.flying ? Math.min(tol, 7) : tol) && Math.abs(me.y - gy) < (me.flying ? 24 : 14)) { this.f = null; this.failed = 0; return null; } // đang giữa cú nhảy thì chưa tính là tới
    const key = `${g.map.id}:${Math.round(x)}:${y}:${me.flying}`;
    if (this.retry > 0) { this.retry--; this.resting = me.onGround; return inp; }
    if (!this.f || this.f.done || (key !== this.key && !air)) { // đích nhích đi giữa cú nhảy thì cứ đáp xuống đã rồi mới tính lại
      if (air) return inp;
      this.key = key; this.f = this.plan(g, gx, gy);
      if (!this.f) { this.failed++; this.retry = 20; return this.failed > 6 ? null : inp; }
      if (this.f.steps[0]?.kind === 'fly' && !me.flying) {
        if (g.c.mp < Math.min(g.stats.mp * 0.9, flyMp(this.f.steps.length))) { this.f = null; this.retry = 30; this.resting = true; return inp; } // nghỉ cho đủ linh lực rồi bay
        this.key = ''; return { ...inp, fly: true };
      }
    }
    const m = this.f.next(g.map.tiles, me);
    if (!m) { this.f = null; return inp; }
    return { ...inp, ...m, moveY: m.moveY ?? 0 };
  }
  private plan(g: Game, gx: number, gy: number): PathFollower | null {
    const m = g.map.tiles, me = g.me;
    if (!me.flying) {
      const a = me.onGround ? cellOf(m, me) : nodeBelow(m, me.x, me.y), b = nodeBelow(m, gx, gy);
      const p = a !== null && b !== null ? findPath(navFor(g.map.id, g.c.doubleJump), a, b) : null;
      if (p && (Math.abs(Math.floor(b! / m.w) * TILE - gy) < 40 || !g.c.canFly)) return p.length ? new PathFollower(p) : null;
    }
    if (!g.c.canFly || !g.map.allowFly) return null;
    const p = findFlyPath(m, me.x, me.y - 2, gx, gy - 3);
    return p?.length ? new PathFollower(p) : null;
  }
}
/** Linh lực cần để bay hết ngần ấy ô, đã chừa phần dư. */
export const flyMp = (cells: number) => cells * TILE / PHYS.fly * FLY_COST * 1.35 + 14;
export const mapOf = (id: keyof typeof MAPS) => MAPS[id];
