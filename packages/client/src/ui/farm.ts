import { ACTIVE, AutoFarm, CLASSES, FarmDoing, guideOf, mobName } from '@ctl/shared';
import { miscIcon, skillIcon } from '../art/icons'; import { menuIcon } from './skin'; import { isTouch } from '../input'; import { Child, fmt, h, img } from './dom'; import type { Ui } from './ui';

const DOING: Record<FarmDoing, string> = { hunt: 'Đang săn', go: 'Đang tới bãi quái', loot: 'Đang nhặt đồ', rest: 'Đang dưỡng sức', dead: 'Trọng thương', wait: 'Chờ yêu thú xuất hiện', dodge: 'Né đòn' };
export const clock = (s: number) => { const m = Math.floor(s / 60), q = Math.floor(s % 60); return m < 60 ? `${m}:${String(q).padStart(2, '0')}` : `${Math.floor(m / 60)} giờ ${m % 60} phút`; };
/** Nút, dòng trạng thái và bảng tùy chọn của chế độ treo máy. */
export class FarmBar {
  private btn!: HTMLElement; private box!: HTMLElement; private a!: HTMLElement; private b!: HTMLElement; private key = '';
  constructor(private ui: Ui) {}
  private get app() { return this.ui.app; }
  slot() { return this.btn = h('button.slot.farm', { style: 'grid-area:farm', title: 'Treo máy', 'aria-label': 'Treo máy', 'aria-pressed': 'false', onclick: () => this.app.toggleFarm() }, img(menuIcon('farm')), isTouch ? null : h('kbd', {}, 'T')); }
  chip() { this.key = ''; return this.box = h('div.fchip', {}, this.a = h('b'), this.b = h('span'), h('button.ib', { onclick: () => this.ui.open('farm'), 'aria-label': 'Tùy chọn treo máy', title: 'Tùy chọn' }, img(menuIcon('settings'))), h('button.ib', { onclick: () => this.app.stopFarm(), 'aria-label': 'Dừng treo máy', title: 'Dừng (T)' }, img(menuIcon('close')))); }
  tick() {
    const f = this.app.farm, on = !!f; if (this.btn.classList.contains('on') !== on) { this.btn.classList.toggle('on', on); this.btn.setAttribute('aria-pressed', String(on)); this.box.classList.toggle('on', on); } if (!f) return;
    const k = `${Math.floor(f.t)}|${this.app.farmHold > 0}|${!!this.app.auto}|${f.doing}|${f.exp}`; if (k === this.key) return; this.key = k;
    this.a.textContent = `${this.app.farmHold > 0 ? 'Bạn đang điều khiển' : this.app.auto ? 'Đang đi theo nhiệm vụ' : DOING[f.doing]}`; this.b.textContent = `${clock(f.t)}  hạ ${fmt(f.kills)}`;
    const s = this.live; if (s?.isConnected) s.replaceChildren(...this.gains(f));
  }
  private live: HTMLElement | null = null;
  private gains(f: AutoFarm): Child[] & (Node | string)[] { const per = f.t > 20 ? f.exp / f.t * 3600 : 0, c = (t: string, ic?: string) => h('span.chip' + (ic ? '' : '.xp'), {}, ic ? img(ic) : null, t); return [c(clock(f.t)), c(`hạ ${fmt(f.kills)}`), c(`${fmt(f.exp)} exp${per ? `, ${fmt(per)}/giờ` : ''}`), c(fmt(f.gold), miscIcon('gold')), c(fmt(f.stones), miscIcon('stone')), c(`${f.items} món đồ`)]; }
  panel(): Child[] {
    const app = this.app, g = app.game!, c = g.c, o = app.farmOpt, f = app.farm, set = (fn: () => void) => () => { fn(); app.saveFarm(); app.audio.sound('click'); this.ui.render(); };
    const sw = (t: string, d: string, on: boolean, fn: () => void) => h('button.swr' + (on ? '.on' : ''), { role: 'switch', 'aria-checked': String(on), onclick: set(fn) }, h('div', {}, h('b', {}, t), d ? h('small', {}, d) : null), h('i.sw'));
    const seg = <T,>(n: string, v: T, l: [T, string][], fn: (v: T) => void) => h('div.field', {}, h('span', {}, n), h('div.seg', { role: 'radiogroup', 'aria-label': n }, ...l.map(([k, t]) => h('button' + (k === v ? '.on' : ''), { role: 'radio', 'aria-checked': String(k === v), onclick: set(() => fn(k)) }, t))));
    const pot = (n: string, ic: string, v: number, fn: (v: number) => void) => { const s = h('b'), say = (x: number) => { s.textContent = x ? `dưới ${x}%` : 'tắt'; }; say(v); return h('label.field.pt2', { title: n }, img(ic), h('input', { type: 'range', min: 0, max: 90, step: 5, value: v, 'aria-label': n, oninput: (e: Event) => { const x = +(e.target as HTMLInputElement).value; say(x); fn(x); app.saveFarm(); } }), s); };
    const no = AutoFarm.refuse(g), gd = guideOf(g), need = gd.act === 'kill' && gd.mob && gd.map === g.map.id ? mobName(gd.mob, gd.lead ? 2 : 0) : 'Quái nhiệm vụ';
    return [h('div.col.grow', {}, seg<'all' | 'quest'>('Săn', o.who, [['all', 'Mọi yêu thú'], ['quest', need]], v => { o.who = v; }), seg('Phạm vi', o.stay, [[false, 'Cả vùng'], [true, 'Quanh đây']], v => { o.stay = v; if (f) f.anchor(g); }),
      h('div.field', {}, h('span', {}, 'Uống đan'), h('div.pots', {}, pot('Hồi Xuân Đan', miscIcon('hp'), o.hp, v => { o.hp = v; }), pot('Tụ Khí Đan', miscIcon('mp'), o.mp, v => { o.mp = v; }))),
      h('div.field', {}, h('span', {}, 'Chiêu'), h('div.sks', {}, ...CLASSES[c.cls].skills.slice(0, ACTIVE).map((s, i) => h('button.cell' + (o.skills[i] && c.skills[i] ? '.on' : '.dim'), { disabled: !c.skills[i], title: s.name, 'aria-label': s.name, 'aria-pressed': String(o.skills[i]), onclick: set(() => { o.skills[i] = !o.skills[i]; }) }, img(skillIcon(c.cls, i)))))),
      h('div.fend', {}, f ? this.live = h('div.chips.lf', {}, ...this.gains(f)) : h('p.mute', {}, no ?? g.map.name), h('button.btn.big' + (f ? '' : '.gold'), { disabled: !!no && !f, onclick: () => { app.toggleFarm(); if (app.farm) this.ui.close(); else this.ui.render(); } }, f ? 'Dừng' : 'Bắt đầu'))),
    h('div.col.opts', {}, sw('Đánh Tinh Anh', '', o.elite, () => { o.elite = !o.elite; }), sw('Đánh Thủ Lĩnh', '', o.lead, () => { o.lead = !o.lead; }), sw('Nhặt đồ rơi', '', o.loot, () => { o.loot = !o.loot; }), sw('Mặc đồ tốt hơn', '', o.equip, () => { o.equip = !o.equip; }), sw('Phân giải đồ thừa', '', o.junk, () => { o.junk = !o.junk; }))];
  }
  /** Báo cáo khi dừng. */
  report(f: AutoFarm): string { return `${clock(f.t)}, hạ ${fmt(f.kills)} yêu thú, +${fmt(f.exp)} exp, +${fmt(f.gold)} linh tệ${f.items ? `, ${f.items} món đồ` : ''}`; }
}
