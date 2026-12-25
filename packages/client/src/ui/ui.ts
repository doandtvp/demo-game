import { CHAPTERS, CLASSES, ClassId, createCharacter, currentQuest, currentStep, Element, ELEMENTS, expNeed, GameEvent, isBetter, isPerfect, itemName, MAP_ORDER, MAPS, MOBS, NPCS, NpcId, power, QUALITIES, QUESTS, realmName, Rng, secretsOf, stepCount, stepGoal as goalOf, Talk } from '@ctl/shared';
import type { App } from '../app'; import { load } from '../app';
import { fxArt, hills, mist, sun } from '../art/env'; import { heroStrip } from '../art/hero'; import { itemIcon, miscIcon, skillIcon } from '../art/icons'; import { npcSheet, portrait } from '../art/mobs';
import { isTouch } from '../input'; import { Child, fmt, h, img } from './dom'; import { PanelId, Panels } from './panels'; import { Social } from './social'; import type { CharInfo } from '../online'; import { Px } from '../art/px';

const root = document.getElementById('ui')!;
export class Ui {
  private hud = h('div.hud'); private modal = h('div.modal'); private toasts = h('div.toasts', { 'aria-live': 'polite' }); private banner = h('div.banner'); private e: Record<string, HTMLElement> = {}; private txt = new Map<HTMLElement, string>(); private panels: Panels; social: Social; private raf = 0; private mm!: HTMLCanvasElement; private mmKey = ''; private mmBase: HTMLCanvasElement | null = null;
  private dialog: { npc: NpcId; talk: Talk; i: number; typed: number; timer: number; el: HTMLElement; sent?: boolean } | null = null; private queue: (() => void)[] = []; private tips = new Set<string>(); private portraits = new Map<string, string>(); panel: PanelId | null = null; private titleOn = false; private cardOn = false; blockT = 0;
  constructor(public app: App) { root.append(this.hud, this.toasts, this.banner, this.modal); this.panels = new Panels(this); this.social = new Social(this); app.keys.enter = () => { if (!app.link) return false; this.social.open(); return true; }; app.keys.onUi = k => this.key(k); this.hud.addEventListener('click', () => (document.activeElement as HTMLElement | null)?.blur()); /* nút trên HUD không giữ tiêu điểm, kẻo phím cách bấm lại nút */ try { for (const t of JSON.parse(localStorage.getItem('ctl-tips') ?? '[]')) this.tips.add(t); } catch { /* bỏ qua */ } }
  get blocking() { return this.titleOn || !!this.dialog || !!this.panel || this.cardOn; }
  private key(k: string) {
    if (this.titleOn) return; if (this.dialog) { if (k === 'use' || k === 'esc') this.advance(); return; } if (this.cardOn) { if (k === 'use' || k === 'esc') this.closeCard(); return; }
    if (k === 'esc') return this.panel ? this.close() : this.open('settings'); if (k === 'auto') return this.app.toggleAuto(); if (k.startsWith('p_')) { const p = k.slice(2) as PanelId; if (p === 'friends') { if (!this.app.link) return; if (this.panel !== p) { if (!this.blocking && !this.app.game?.trib) void this.social.openPanel(); return; } } if (this.panel === p) this.close(); else if (this.app.game && !this.app.game.trib && this.app.game.deadT <= 0) this.open(p); }
  }

