import { describe, expect, it } from 'vitest';
import {
  buildNav, createCharacter, LEADERS, leadOf, MAP_ORDER, EMPTY, findNpc, findMob, MAPS, MapId, MOBS, NPCS, nodeBelow, portalLock, progressAtLeast, QUESTS, reachable, Rng, SOLID, standable, TILE, tileAt,
} from '../src';

const node = (id: MapId, x: number, y: number) => { const m = MAPS[id].tiles; return standable(m, x, y) ? y * m.w + x : null; };
const reach = (id: MapId, dj: boolean) => { const g = buildNav(MAPS[id].tiles, dj), s = MAPS[id].spawn; return reachable(g, node(id, s.x, s.y)!); };

describe('bản đồ', () => {
  for (const m of Object.values(MAPS)) {
    it(`${m.name}: mọi thứ đặt đúng trên mặt đất`, () => {
      const things = [m.spawn, ...m.portals, ...m.npcs, ...m.props.filter(p => p.kind !== 'ring' && p.kind !== 'bell')];
      for (const t of things) expect(standable(m.tiles, t.x, t.y), JSON.stringify(t).slice(0, 90)).toBe(true);
      for (const p of m.portals) expect(standable(MAPS[p.to].tiles, p.tx, p.ty), `cổng tới ${p.to}`).toBe(true);
      for (const s of m.mobs) for (let x = s.x0; x <= s.x1; x++) expect(tileAt(m.tiles, x, s.y), `${s.mob} ở cột ${x}`).not.toBe(EMPTY);
    });
  }
  it('không nhân vật hay cổng nào kẹt trong tường', () => {
    for (const m of Object.values(MAPS)) for (const n of [...m.npcs, ...m.portals, ...m.props]) expect(tileAt(m.tiles, n.x, n.y - 1)).not.toBe(SOLID);
  });

  const single: [MapId, string[]][] = [
    ['thanh_van', ['board_tv', 's_mainha']],
    ['linh_dien', ['board_ld', 'herb0', 'herb1', 'herb2', 'herb3', 'herb4', 'herb5', 'herb6', 'herb7', 's_vachda', 's_hamruou']],
    ['truc_lam', ['board_tl', 'stele_tl', 's_mothung']],
    ['hac_phong', ['board_hp', 'lamp1', 'lamp2', 'lamp3', 's_hocda']],
  ];
  /** Từ cấp 12 ai cũng có Khinh Công, nên bản đồ mới tính theo nhảy hai lần. */
  const late: MapId[] = ['tien_mon', 'huyet_lam', 'co_chien'];
  it('bản đồ cấp 12 trở lên: mọi thứ, mọi ổ quái đều tới được bằng nhảy hai lần, và luôn về được cổng', () => {
    for (const id of late) {
      const m = MAPS[id], g = buildNav(m.tiles, true), r = reach(id, true), home = node(id, m.spawn.x, m.spawn.y)!;
      for (const t of [...m.props, ...m.npcs, ...m.portals]) expect(r.has(node(id, t.x, t.y)!), `${id} (${t.x},${t.y})`).toBe(true);
      for (const s of m.mobs) for (const x of [s.x0, s.x1]) expect(r.has(nodeBelow(m.tiles, x * TILE + 8, s.y * TILE)!), `${id}/${s.mob}`).toBe(true);
      for (const n of r) expect(reachable(g, n).has(home), `${id} (${n % m.tiles.w},${Math.floor(n / m.tiles.w)})`).toBe(true);
    }
  }, 30000);
  it('mỗi phòng bí cảnh đi được từ cửa tới cổng, quái đứng trên nền', () => {
    const m = MAPS.bi_canh, g = buildNav(m.tiles, true);
    for (const R of m.rooms!) { const r = reachable(g, node('bi_canh', R.at, R.y)!); for (let x = R.x0; x <= R.x1; x++) expect(r.has(node('bi_canh', x, R.y)!), `${R.name} cột ${x}`).toBe(true); }
    for (const p of m.portals) expect(m.rooms!.some(R => reachable(g, node('bi_canh', R.at, R.y)!).has(node('bi_canh', p.x, p.y)!)), `cổng ${p.x}`).toBe(true);
  });
  it('vùng nào từ Linh Điền trở đi cũng có một thủ lĩnh, đứng xa cổng', () => {
    for (const id of MAP_ORDER) if (!MAPS[id].safe) { const s = leadOf(id)!; expect(s, id).toBeTruthy(); expect(LEADERS[s.mob]).toBeTruthy(); for (const p of [MAPS[id].spawn, ...MAPS[id].portals]) expect(Math.abs(p.x - (s.x0 + s.x1) / 2) + Math.abs(p.y - s.y), `${id} cổng ${p.x}`).toBeGreaterThan(9); }
  });
  const double: [MapId, string[]][] = [['linh_dien', ['s_dinhcay']], ['truc_lam', ['jade1', 'altar', 's_toxanh']], ['hac_phong', ['s_gacxep']]];
  it('nhảy một lần đủ tới những chỗ nhiệm vụ đầu game cần', () => {
    for (const [id, list] of single) { const r = reach(id, false); for (const k of list) { const p = MAPS[id].props.find(q => q.id === k)!; expect(r.has(node(id, p.x, p.y)!), `${id}/${k}`).toBe(true); } }
    const t = reach('truc_lam', false), o = MAPS.truc_lam.npcs[0]; expect(t.has(node('truc_lam', o.x, o.y)!)).toBe(true);
  });
  it('chỗ cần Khinh Công thì nhảy một lần không tới, nhảy hai lần tới được', () => {
    for (const [id, list] of double) {
      const a = reach(id, false), b = reach(id, true);
      for (const k of list) { const p = MAPS[id].props.find(q => q.id === k)!, n = node(id, p.x, p.y)!; expect(a.has(n), `${id}/${k} một lần`).toBe(false); expect(b.has(n), `${id}/${k} hai lần`).toBe(true); }
    }
  });
  it('ở bất kỳ đâu cũng quay về được cổng, không có hố chết', () => {
    for (const id of ['thanh_van', 'linh_dien', 'truc_lam', 'hac_phong'] as MapId[]) {
      const g = buildNav(MAPS[id].tiles, false), from = reach(id, false), home = node(id, MAPS[id].spawn.x, MAPS[id].spawn.y)!;
      const back = new Map<number, number[]>(); for (const [n, es] of g.edges) for (const e of es) back.set(e.to, [...(back.get(e.to) ?? []), n]);
      const ok = new Set([home]), st = [home]; while (st.length) for (const p of back.get(st.pop()!) ?? []) if (!ok.has(p)) { ok.add(p); st.push(p); }
      const w = MAPS[id].tiles.w; for (const n of from) expect(ok.has(n), `${id} (${n % w},${Math.floor(n / w)})`).toBe(true);
    }
  });
});

