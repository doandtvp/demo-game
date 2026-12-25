import { CLASSES, LEADERS, mobName, MOBS, npcInfo } from './content/defs';
import { leadOf, MAPS, MAP_ORDER, MapDef, Prop } from './content/maps';
import { QUESTS, questIndex } from './content/quests';
import { allocated, gainExp, isPerfect, POTION_CAP } from './character';
import { expNeed, mobStats, rollItem } from './formulas';
import type { Rng } from './rng';
import type { Bounty, Character, Item, Line, MapId, MobId, NpcId, Objective, Quest, Rank } from './types';

export const currentQuest = (c: Character): Quest | null => QUESTS[c.quest.i] ?? null;
export function currentStep(c: Character): Objective | null {
  const q = currentQuest(c);
  return q && c.quest.state === 'active' ? q.steps[c.quest.step] ?? null : null;
}
export const stepGoal = (o: Objective): number => ('n' in o ? o.n : 1);
export function stepCount(c: Character, o: Objective): number {
  if (o.type === 'allocate') return Math.min(o.n, allocated(c));
  if (o.type === 'equip') return Math.min(o.n, Object.keys(c.equip).length);
  return c.quest.count;
}

/** 'q18' = từ lúc mở ra, 'q18+' = từ lúc đã nhận. */
export function progressAtLeast(c: Character, mark: string): boolean {
  const plus = mark.endsWith('+'), i = questIndex(plus ? mark.slice(0, -1) : mark);
  return c.quest.i > i || (c.quest.i === i && (!plus || c.quest.state !== 'offer'));
}
export const npcsOf = (c: Character, m: MapDef) =>
  m.npcs.filter(n => (!n.cls || n.cls === c.cls) && (!n.from || progressAtLeast(c, n.from)) && (!n.until || !progressAtLeast(c, n.until)));
export function findNpc(c: Character, id: NpcId): { map: MapId; x: number; y: number } | null {
  for (const id2 of Object.keys(MAPS) as MapId[]) { const n = npcsOf(c, MAPS[id2]).find(k => k.id === id); if (n) return { map: id2, x: n.x, y: n.y }; }
  return null;
}
export function portalLock(c: Character, p: MapDef['portals'][number]): string | null {
  if (p.needQuest && !progressAtLeast(c, p.needQuest)) return p.locked ?? 'Chưa thể đi qua';
  if (p.needRealm && c.realm < p.needRealm) return p.locked ?? 'Cảnh giới chưa đủ';
  return null;
}

// ---------- Tiến độ ----------
export type QuestEvent =
  | { t: 'kill'; mob: MobId; rank: Rank } | { t: 'use'; prop: string } | { t: 'talk'; npc: NpcId }
  | { t: 'enhance'; slot: string; plus: number } | { t: 'fly' } | { t: 'tribulation' } | { t: 'dungeon' } | { t: 'check' };
export type QuestNote = { kind: 'progress' | 'step' | 'ready'; text: string };

/** Cập nhật nhiệm vụ hiện tại theo một sự kiện. Trả về thông báo cho giao diện. */
export function advance(c: Character, ev: QuestEvent, rng: Rng): QuestNote[] {
  const q = currentQuest(c), out: QuestNote[] = [];
  let first = true;
  while (q && c.quest.state === 'active') {
    const o = q.steps[c.quest.step], before = c.quest.count;
    let done = false;
    if (first) {
      if (o.type === 'kill' && ev.t === 'kill' && ev.mob === o.mob) c.quest.count++;
      if (o.type === 'lead' && ev.t === 'kill' && ev.mob === o.mob && ev.rank === 2) c.quest.count++;
      if (o.type === 'dungeon' && ev.t === 'dungeon') c.quest.count = 1;
      if (o.type === 'collect' && ev.t === 'kill' && ev.mob === o.mob && (ev.rank === 2 || rng.chance(o.chance))) c.quest.count++;
      if (o.type === 'use' && ev.t === 'use' && o.props.includes(ev.prop) && !c.quest.used.includes(ev.prop)) { c.quest.used.push(ev.prop); c.quest.count++; }
      if (o.type === 'talk' && ev.t === 'talk' && ev.npc === o.npc) c.quest.count = 1;
      if (o.type === 'fly' && ev.t === 'fly') c.quest.count = 1;
      if (o.type === 'tribulation' && ev.t === 'tribulation') c.quest.count = 1;
    }
    if (o.type === 'learn') done = c.skills[o.skill] > 0;
    else if (o.type === 'enhance') done = (c.equip[o.slot]?.plus ?? 0) >= o.plus;
    else if (o.type === 'perfect') done = isPerfect(c) || c.realm > 0;
    else if (o.type === 'tribulation') done = c.realm > 0;
    else done = stepCount(c, o) >= stepGoal(o);
    if (!done) {
      if (c.quest.count > before) out.push({ kind: 'progress', text: `${o.type === 'collect' ? o.item : fill(c, o.text)} ${c.quest.count}/${stepGoal(o)}` });
      break;
    }
    c.quest.step++; c.quest.count = 0; c.quest.used = [];
    first = false;
    if (c.quest.step >= q.steps.length) { c.quest.state = 'ready'; out.push({ kind: 'ready', text: q.title }); }
    else out.push({ kind: 'step', text: fill(c, q.steps[c.quest.step].text) });
  }
  return out;
}