  // ---------- Màn hình mở đầu ----------
  title() {
    this.titleOn = true; const save = load(), el = this.front('', h('button.btn.big.gold', { onclick: () => void this.online() }, 'Chơi mạng', h('small', {}, 'Cùng đạo hữu khác')), h('button.btn.big', { onclick: () => this.solo() }, 'Chơi một mình', h('small', {}, save ? `${save.name}, ${realmName(save.level)}` : 'Không cần tài khoản')), h('p.ver', {}, 'Bản demo 0.2')); el.querySelector('button')!.focus();
  }
  private front(cls: string, ...k: Child[]) { const el = h('div.title', {}, this.scenery(), h('div.title-in' + cls, {}, h('h1', {}, 'Cửu Thiên Lộ'), h('p.sub', {}, 'Chín tầng trời, chín lần hỏi'), ...k)); this.modal.replaceChildren(el); return el; }
  private solo() {
    const save = load(), el = h('div.title', {}, this.scenery(), h('div.title-in', {}, h('h1', {}, 'Cửu Thiên Lộ'), h('p.sub', {}, 'Chín tầng trời, chín lần hỏi'),
      save && h('button.btn.big.gold', { onclick: () => this.begin(save) }, 'Tiếp tục', h('small', {}, `${save.name}, ${realmName(save.level)}`)),
      h('button.btn.big', { onclick: () => { if (!save || confirm(`Bắt đầu lại sẽ xóa nhân vật ${save.name}. Tiếp tục?`)) this.create(); } }, 'Nhân vật mới'), h('p.ver', {}, 'Tiến trình được lưu trên trình duyệt này.'), h('button.btn', { onclick: () => this.title() }, 'Quay lại')));
    this.modal.replaceChildren(el); el.querySelector('button')!.focus();
  }
  // ---------- Tài khoản ----------
  private async online() {
    const api = this.app.api; api.token = localStorage.getItem('ctl-token') ?? ''; if (!api.token) return this.sign();
    this.front('', h('p.wait', { role: 'status' }, 'Đang nối tới máy chủ…')); try { this.roster(await api.list()); } catch (e) { if ((e as { status?: number }).status === 401) return this.sign(); this.offline((e as Error).message); }
  }
  private offline(why: string) { this.front('', h('p.wait', { role: 'alert' }, why), h('button.btn.gold', { onclick: () => void this.online() }, 'Thử lại'), h('button.btn', { onclick: () => this.title() }, 'Quay lại')).querySelector('button')!.focus(); }
  private sign() {
    const u = h<HTMLInputElement>('input', { name: 'username', autocomplete: 'username', maxlength: 20, spellcheck: 'false', autocapitalize: 'none', value: localStorage.getItem('ctl-user') ?? '' }), p = h<HTMLInputElement>('input', { name: 'password', type: 'password', autocomplete: 'current-password', maxlength: 72 }), err = h('p.err', { role: 'alert' });
    let busy = false; const go = async (kind: 'login' | 'register') => { if (busy) return; busy = true; err.textContent = ''; try { await this.app.api.sign(kind, u.value, p.value); localStorage.setItem('ctl-token', this.app.api.token); localStorage.setItem('ctl-user', u.value); this.roster(await this.app.api.list()); } catch (e) { err.textContent = (e as Error).message; } busy = false; };
    this.front('.form', h('form.signin', { onsubmit: (e: Event) => { e.preventDefault(); void go('login'); } }, h('label.field', {}, h('span', {}, 'Tên đăng nhập'), u), h('label.field', {}, h('span', {}, 'Mật khẩu'), p), err, h('div.row', {}, h('button.btn', { type: 'button', onclick: () => void go('register') }, 'Tạo tài khoản'), h('button.btn.gold', { type: 'submit' }, 'Đăng nhập')), h('small', {}, 'Tên từ 4 ký tự, mật khẩu từ 8 ký tự. Bản demo chưa có cách lấy lại mật khẩu, hãy ghi nhớ.')), h('button.btn', { onclick: () => this.title() }, 'Quay lại')); (u.value ? p : u).focus();
  }
  private roster(list: CharInfo[], note = '') {
    if (!list.length && !note) return this.create(true); const err = h('p.err', { role: 'alert' }, note); let busy = false;
    const play = async (c: CharInfo) => { if (busy) return; busy = true; err.textContent = ''; el.querySelector('.roster')!.classList.add('busy'); try { await this.app.join(c.id); this.enterHud(); } catch (e) { busy = false; el.querySelector('.roster')!.classList.remove('busy'); err.textContent = (e as Error).message; } };
    const kill = async (c: CharInfo) => { if (!confirm(`Xóa vĩnh viễn nhân vật ${c.name}, cấp ${c.level}?`)) return; try { await this.app.api.remove(c.id); this.roster(await this.app.api.list(), ' '); } catch (e) { err.textContent = (e as Error).message; } };
    const el = this.front('.wide', h('div.roster', {}, ...list.map(c => h('div.hero', {}, h('button.pick', { onclick: () => void play(c) }, img(this.heroShot(c.cls, c.robe, c.weapon)), h('b', {}, c.name), h('small', {}, `${CLASSES[c.cls].name}, ${c.realm}`), h('small', {}, MAPS[c.map].name)), h('button.del', { onclick: () => void kill(c), 'aria-label': `Xóa ${c.name}` }, 'Xóa'))), ...(list.length < 3 ? [h('button.hero.new', { onclick: () => this.create(true) }, 'Tạo nhân vật')] : [])), err,
      h('div.row', {}, h('button.btn', { onclick: () => this.title() }, 'Quay lại'), h('button.btn', { onclick: () => { void this.app.api.call('POST', '/logout', {}).catch(() => {}); this.app.api.token = ''; localStorage.removeItem('ctl-token'); this.sign(); } }, 'Đăng xuất'))); el.querySelector('button')!.focus();
  }
  private sceneryEl: HTMLElement | null = null;
  /** Cảnh mở đầu: núi, sương và người ngự kiếm, dựng từ chính hình vẽ trong game. */
  private scenery() {
    if (this.sceneryEl) return this.sceneryEl; const bg = (c: HTMLCanvasElement, k: string) => h('i.' + k, { style: `background-image:url(${c.toDataURL()})` });
    return this.sceneryEl = h('div.scenery', { 'aria-hidden': 'true' }, h('div.sun', {}, img(sun('#fff0c0').toDataURL())), bg(hills('village', 0), 'h0'), bg(mist('clouds'), 'm0'), bg(hills('village', 1), 'h1'), h('div.rider', {}, img(this.heroShot('kiem', 2, 0, 21)), img(fxArt().flysword.toDataURL())), bg(hills('village', 2), 'h2'), bg(mist('clouds'), 'm1'));
  }
  private create(net = false) {
    let cls: ClassId = 'kiem', el: Element = 'hoa', sent = false; const name = h<HTMLInputElement>('input', { maxlength: 14, placeholder: 'Đạo hiệu của ngươi', 'aria-label': 'Tên nhân vật', autocomplete: 'off', spellcheck: 'false' }), body = h('div.create-in'), err = h('p.err', { role: 'alert' });
    const go = () => { const n = name.value.trim(); if (n.length < 2) { err.textContent = 'Đạo hiệu cần ít nhất 2 ký tự.'; name.focus(); return; } if (net) { if (sent) return; sent = true; this.app.api.create(n, cls, el).then(() => this.app.api.list()).then(l => this.roster(l), e => { sent = false; err.textContent = (e as Error).message; }); return; } this.begin(createCharacter(n, cls, el, new Rng(Date.now() & 0x7fffffff))); }; name.addEventListener('keydown', e => e.key === 'Enter' && go());
    const draw = () => body.replaceChildren(h('h2', {}, 'Bước vào tiên lộ'), h('label.field', {}, h('span', {}, 'Đạo hiệu'), name), err,
      h('div.cls', { role: 'radiogroup', 'aria-label': 'Đạo tu' }, ...(['kiem', 'phap'] as ClassId[]).map(k => { const d = CLASSES[k]; return h('button.clsc' + (k === cls ? '.on' : ''), { role: 'radio', 'aria-checked': String(k === cls), style: `--c:${d.color}`, onclick: () => { cls = k; draw(); } }, img(this.heroShot(k, 2, 2, 12)), h('div', {}, h('b', {}, d.name), h('em', {}, d.tagline), h('p', {}, d.desc), h('div.sk', {}, ...d.skills.map((s, i) => h('span', { title: s.desc }, img(skillIcon(k, i)), s.name))))); })),
      h('div.roots', { role: 'radiogroup', 'aria-label': 'Linh căn' }, h('span', {}, 'Linh căn'), ...(Object.keys(ELEMENTS) as Element[]).map(k => h('button' + (k === el ? '.on' : ''), { role: 'radio', 'aria-checked': String(k === el), style: `--c:${ELEMENTS[k].color}`, onclick: () => { el = k; draw(); } }, ELEMENTS[k].name)), h('small', {}, ELEMENTS[el].desc + ' Khắc hệ gây thêm 15% sát thương.')),
      h('div.row', {}, h('button.btn', { onclick: () => (net ? void this.online() : this.solo()) }, 'Quay lại'), h('button.btn.gold', { onclick: go }, 'Nhập thế')));
    draw(); this.modal.replaceChildren(h('div.title.create', {}, this.scenery(), body)); name.focus();
  }
  heroShot(cls: ClassId, robe: number, weapon: number, frame = 0) { const k = `h${cls}${robe}${weapon}${frame}`; let v = this.portraits.get(k); if (!v) { const p = new Px(52, 46); p.g.drawImage(heroStrip({ cls, robe, weapon }), -frame * 52, 0); this.portraits.set(k, v = p.c.toDataURL()); } return v; }
  private begin(c: Parameters<App['start']>[0]) { this.enterHud(() => this.app.start(c)); }
  private enterHud(f = () => {}) { this.titleOn = false; this.modal.replaceChildren(); this.buildHud(); f(); this.app.refreshGuide(); cancelAnimationFrame(this.raf); const loop = () => { this.tick(); this.raf = requestAnimationFrame(loop); }; loop(); }