describe('nhiệm vụ chính tuyến', () => {
  it('mã liên tục, cấp không giảm, lời thoại không trống', () => {
    QUESTS.forEach((q, i) => {
      expect(q.id).toBe(`q${i + 1}`); if (i) expect(q.level).toBeGreaterThanOrEqual(QUESTS[i - 1].level);
      expect(q.steps.length && q.start.length && q.end.length).toBeTruthy();
      for (const l of [...q.start, ...q.end]) expect(l.who === 'me' || NPCS[l.who]).toBeTruthy();
    });
  });
  it('người giao, người nhận, quái và vật phẩm đều có mặt đúng lúc', () => {
    const c = createCharacter('T', 'kiem', 'hoa', new Rng(1));
    QUESTS.forEach((q, i) => {
      if (i > 17) c.realm = 1;
      c.quest = { i, state: 'offer', step: 0, count: 0, used: [] }; expect(findNpc(c, q.giver), `${q.id} người giao`).toBeTruthy();
      c.quest.state = 'ready'; expect(findNpc(c, q.turnIn), `${q.id} người nhận`).toBeTruthy();
      c.quest.state = 'active';
      for (const o of q.steps) {
        if (o.type === 'kill' || o.type === 'collect') {
          const at = findMob(o.mob); expect(at.length).toBeGreaterThan(0); expect(MOBS[o.mob].level).toBeLessThanOrEqual(q.level + 2);
          for (const m of Object.values(MAPS)) for (const p of m.portals) if (p.to === at[0].map && MAPS[at[0].map].levels[0] > m.levels[0]) expect(portalLock(c, p), `${q.id} -> ${p.to}`).toBeNull();
        }
        if (o.type === 'use') for (const id of o.props) { const p = Object.values(MAPS).flatMap(m => m.props).find(k => k.id === id)!; expect(p).toBeTruthy(); if (p.quest) expect(p.quest).toBe(q.id); }
        if (o.type === 'lead') { const at = MAP_ORDER.find(id => leadOf(id)?.mob === o.mob); expect(at, `${q.id} thủ lĩnh`).toBeTruthy(); }
        if (o.type === 'talk') expect(findNpc(c, o.npc)).toBeTruthy();
      }
    });
    expect(progressAtLeast(c, 'q18+')).toBe(true);
  });
  it('chỗ đứng trước mỗi quái đều nằm trên đường đi được', () => {
    for (const id of ['linh_dien', 'truc_lam', 'hac_phong'] as MapId[]) { const r = reach(id, true); for (const s of MAPS[id].mobs) expect(r.has(nodeBelow(MAPS[id].tiles, s.x0 * TILE + 8, s.y * TILE)!), `${id}/${s.mob}`).toBe(true); }
  });
});