// ---------- Đối thoại ----------
/** Điền tên người chơi, tông môn và sư tôn vào lời văn. */
export const fill = (c: Character, s: string) => (s.includes('{') ? s.replaceAll('{ten}', c.name).replaceAll('{tong}', CLASSES[c.cls].sect).replaceAll('{su}', npcInfo('su_ton', c.cls).name) : s);
export interface Talk { npc: NpcId; lines: Line[]; action: 'accept' | 'turnin' | 'talk' | null; quest?: Quest }
export function talkTo(c: Character, npc: NpcId): Talk {
  const q = currentQuest(c), st = c.quest.state;
  const fmt = (l: Line[]) => l.map(x => ({ ...x, text: fill(c, x.text) }));
  if (q && st === 'offer' && q.giver === npc && c.level >= q.level) return { npc, lines: fmt(q.start), action: 'accept', quest: q };
  const o = currentStep(c);
  if (o?.type === 'talk' && o.npc === npc) {
    // bước cuối là gặp đúng người trả nhiệm vụ thì gộp luôn vào lời kết
    if (q!.turnIn === npc && c.quest.step === q!.steps.length - 1) return { npc, lines: fmt(q!.end), action: 'turnin', quest: q! };
    return { npc, lines: fmt(o.lines ?? []), action: 'talk', quest: q! };
  }
  if (q && st === 'ready' && q.turnIn === npc) return { npc, lines: fmt(q.end), action: 'turnin', quest: q };
  const idle = npcInfo(npc, c.cls).idle; let text = idle[Math.floor(c.playTime / 20) % idle.length];
  if (q && q.giver === npc && st === 'offer') text = `Tu vi của ngươi còn mỏng. Đạt cấp ${q.level} rồi hãy quay lại gặp ta.`;
  else if (q && q.turnIn === npc && o) text = `Chuyện kia sao rồi? ${fill(c, o.text)} nhé.`;
  return { npc, lines: [{ who: npc, text }], action: null };
}

export interface TurnInResult { quest: Quest; exp: number; ups: number; items: Item[] }
export function confirmTalk(c: Character, npc: NpcId, rng: Rng): { talk: Talk; notes: QuestNote[]; reward?: TurnInResult } {
  const talk = talkTo(c, npc);
  let notes: QuestNote[] = [], reward: TurnInResult | undefined;
  if (talk.action === 'accept') {
    c.quest = { i: c.quest.i, state: 'active', step: 0, count: 0, used: [] };
    if (talk.quest!.id === 'q11') c.doubleJump = true;
    if (talk.quest!.id === 'q19') c.canFly = true;
    notes = advance(c, { t: 'check' }, rng);
  } else if (talk.action === 'talk') notes = advance(c, { t: 'talk', npc }, rng);
  else if (talk.action === 'turnin') {
    const q = talk.quest!, r = q.reward;
    c.gold += r.gold; c.stones += r.stones ?? 0;
    c.hpPot = Math.min(POTION_CAP, c.hpPot + (r.hpPot ?? 0)); c.mpPot = Math.min(POTION_CAP, c.mpPot + (r.mpPot ?? 0));
    const items = (r.items ?? []).map(i => rollItem(rng, c.nextUid++, i.slot, i.tier, i.quality, c.cls));
    c.bag.push(...items); // phần thưởng nhiệm vụ luôn được nhận, kể cả khi túi đầy
    const exp = Math.round(r.exp * expNeed(q.level));
    c.quest = { i: c.quest.i + 1, state: 'offer', step: 0, count: 0, used: [] };
    reward = { quest: q, exp, ups: gainExp(c, exp), items };
  }
  return { talk, notes, reward };
}