  // ---------- HUD ----------
  private buildHud() {
    const e = this.e, app = this.app, bar = (k: string, c: string) => h('div.bar.' + c, {}, e[k + 'B'] = h('i'), e[k + 'T'] = h('span')); const hold = (k: string, el: HTMLElement) => { el.addEventListener('pointerdown', ev => { ev.preventDefault(); if (!this.blocking) app.keys.press(k); }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(n, () => app.keys.release(k)); return el; };
    const slot = (k: string, icon: string, key: string, name: string, cls = '') => hold(k, e['b_' + k] = h('button.slot' + cls, { 'aria-label': name, title: name }, img(icon), h('i.cd'), h('u'), isTouch ? null : h('kbd', {}, key), h('em')));
    const menu = (p: PanelId, t: string, key: string) => e['m_' + p] = h('button.mi', { onclick: () => this.key('p_' + p) }, t, isTouch ? null : h('kbd', {}, key));
    this.hud.replaceChildren(
      h('div.me', { onclick: () => this.key('p_stats') }, e.face = h('div.face'), h('div.mei', {}, h('div.nm', {}, e.name = h('b'), e.realm = h('span')), bar('hp', 'hp'), bar('mp', 'mp'), bar('xp', 'xp'), h('div.cash', {}, img(miscIcon('gold')), e.gold = h('span'), img(miscIcon('stone')), e.stone = h('span'), e.pow = h('span.pow')))),
      h('div.right', {}, h('div.mm', { onclick: () => this.key('p_map') }, this.mm = h<HTMLCanvasElement>('canvas', { width: 150, height: 74 }), e.mapn = h('span')), e.track = h('div.track', {}, h('div.trk-h', {}, e.chap = h('small'), e.qt = h('b')), e.qo = h('p'), e.qp = h('div.qp', {}, h('i')), e.tip = h('p.tip'), e.go = h('button.go', { onclick: () => app.toggleAuto() }, 'Chỉ đường')), e.bounty = h('div.bnty')),
      e.boss = h('div.boss', {}, h('b'), h('div.bar.hp', {}, h('i'), h('span'))), e.trib = h('div.tribh'), e.use = hold('use', h('button.use')), e.hint = h('div.hint'),
      h('div.menu', {}, menu('bag', 'Hành trang', 'B'), menu('stats', 'Nhân vật', 'C'), menu('skills', 'Kỹ năng', 'K'), menu('quests', 'Nhiệm vụ', 'N'), menu('map', 'Bản đồ', 'M'), app.link && menu('friends', 'Đạo hữu', 'P'), app.link && isTouch && h('button.mi', { onclick: () => this.social.open() }, 'Trò chuyện'), h('button.mi', { onclick: () => this.key('esc'), 'aria-label': 'Cài đặt' }, 'Cài đặt')),
      h('div.hot' + (isTouch ? '.touch' : ''), {}, slot('hp', miscIcon('hp'), 'Q', 'Hồi Xuân Đan', '.pot'), slot('mp', miscIcon('mp'), 'R', 'Tụ Khí Đan', '.pot'), ...[0, 1, 2].map(i => slot('s' + i, skillIcon('kiem', i), 'UIO'[i], 'Kỹ năng')), slot('dash', miscIcon('dash'), 'L', 'Thân Pháp'), slot('fly', miscIcon('fly'), 'F', 'Ngự kiếm'), slot('attack', miscIcon('attack'), 'J', 'Đánh', '.atk'), isTouch ? slot('jump', miscIcon('jump'), '', 'Nhảy', '.jmp') : null), ...(isTouch ? [this.stick()] : []), e.dead = h('div.deadv'), ...(app.link ? this.social.mount() : [])); this.hud.classList.toggle('online', !!app.link);
  }
  private stick() {
    const nub = h('i'), el = h('div.stick', {}, nub), s = this.app.keys.stick; const mv = (ev: PointerEvent) => { const r = el.getBoundingClientRect(), R = r.width / 2; let x = (ev.clientX - r.left - R) / R, y = (ev.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } s.x = x; s.y = y; nub.style.transform = `translate(${x * R * 0.6}px,${y * R * 0.6}px)`; };
    el.addEventListener('pointerdown', ev => { el.setPointerCapture(ev.pointerId); mv(ev); }); el.addEventListener('pointermove', ev => el.hasPointerCapture(ev.pointerId) && mv(ev)); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { s.x = s.y = 0; nub.style.transform = ''; }); return el;
  }
  private set(el: HTMLElement, v: string) { if (this.txt.get(el) !== v) { this.txt.set(el, v); el.textContent = v; } }
  private w(el: HTMLElement, k: number) { const v = `scaleX(${Math.max(0, Math.min(1, k)).toFixed(3)})`; if (el.style.transform !== v) el.style.transform = v; }
  private tick() {
    const g = this.app.game; if (!g || !this.e.name) return; const c = g.c, s = g.stats, e = this.e, xp = expNeed(c.level);
    this.set(e.name, c.name); this.set(e.realm, isPerfect(c) ? 'Luyện Khí viên mãn' : realmName(c.level)); this.w(e.hpB, c.hp / s.hp); this.set(e.hpT, `${fmt(Math.ceil(c.hp))} / ${fmt(s.hp)}`); this.w(e.mpB, c.mp / s.mp); this.set(e.mpT, `${fmt(c.mp)} / ${fmt(s.mp)}`); this.w(e.xpB, c.exp / xp); this.set(e.xpT, `${Math.floor(c.exp / xp * 100)}%`); this.set(e.gold, fmt(c.gold)); this.set(e.stone, fmt(c.stones)); this.set(e.pow, `Chiến lực ${fmt(power(c))}`);
    const face = c.cls + (c.equip.ao?.tier ?? 0); if (e.face.dataset.k !== face) { e.face.dataset.k = face; e.face.replaceChildren(img(this.heroShot(c.cls, c.equip.ao?.tier ?? 0, 0))); [0, 1, 2].forEach(i => { (e['b_s' + i].firstChild as HTMLImageElement).src = skillIcon(c.cls, i); e['b_s' + i].title = CLASSES[c.cls].skills[i].name; }); }
    const cd = (k: string, t: number, max: number, off: boolean, n = '') => { const b = e['b_' + k], p = t > 0 ? t / max : 0; (b.children[1] as HTMLElement).style.transform = `scaleY(${p.toFixed(2)})`; this.set(b.children[2] as HTMLElement, t > 0.05 ? (t < 1 ? t.toFixed(1) : String(Math.ceil(t))) : ''); b.classList.toggle('off', off); this.set(b.lastChild as HTMLElement, n); };
    cd('hp', g.potCd[0], 6, !c.hpPot, String(c.hpPot)); cd('mp', g.potCd[1], 6, !c.mpPot, String(c.mpPot)); [0, 1, 2].forEach(i => { const d = CLASSES[c.cls].skills[i]; cd('s' + i, g.cds[i], d.cd, !c.skills[i] || c.mp < d.mp, c.skills[i] ? '' : `Cấp ${d.level}`); }); cd('dash', g.me.dashCd, 1.1, false); cd('attack', 0, 1, false); e.b_fly.style.display = c.canFly ? '' : 'none'; e.b_fly.classList.toggle('on', g.me.flying); e.b_fly.classList.toggle('off', !g.map.allowFly);
    const boss = g.mobs.find(m => (m.type === 'lang_vuong' || m.type === 'tam_ma') && g.active(m) && m.aggro); e.boss.classList.toggle('on', !!boss); if (boss) { this.set(e.boss.firstChild as HTMLElement, boss.def.name + (boss.phase ? ', cuồng nộ' : '')); this.w(e.boss.querySelector('i')!, boss.hp / boss.st.hp); this.set(e.boss.querySelector('span')!, `${fmt(Math.max(0, boss.hp))}`); }
    e.trib.classList.toggle('on', !!g.trib && !g.trib.over); if (g.trib) this.set(e.trib, g.trib.wave === 0 ? 'Mây kiếp đang tụ' : `Đợt ${g.trib.wave} / 3${g.trib.wave === 3 ? ', chế ngự Tâm Ma' : ''}`);
    const n = g.deadT > 0 || g.trib ? null : g.nearby(); e.use.classList.toggle('on', !!n); if (n) this.set(e.use, (isTouch ? '' : 'E   ') + (n.kind === 'npc' ? `Nói chuyện với ${NPCS[n.npc].name}` : n.kind === 'portal' ? `Đi tới ${MAPS[n.p.to].name}` : { herb: 'Hái Linh Thảo', chest: 'Mở rương', stele: 'Đọc bia', lamp: 'Thắp linh đăng', board: 'Xem lệnh treo thưởng', altar: 'Bước lên Vọng Thiên Đài', jade: 'Nhặt mảnh ngọc', bell: '', ring: '' }[n.prop.kind]));
    e.dead.classList.toggle('on', g.deadT > 0); if (g.deadT > 0) this.set(e.dead, `Trọng thương. Tỉnh lại sau ${Math.ceil(g.deadT)}`);
    e.m_stats.classList.toggle('dot', c.free > 0); e.m_skills.classList.toggle('dot', c.skillPts > 0 && [0, 1, 2].some(i => c.level >= CLASSES[c.cls].skills[i].level && c.skills[i] < 5)); e.m_bag.classList.toggle('dot', c.bag.some(i => isBetter(c, i)));
    this.tracker(); this.minimap(); this.tutorial(); this.social.tick();
  }
  private tracker() {
    const g = this.app.game!, c = g.c, e = this.e, gd = this.app.gd; if (!gd) return; const q = currentQuest(c), o = currentStep(c);
    e.track.style.display = g.trib ? 'none' : ''; this.set(e.chap, q ? `${CHAPTERS[q.chapter].name}. ${CHAPTERS[q.chapter].title}` : 'Tự do rèn luyện'); this.set(e.qt, gd.title); let p = 0, m = 0; if (o) { p = stepCount(c, o); m = goalOf(o); }
    const grind = gd.act === 'grind'; if (grind) { p = Math.floor(c.exp); m = expNeed(c.level); } this.set(e.qo, grind ? gd.text : m > 1 ? `${gd.text} (${p}/${m})` : gd.text); e.qp.style.display = m > 1 ? '' : 'none'; if (m) this.w(e.qp.firstChild as HTMLElement, p / m); this.set(e.tip, gd.tip ?? ''); e.tip.style.display = gd.tip ? '' : 'none';
    e.track.classList.toggle('ready', c.quest.state === 'ready'); const ui = gd.act === 'ui' && gd.ui !== 'forge'; this.set(e.go, this.app.auto ? 'Dừng lại' : ui ? 'Mở ngay' : isTouch ? 'Chỉ đường' : 'Chỉ đường (G)'); e.go.style.display = gd.act === 'none' ? 'none' : ''; e.go.classList.toggle('on', !!this.app.auto);
    const b = c.bounty; e.bounty.classList.toggle('on', !!b && !g.trib); if (b) this.set(e.bounty, `Lệnh treo thưởng: ${MOBS[b.mob].name} ${b.done}/${b.n}`);
  }
  private minimap() {
    const g = this.app.game!, m = g.map, W = 150, H = 74, T = m.tiles, x = this.mm.getContext('2d')!; if (this.mmKey !== m.id) { this.mmKey = m.id; this.set(this.e.mapn, m.name); const b = this.mmBase = document.createElement('canvas'); b.width = T.w * 2; b.height = T.h * 2; const y = b.getContext('2d')!; for (let r = 0; r < T.h; r++) for (let k = 0; k < T.w; k++) { const t = T.tiles[r * T.w + k]; if (t) { y.fillStyle = t === 1 ? '#4a6a68' : '#9fc4b0'; y.fillRect(k * 2, r * 2, 2, t === 1 ? 2 : 1); } } }
    const px = g.me.x / 8, py = g.me.y / 8, ox = Math.max(0, Math.min(T.w * 2 - W, px - W / 2)), oy = Math.max(0, Math.min(T.h * 2 - H, py - H / 2)); x.clearRect(0, 0, W, H); x.drawImage(this.mmBase!, -ox, T.h * 2 < H ? H - T.h * 2 : -oy); const yy = (v: number) => v - (T.h * 2 < H ? T.h * 2 - H : oy), dot = (a: number, b: number, c: string, s = 3) => { x.fillStyle = c; x.fillRect(Math.round(a * 2 - ox - s / 2), Math.round(yy(b * 2) - s), s, s); };
    for (const k of g.mobs) if (g.active(k) && k.type !== 'moc_nhan') dot(k.b.x / 16, k.b.y / 16, k.elite ? '#ffb84d' : '#e0605a', k.elite ? 4 : 2); for (const p of m.portals) dot(p.x, p.y, '#8ad8ff', 4); for (const p of m.props) if (p.kind === 'board') dot(p.x, p.y, '#c9a070'); const w = this.app.way; if (w && Math.floor(performance.now() / 350) % 2) dot(w.x, w.y, '#ffd24a', 5); const L = this.app.link; if (L?.game) { for (const o of L.game.others.values()) dot(o.x / 16, o.y / 16, o.party && o.party === L.game.party ? '#7dff9a' : '#a9c8ff', 3); this.set(this.e.mapn, g.trib ? m.name : `${m.name}, khu ${L.no}`); } dot(g.me.x / 16, g.me.y / 16, '#ffffff', 4);
  }
  /** Gợi ý thao tác, chỉ hiện đúng lúc cần và mỗi loại một lần. */
  private tutorial() {
    const g = this.app.game!, c = g.c, q = c.quest.i, a = c.quest.state === 'active'; let id = '', t = ''; const k = (d: string, m: string) => isTouch ? m : d;
    const done = (n: string) => { if (!this.tips.has(n)) { this.tips.add(n); localStorage.setItem('ctl-tips', JSON.stringify([...this.tips])); } }; if (Math.abs(g.me.vx) > 50) this.blockT += 1; if (this.blockT > 50) done('move');
    if (g.me.y < g.safe.y - 20) done('jump'); if (g.comboT > 0) done('atk'); if (g.me.dashT > 0) done('dash');
    if (q === 0 && !this.tips.has('move')) { id = 'move'; t = k('Bấm A và D để di chuyển, E để nói chuyện', 'Dùng cần điều khiển bên trái để di chuyển'); } else if (q === 1 && a && !this.tips.has('atk')) { id = 'atk'; t = k('Giữ J để đánh liên hoàn. Nhân vật tự áp sát mục tiêu', 'Giữ nút kiếm để đánh liên hoàn'); }
    else if (q === 4 && a && !this.tips.has('jump')) { id = 'jump'; t = k('Bấm W hoặc Space để nhảy. Giữ S rồi nhảy để tụt xuống bậc dưới', 'Bấm nút mũi tên để nhảy lên bậc đá'); } else if (q === 5 && a && !this.tips.has('dash')) { id = 'dash'; t = k('Bấm L để lướt xuyên qua đòn húc', 'Bấm nút lướt để xuyên qua đòn húc'); } else if (q === 10 && a && c.quest.count === 0) { id = 'dj'; t = 'Đang ở trên không, bấm nhảy thêm lần nữa'; } else if (q === 18 && a && g.map.id === 'van_hai' && !g.me.flying) { id = 'fly'; t = k('Bấm F để ngự kiếm, W và S để lên xuống', 'Bấm nút kiếm bay để ngự kiếm'); }
    this.e.hint.classList.toggle('on', !!id && !this.blocking); if (id) this.set(this.e.hint, t);
  }

