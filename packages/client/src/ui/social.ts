import { CLASSES, MAPS, Other, TILE } from '@ctl/shared';
import type { Channel, ChatMsg, PartyInfo } from '../online';
import { isTouch } from '../input'; import { Child, h, img } from './dom'; import type { Ui } from './ui';

const CH: Record<Channel, string> = { khu: 'Khu', nhom: 'Tổ đội', the_gioi: 'Thế giới' };
/** Phần giao diện chỉ có khi chơi mạng: trò chuyện, tổ đội, chuyển khu, báo mất kết nối. */
export class Social {
  private log = h('div.log', { 'aria-live': 'polite' }); private inp = h<HTMLInputElement>('input', { maxlength: 120, autocomplete: 'off', 'aria-label': 'Tin nhắn', enterkeyhint: 'send' }); private tab = h('button.chn', { type: 'button', onclick: () => this.nextCh(), title: 'Đổi kênh' }); private box = h('div.chat', {}, this.log, h('form.say', { onsubmit: (e: Event) => { e.preventDefault(); void this.send(); } }, this.tab, this.inp, h('button.btn', { type: 'submit' }, 'Gửi')));
  private squad = h('div.squad'); private net = h('div.net', { role: 'status' }); private asks = h('div.asks'); private ch: Channel = 'khu'; private zones: { no: number; n: number }[] = []; party: PartyInfo | null = null; private squadKey = ''; private near = '';
  constructor(private ui: Ui) { this.inp.addEventListener('keydown', e => { if (e.key === 'Escape') this.shut(); if (e.key === 'Tab') { e.preventDefault(); this.nextCh(); } }); this.setCh('khu'); }
  private get app() { return this.ui.app; } private get link() { return this.app.link; }
  mount() { return [this.box, this.squad, this.asks, this.net]; }

  // ---------- Trò chuyện ----------
  get typing() { return this.box.classList.contains('open'); }
  open(ch?: Channel) { if (ch) this.setCh(ch); this.app.keys.clear(); this.box.classList.add('open'); this.log.scrollTop = 1e6; this.inp.focus(); }
  shut() { this.box.classList.remove('open'); this.inp.blur(); }
  private setCh(c: Channel) { this.ch = c; this.tab.textContent = CH[c]; this.tab.className = 'chn ' + c; this.inp.placeholder = { khu: 'Nói với mọi người trong khu', nhom: 'Nói với tổ đội', the_gioi: 'Nói với cả máy chủ' }[c]; }
  private nextCh() { this.setCh(this.ch === 'khu' ? (this.party ? 'nhom' : 'the_gioi') : this.ch === 'nhom' ? 'the_gioi' : 'khu'); this.inp.focus(); }
  private async send() {
    const t = this.inp.value.trim(); if (!t) return this.shut(); this.inp.value = ''; if (!isTouch) this.shut();
    const r = await this.link?.chat(this.ch, t).catch(e => (e as Error).message); if (r) { this.line('sys', '', r); if (!this.inp.value) this.inp.value = t; }
  }
  private line(cls: string, who: string, text: string) { const el = h('p.' + cls, {}, who ? h('b', {}, who) : null, text); this.log.append(el); while (this.log.children.length > 60) this.log.firstChild!.remove(); this.log.scrollTop = 1e6; setTimeout(() => el.classList.add('old'), 12000); }
  chat(m: ChatMsg) { this.line(m.ch, m.ch === 'khu' ? m.name : `[${CH[m.ch]}] ${m.name}`, m.text); if (m.ch !== 'the_gioi') this.app.scene.say(m.id === this.link?.id ? 0 : m.id, m.text); }
  info(t: string) { this.line('sys', '', t); }