// ---------- Lệnh treo thưởng ----------
export function bountyOffers(c: Character, seed: number): Bounty[] {
  const mobs: MobId[] = [];
  for (const id of MAP_ORDER) {
    if (!c.seen.includes(id)) continue;
    for (const s of MAPS[id].mobs) if (!s.quest && !s.lead && s.mob !== 'moc_nhan' && !mobs.includes(s.mob)) mobs.push(s.mob);
  }
  const fit = mobs.sort((a, b) => Math.abs(MOBS[a].level - c.level) - Math.abs(MOBS[b].level - c.level) || MOBS[b].level - MOBS[a].level).slice(0, 3);
  const out = fit.map((mob, i): Bounty => {
    const n = 10 + ((seed + i * 2) % 3) * 2, l = MOBS[mob].level;
    return { mob, n, done: 0, exp: Math.round(mobStats(mob).exp * n * 0.7), gold: 30 + 14 * l + n * 2, stones: 2 + Math.floor(l / 3) };
  });
  // thêm một lệnh săn thủ lĩnh vừa sức
  const lead = MAP_ORDER.filter(id => c.seen.includes(id)).map(leadOf).filter(s => s && MOBS[s.mob].level <= c.level + 1).pop();
  if (lead) { const l = MOBS[lead.mob].level; out.push({ mob: lead.mob, lead: true, n: 1, done: 0, exp: Math.round(mobStats(lead.mob, 2).exp * 0.6), gold: 120 + 40 * l, stones: 6 + Math.floor(l / 2) }); }
  return out;
}
/** Nơi rèn đồ gần nhất trong mạch truyện: lò của tiên môn khi đã tới, còn không thì về thôn. */
export const forgeNpc = (c: Character): NpcId => (c.seen.includes('tien_mon') ? 'hoa_lao' : 'dai_nguu');