  // ---------- Thông báo ----------
  toast(t: string, kind = '', icon?: string) { const el = h('div.toast' + (kind ? '.' + kind : ''), {}, icon ? img(icon) : null, h('span', {}, t)); this.toasts.append(el); while (this.toasts.children.length > 5) this.toasts.firstChild!.remove(); setTimeout(() => el.classList.add('out'), 2600); setTimeout(() => el.remove(), 3000); }
  private bn: string[][] = []; private bnOn = false;
  private show(big: string, small = '', cls = '') { if (cls === 'map') { this.bn = this.bn.filter(b => b[2] !== 'map'); if (this.bnOn && this.banner.classList.contains('map')) { this.banner.replaceChildren(h('b', {}, big), h('span', {}, small)); return; } } this.bn.push([big, small, cls]); if (!this.bnOn) this.nextBanner(); }
  private nextBanner() { const b = this.bn.shift(); if (!b) { this.bnOn = false; return; } this.bnOn = true; this.banner.className = 'banner on ' + b[2]; this.banner.replaceChildren(h('b', {}, b[0]), h('span', {}, b[1])); setTimeout(() => { this.banner.className = 'banner'; setTimeout(() => this.nextBanner(), 260); }, this.bn.length ? 1300 : 2100); }
  on(e: GameEvent) {
    const g = this.app.game!, c = g.c;
    switch (e.t) {
      case 'talk': this.talk(e.npc); break; case 'board': this.open('board'); break; case 'altar': this.open('altar'); break; case 'warn': this.toast(e.text, 'warn'); break; case 'locked': this.toast(e.text, 'warn'); this.app.stopAuto(); break;
      case 'loot': if (e.k === 'item') this.toast(`${itemName(e.item!)} (${QUALITIES[e.item!.quality].name})`, 'q' + e.item!.quality, itemIcon(e.item!)); else if (e.k === 'stone') this.toast(`Linh tinh +${e.n}`, '', miscIcon('stone')); break;
      case 'note': if (e.note.kind === 'ready') this.show('Hoàn thành mục tiêu', e.note.text, 'ok'); else if (e.note.kind === 'progress') this.toast(e.note.text, 'quest'); break;
      case 'level': if (c.level === 11 && c.realm) this.show('Trúc Cơ thành công', 'Sinh lực và sát thương tăng mạnh', 'realm'); else this.show(realmName(e.level), '+10 điểm tiềm năng, +1 điểm kỹ năng', 'lvl'); break;
      case 'bounty': this.show('Xong lệnh treo thưởng', `+${fmt(e.b.exp)} exp, +${fmt(e.b.gold)} linh tệ, +${e.b.stones} linh tinh`, 'ok'); break; case 'secret': this.queue.push(() => this.secretCard(e.prop.secret!)); this.flush(); break; case 'spawnElite': this.toast(`Tinh Anh ${e.name} vừa xuất hiện!`, 'elite'); break;
      case 'map': if (e.id !== 'do_kiep') this.show(MAPS[e.id].name, e.first ? `${MAPS[e.id].sub}. Vùng đất mới!` : MAPS[e.id].sub, 'map'); break; case 'prop': if (e.prop.id === 'stele_tl') this.toast('"Sói đen nuốt ngọc, linh mạch hóa đục. Tìm người gác rừng."', 'quest'); if (e.prop.kind === 'herb') this.toast('+8 linh tệ', '', miscIcon('gold')); break;
      case 'accept': { const q = currentQuest(c)!; if (q.id === 'q11') this.toast('Lĩnh ngộ Khinh Công: nhảy hai lần', 'elite'); if (q.id === 'q19') this.toast('Lĩnh ngộ Ngự Kiếm Thuật', 'elite'); if (QUESTS.findIndex(k => k.chapter === q.chapter) === c.quest.i) this.queue.push(() => this.chapter(q.chapter)); break; }
      case 'reward': this.queue.push(() => this.rewardCard(e.r)); break; case 'trib': if (e.k === 'wave') this.show(['', 'Đợt một: Vấn Tâm', 'Đợt hai: Vấn Đạo', 'Đợt ba: Tâm Ma'][e.wave!], ['', 'Rời khỏi vệt sáng trước khi sét đánh', 'Tìm khe trống giữa các tia sét', 'Đánh bại chính mình'][e.wave!], 'realm'); if (e.k === 'lose') this.show('Thiên kiếp thất bại', 'Mất 10% linh khí. Dưỡng sức rồi thử lại', 'bad'); if (e.k === 'win') this.show('Tâm ma tan biến', 'Trời quang mây tạnh', 'realm'); break;
      case 'boss': this.toast(e.k === 'rage' ? 'Lang Vương nổi cuồng, gọi thêm sói!' : 'Lang Vương gầm vang cả động!', 'elite'); break;
    }
  }

