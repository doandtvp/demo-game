import { AutoFarm, CLASSES, ClassId, createCharacter, equipBest, FARM_DEFAULT, FarmOptions, Game, MapId, MAPS, QUESTS, Rng, rollItem, SLOTS, tierOf } from '../src';

/** Nhân vật đúng cấp, mặc đồ thường của cấp đó. */
export function ready(cls: ClassId, level: number, map: MapId, seed: number): Game {
  const c = createCharacter('Treo', cls, 'hoa', new Rng(seed)), r = new Rng(seed + 7); c.level = level; if (level > 10) { c.realm = 1; c.canFly = true; } c.doubleJump = level >= 6; c.free = (level - 1) * 10; c.skillPts = level - 1; c.quest.i = QUESTS.length; c.quest.state = 'active';
  const tier = tierOf(level); for (const s of SLOTS) c.bag.push(rollItem(r, c.nextUid++, s, tier, 1, cls)); equipBest(c); c.hpPot = 15; c.mpPot = 15; c.map = map; c.x = MAPS[map].spawn.x; c.y = MAPS[map].spawn.y; c.seen = ['thanh_van', map];
  const g = new Game(c, seed); g.allocate(CLASSES[cls].main, Math.round(c.free * 0.5)); g.allocate('the', Math.round(c.free * 0.7)); g.allocate('than', c.free); for (const i of [0, 1, 2, 3, 4, 5]) g.learn(i); for (const i of [5, 2, 3, 0, 4, 1, 6, 7]) while (g.learn(i)); g.refresh(); c.hp = g.stats.hp; c.mp = g.stats.mp; return g;
}
/** Bật treo máy trong bấy nhiêu giây. */
export function run(g: Game, sec: number, o: Partial<FarmOptions> = {}, each: (f: AutoFarm) => void = () => {}) {
  const f = new AutoFarm(g, { ...FARM_DEFAULT, ...o }); for (let i = 0; i < sec * 60 && !f.stop; i++) { g.tick(f.step(g)); f.note(g.drain()); const k = f.chore(g); if (k === 'equipBest') g.equipBest(); each(f); } return f;
}