// ---------- Chỉ đường ----------
export interface Guide {
  title: string; text: string; tip?: string; act: 'talk' | 'kill' | 'use' | 'ui' | 'grind' | 'none';
  map?: MapId; x?: number; y?: number; npc?: NpcId; mob?: MobId; lead?: boolean; /** Đang trong bí cảnh: cổng cần bước vào. */ gate?: MapDef['portals'][number]; props?: Prop[]; ui?: 'bag' | 'stats' | 'skills' | 'forge';
}
export function findMob(mob: MobId, lead = false): { map: MapId; x: number; y: number }[] {
  const out: { map: MapId; x: number; y: number }[] = [];
  for (const m of Object.values(MAPS)) for (const s of m.mobs) if (s.mob === mob && !!s.lead === lead) out.push({ map: m.id, x: (s.x0 + s.x1) / 2, y: s.y });
  return out;
}
/** Quái cho exp tốt nhất ở cấp hiện tại trong các vùng đã mở. */
export function bestGrind(c: Character): MobId {
  let best: MobId = 'linh_thu';
  for (const id of MAP_ORDER) {
    if (!c.seen.includes(id)) continue;
    for (const s of MAPS[id].mobs) if (!s.quest && !s.lead && s.mob !== 'moc_nhan' && MOBS[s.mob].level <= c.level + 1 && MOBS[s.mob].level >= MOBS[best].level) best = s.mob;
  }
  return best;
}
export function guide(c: Character): Guide {
  const q = currentQuest(c);
  if (!q) return { title: 'Đã đi hết mạch truyện hiện có', text: 'Vào bí cảnh, săn thủ lĩnh và tìm nốt các cơ duyên', act: 'none' };
  const go = (npc: NpcId, text: string): Guide => ({ title: q.title, text, act: 'talk', npc, ...findNpc(c, npc)! });
  const grind = (text: string): Guide => {
    const lead = !!c.bounty?.lead, mob = c.bounty?.mob ?? bestGrind(c), at = findMob(mob, lead)[0], n = mobName(mob, lead ? 2 : 0);
    return {
      title: q.title, text, act: 'grind', mob, lead, ...at,
      tip: c.bounty ? `Đang săn ${n} theo lệnh treo thưởng` : `Nên săn ${n} ở ${MAPS[at.map].name}. Nhận lệnh ở Bảng treo thưởng để có thêm exp`,
    };
  };
  if (c.quest.state === 'offer') {
    if (c.level < q.level) return grind(`Tu luyện tới cấp ${q.level} để tiếp tục`);
    return go(q.giver, `Gặp ${npcInfo(q.giver, c.cls).name} để nhận nhiệm vụ`);
  }
  if (c.quest.state === 'ready') return go(q.turnIn, `Quay về gặp ${npcInfo(q.turnIn, c.cls).name}`);
  const o = currentStep(c)!, text = fill(c, o.text), base = { title: q.title, text };
  switch (o.type) {
    case 'talk': return go(o.npc, text);
    case 'kill': case 'collect': return { ...base, act: 'kill', mob: o.mob, ...findMob(o.mob)[0], tip: MOBS[o.mob].hint };
    case 'lead': return { ...base, act: 'kill', mob: o.mob, lead: true, ...findMob(o.mob, true)[0], tip: `${LEADERS[o.mob]!.name} ngã rồi chừng ba phút sau mới hiện lại` };
    case 'dungeon': return { ...go('lam_tich', text), tip: 'Mang đủ đan dược. Lượt vào vì nhiệm vụ này không tính vào hai lượt trong ngày' };
    case 'use': {
      const left: Prop[] = []; let map: MapId = c.map;
      for (const m of Object.values(MAPS)) for (const p of m.props) if (o.props.includes(p.id) && !c.quest.used.includes(p.id)) { left.push(p); map = m.id; }
      return { ...base, act: 'use', props: left, map, x: left[0].x, y: left[0].y };
    }
    case 'equip': return { ...base, act: 'ui', ui: 'bag', tip: 'Mở Hành trang rồi chọn "Mặc đồ tốt nhất"' };
    case 'allocate': return { ...base, act: 'ui', ui: 'stats', tip: `${CLASSES[c.cls].name} nên ưu tiên ${CLASSES[c.cls].main === 'can' ? 'Căn Cốt' : 'Linh Lực'} và Thể Phách` };
    case 'learn': { const d = CLASSES[c.cls].skills[o.skill]; return c.level < d.level || c.skillPts <= 0 ? grind(c.level < d.level ? `Tu luyện tới cấp ${d.level} để lĩnh ngộ ${d.name}` : `Lên thêm một cấp để có điểm học ${d.name}`) : { ...base, act: 'ui', ui: 'skills', tip: `Mở bảng Kỹ năng, học ${d.name}` }; }
    case 'enhance': return { ...base, act: 'ui', ui: 'forge', npc: forgeNpc(c), ...findNpc(c, forgeNpc(c))!, tip: `Tìm ${npcInfo(forgeNpc(c), c.cls).name} ở ${MAPS[findNpc(c, forgeNpc(c))!.map].name}. Phân giải đồ thừa để có linh tinh` };
    case 'perfect': return grind(text);
    case 'fly': return { ...base, act: 'use', map: 'van_hai', x: 12, y: 46, tip: 'Bấm F để ngự kiếm' };
    case 'tribulation': { const a = MAPS.truc_lam.props.find(p => p.id === 'altar')!; return { ...base, act: 'use', props: [a], map: 'truc_lam', x: a.x, y: a.y, tip: 'Mang đủ đan dược trước khi độ kiếp' }; }
  }
}
/** Cổng cần đi qua để tới bản đồ đích. */
export function nextPortal(c: Character, to: MapId): MapDef['portals'][number] | null {
  if (c.map === to) return null;
  const prev = new Map<MapId, { from: MapId; p: MapDef['portals'][number] }>(), q: MapId[] = [c.map];
  while (q.length) {
    const m = q.shift()!;
    for (const p of MAPS[m].portals) {
      if (p.to === c.map || prev.has(p.to) || portalLock(c, p)) continue;
      prev.set(p.to, { from: m, p }); q.push(p.to);
    }
  }
  let k = prev.get(to);
  while (k && k.from !== c.map) k = prev.get(k.from);
  return k?.p ?? null;
}