  // ---------- Đối thoại ----------
  private face(who: NpcId | 'me') { const c = this.app.game!.c, k = who === 'me' ? 'me' + c.cls + (c.equip.ao?.tier ?? 0) : who; let v = this.portraits.get(k); if (!v) this.portraits.set(k, v = who === 'me' ? portrait(heroStrip({ cls: c.cls, robe: c.equip.ao?.tier ?? 0, weapon: 0 }, false), 13, 4, 26) : portrait(npcSheet(who).c, 13, 4, 26)); return v; }
  talk(npc: NpcId) { if (this.dialog || this.cardOn) return; this.panel = null; this.app.stopAuto(); const talk = this.app.game!.talkTo(npc), el = h('div.dlg', { onclick: (ev: Event) => { if (!(ev.target as HTMLElement).closest('button')) this.advance(); } }); this.dialog = { npc, talk, i: 0, typed: 0, timer: 0, el }; this.modal.replaceChildren(el); this.line(); }
  private line() {
    const d = this.dialog!, l = d.talk.lines[d.i], c = this.app.game!.c, mine = l.who === 'me', name = mine ? c.name : NPCS[l.who as NpcId].name, p = h('p'), foot = h('div.foot'); d.el.className = 'dlg' + (mine ? ' mine' : ''); d.typed = 0; clearInterval(d.timer);
    d.el.replaceChildren(h('div.pt', {}, img(this.face(l.who))), h('div.dt', {}, h('div.who', {}, h('b', {}, name), h('small', {}, mine ? CLASSES[c.cls].name : NPCS[l.who as NpcId].title), d.talk.quest && h('small.qn', {}, d.talk.quest.title)), p, foot));
    d.timer = window.setInterval(() => { d.typed = Math.min(l.text.length, d.typed + 2); p.textContent = l.text.slice(0, d.typed); if (d.typed % 6 === 0) this.app.audio.sound('type'); if (d.typed >= l.text.length) { clearInterval(d.timer); this.foot(foot); } }, 24);
  }
  private foot(f: HTMLElement) {
    const d = this.dialog!, last = d.i === d.talk.lines.length - 1; if (!last) { f.replaceChildren(h('button.btn', { onclick: () => this.advance() }, 'Tiếp')); return; } const b: HTMLElement[] = [], a = d.talk.action;
    if (a) b.push(h('button.btn.gold', { onclick: () => this.confirm() }, a === 'accept' ? 'Nhận nhiệm vụ' : a === 'turnin' ? 'Nhận thưởng' : 'Từ biệt'));
    if (!a && d.npc === 'dai_nguu') b.push(h('button.btn.gold', { onclick: () => { this.closeDialog(); this.open('forge'); } }, 'Mở lò luyện khí')); if (!a && d.npc === 'to_linh') b.push(h('button.btn.gold', { onclick: () => { this.closeDialog(); this.open('shop'); } }, 'Mua đan dược')); b.push(h('button.btn', { onclick: () => this.closeDialog() }, a ? 'Để sau' : 'Tạm biệt')); f.replaceChildren(...b); b[0].focus();
  }
  private advance() { const d = this.dialog!, l = d.talk.lines[d.i]; if (d.typed < l.text.length) { d.typed = l.text.length - 1; return; } if (d.i < d.talk.lines.length - 1) { d.i++; this.app.audio.sound('click'); this.line(); } else if (d.talk.action) this.confirm(); else this.closeDialog(); }
  private confirm() {
    const d = this.dialog!; if (d.sent) return; d.sent = true; this.app.cmd('talk', [d.npc], r => this.talked(d.npc, r.action)); if (this.app.link) setTimeout(() => { if (this.dialog === d) this.closeDialog(); }, 4000);
  }
  private talked(npc: NpcId, action: Talk['action']) {
    const g = this.app.game!; if (this.dialog) this.closeDialog(false); const next = g.talkTo(npc); // cùng người giao thì nói tiếp luôn
    if (action === 'turnin' && next.action === 'accept') this.queue.push(() => this.talk(npc)); if (action === 'talk' && next.action === 'turnin') this.queue.push(() => this.talk(npc)); if (action === 'turnin' && g.c.quest.i >= QUESTS.length) this.queue.push(() => this.ending()); this.flush();
  }
  private closeDialog(flush = true) { if (this.dialog) clearInterval(this.dialog.timer); this.dialog = null; this.modal.replaceChildren(); if (flush) this.flush(); }