  // ---------- Tổ đội ----------
  setParty(p: PartyInfo | null) { this.party = p; if (!p && this.ch === 'nhom') this.setCh('khu'); if (this.ui.panel === 'friends') this.ui.render(); }
  invite(from: { id: number; name: string; level: number }) {
    const done = (op: 'accept' | 'decline') => () => { el.remove(); void this.act(op, from.id); }, el = h('div.ask', { role: 'alert' }, h('span', {}, h('b', {}, from.name), ` (cấp ${from.level}) mời bạn vào tổ đội`), h('div.row', {}, h('button.btn.gold', { onclick: done('accept') }, 'Đồng ý'), h('button.btn', { onclick: done('decline') }, 'Từ chối')));
    this.asks.append(el); setTimeout(() => el.remove(), 58_000); this.app.audio.sound('accept');
  }
  private async act(op: Parameters<NonNullable<Ui['app']['link']>['partyDo']>[0], id = 0) { const r = await this.link?.partyDo(op, id).catch(e => (e as Error).message); if (r) this.ui.toast(r); if (this.ui.panel === 'friends') this.ui.render(); }
  private others(): Other[] { const g = this.link?.game; return g ? [...g.others.values()].sort((a, b) => Math.abs(a.x - g.me.x) - Math.abs(b.x - g.me.x)) : []; }
  async openPanel() { this.ui.open('friends'); const z = await this.link?.zones().catch(() => null); if (z) { this.zones = z; if (this.ui.panel === 'friends') this.ui.render(); } }
  panel(): Child[] {
    const L = this.link; if (!L) return []; const p = this.party, boss = !p || p.leader === L.id, map = this.app.game!.map, me = (id: number) => id === L.id;
    const who = (o: { name: string; cls: keyof typeof CLASSES; level: number }, sub: string, robe = 0, weapon = 0) => [img(this.ui.heroShot(o.cls, robe, weapon)), h('div', {}, h('b', {}, o.name), h('small', {}, `${CLASSES[o.cls].name}, cấp ${o.level}. ${sub}`))];
    const list = this.others().filter(o => !p || o.party !== p.id), free = (o: Other) => !o.party && boss && (p?.members.length ?? 1) < 6; const zs = [...this.zones]; if (!zs.some(z => z.no === L.no)) zs.push({ no: L.no, n: this.others().length + 1 }); let next = 1; while (zs.some(z => z.no === next)) next++; zs.sort((a, b) => a.no - b.no);
    return [h('div.col.grow', {}, h('div.row.sb', {}, h('h3', {}, p ? `Tổ đội ${p.members.length}/6` : 'Tổ đội'), p && h('button.btn', { onclick: () => void this.act('leave') }, 'Rời đội')),
      ...(p ? p.members.map(m => h('div.pal', {}, ...who(m, !m.map ? 'Đang ngoại tuyến' : `${MAPS[m.map].name}${m.no ? `, khu ${m.no}` : ''}${m.id === p.leader ? '. Đội trưởng' : ''}`), boss && !me(m.id) ? h('button.btn', { onclick: () => void this.act('kick', m.id) }, 'Mời ra') : null)) : [h('p.mute', {}, 'Chưa có đội. Mời người đứng gần để cùng đánh: chia exp, chung tiến độ nhiệm vụ và được thưởng thêm 15% cho mỗi đồng đội.')]),
      h('h3', {}, 'Người ở gần'), ...(list.length ? list.slice(0, 12).map(o => h('div.pal', {}, ...who(o, o.party ? 'Đã có đội' : 'Chưa có đội', o.robe, o.weapon), free(o) ? h('button.btn.gold', { onclick: () => void this.act('invite', o.char) }, 'Mời vào đội') : null)) : [h('p.mute', {}, p ? 'Quanh đây không có ai ngoài đội.' : 'Quanh đây không có ai.')])),
    h('div.col.det', {}, h('h3', {}, map.name), h('p.mute', {}, 'Mỗi khu là một bản sao của vùng đất, chứa tối đa 30 người. Đổi khu khi bãi quái quá đông.'), ...zs.map(z => h('div.zone' + (z.no === L.no ? '.here' : ''), {}, h('b', {}, `Khu ${z.no}`), h('small', {}, `${z.n}/30 người`), z.no === L.no ? h('span', {}, 'Đang ở đây') : h('button.btn', { disabled: z.n >= 30, onclick: () => void this.go(z.no) }, 'Chuyển'))), h('button.btn', { onclick: () => void this.go(next) }, `Mở khu ${next}`))];
  }
  private async go(no: number) { const r = await this.link?.switchTo(no).catch(e => (e as Error).message); if (r) this.ui.toast(r, 'warn'); else if (this.ui.panel === 'friends') this.ui.close(); }

  // ---------- Kết nối ----------
  state(s: 'on' | 'move' | 'retry' | 'off', why = '') {
    this.net.className = 'net ' + s; if (s === 'retry') this.net.replaceChildren(h('b', {}, 'Mất kết nối'), h('span', {}, 'Đang nối lại, nhân vật vẫn được giữ chỗ')); if (s === 'move') this.net.replaceChildren(h('b', {}, 'Đang chuyển khu'));
    if (s === 'off') { const b = h('button.btn.gold', { onclick: () => location.reload() }, 'Về màn hình chính'); this.net.replaceChildren(h('b', {}, 'Đã rời game'), h('span', {}, why), b); b.focus(); }
  }
  /** Gọi mỗi khung hình. */
  tick() {
    const L = this.link; if (!L) return; const ms = this.party?.members.filter(m => m.id !== L.id) ?? [], key = JSON.stringify([ms, L.no]); if (key !== this.squadKey) { this.squadKey = key; document.getElementById('ui')!.style.setProperty('--sq', String(ms.length)); this.squad.replaceChildren(...ms.map(m => { const here = m.map === this.app.game!.c.map && m.no === L.no; return h('button.mate' + (here ? '' : '.far'), { onclick: () => void this.openPanel() }, h('b', {}, m.name), h('small', {}, `cấp ${m.level}`), h('i', {}, h('u', { style: `transform:scaleX(${m.hp / 100})` })), here ? null : h('small.wh', {}, m.map ? `${MAPS[m.map].name}${m.no ? `, khu ${m.no}` : ''}` : 'Ngoại tuyến')); })); }
    if (this.ui.panel === 'friends') { const n = this.others().map(o => o.id + o.party).join(); if (n !== this.near) { this.near = n; this.ui.render(); } }
  }
  /** Người chơi khác ở điểm được bấm. */
  at(x: number, y: number) { return this.others().find(o => Math.abs(o.x - x) < 12 && y < o.y + 4 && y > o.y - 2 * TILE - 8); }
}