  // ---------- Thẻ toàn màn hình ----------
  private flush() { if (!this.blocking) this.queue.shift()?.(); }
  private card(cls: string, ...k: (HTMLElement | null | false)[]) { this.app.stopAuto(); this.cardOn = true; const b = h('button.btn.gold', { onclick: () => this.closeCard() }, 'Tiếp tục'); this.modal.replaceChildren(h('div.cardbg', {}, h('div.card.' + cls, {}, ...k, b))); b.focus({ preventScroll: true }); }
  private closeCard() { this.cardOn = false; this.modal.replaceChildren(); this.app.audio.sound('click'); this.flush(); }
  private chapter(i: number) { const c = CHAPTERS[i]; this.card('chapc', h('small', {}, c.name), h('h2', {}, c.title), h('p', {}, c.sub)); }
  private rewardCard(r: Extract<GameEvent, { t: 'reward' }>['r']) {
    const w = r.quest.reward, chip = (ic: string, t: string) => h('span.chip', {}, img(ic), t), c = this.app.game!.c;
    this.card('rw', h('small', {}, 'Hoàn thành nhiệm vụ'), h('h2', {}, r.quest.title), h('div.chips', {}, r.exp > 0 && h('span.chip.xp', {}, `+${fmt(r.exp)} exp`), chip(miscIcon('gold'), `+${fmt(w.gold)}`), w.stones ? chip(miscIcon('stone'), `+${w.stones}`) : null, w.hpPot ? chip(miscIcon('hp'), `+${w.hpPot}`) : null, w.mpPot ? chip(miscIcon('mp'), `+${w.mpPot}`) : null),
      r.items.length > 0 && h('div.gets', {}, ...r.items.map(i => { const on = isBetter(c, i), el = h('div.get', { style: `--q:${QUALITIES[i.quality].color}` }, img(itemIcon(i)), h('div', {}, h('b', {}, itemName(i)), h('small', {}, `Phẩm ${QUALITIES[i.quality].name}${on ? ', tốt hơn đồ đang mặc' : ''}`))); if (on) { const b = h('button.btn', { onclick: () => this.app.cmd('equip', [i.uid], () => { this.app.audio.sound('item'); b.replaceWith(h('span.worn', {}, 'Đã mặc')); }) }, 'Mặc ngay'); el.append(b); } return el; })));
  }
  private secretCard(s: NonNullable<(typeof MAPS)['linh_dien']['props'][number]['secret']>) { const g = this.app.game!, l = secretsOf(g.map.id), n = l.filter(p => g.c.secrets.includes(p.id)).length, chip = (ic: string, t: string) => h('span.chip', {}, img(ic), t); this.card('sec', h('small', {}, `Cơ duyên ${n}/${l.length} tại ${g.map.name}`), h('h2', {}, s.title), h('p', {}, s.text), h('div.chips', {}, s.gold ? chip(miscIcon('gold'), `+${s.gold}`) : null, s.stones ? chip(miscIcon('stone'), `+${s.stones}`) : null, s.pot ? chip(miscIcon('hp'), `+${s.pot}`) : null, s.item !== undefined ? h('span.chip.xp', {}, 'Trang bị phẩm Huyền') : null)); }
  private ending() { const c = this.app.game!.c, all = MAP_ORDER.flatMap(secretsOf).length, m = Math.round(c.playTime / 60); this.card('chapc.end', h('small', {}, 'Hết phần mở đầu'), h('h2', {}, 'Tiên lộ còn dài'), h('p', {}, `${c.name} rời Thanh Vân Thôn sau ${m} phút tu hành, hạ ${fmt(c.kills)} yêu thú và tìm thấy ${c.secrets.length}/${all} cơ duyên.`), h('p', {}, 'Bạn vẫn có thể ở lại săn tinh anh, nhận lệnh treo thưởng và tìm nốt những chỗ chưa tới.')); }

  // ---------- Bảng ----------
  open(p: PanelId) { if (this.dialog || this.cardOn) return; this.panel = p; this.app.stopAuto(); this.app.audio.sound('open'); this.render(true); }
  render(fresh = false) { if (this.panel) { const top = this.modal.querySelector('.pbody')?.scrollTop ?? 0; const el = this.panels.draw(this.panel); if (!fresh) el.classList.add('still'); this.modal.replaceChildren(el); const b = this.modal.querySelector('.pbody'); if (b) b.scrollTop = top; this.app.refreshGuide(); } }
  close() { this.panel = null; this.modal.replaceChildren(); this.app.save(); this.app.refreshGuide(); this.flush(); }
}
