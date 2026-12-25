/** node tools/run.mjs dun kiem 15: bot mặc đồ đúng cấp đánh bí cảnh vài lần, in ra tới phòng nào, chết mấy lần, mất bao lâu. */
import { Bot } from '../packages/shared/test/bot';
import { ClassId, createCharacter, equipBest, Game, QUESTS, questIndex, Rng, rollItem, SLOTS, tierOf } from '../packages/shared/src';
export function geared(cls: ClassId, level: number, seed: number): Game {
  const c = createCharacter('Thử', cls, 'hoa', new Rng(seed)), r = new Rng(seed + 7); c.level = level; if (level > 10) { c.realm = 1; c.canFly = true; } c.doubleJump = level >= 6; c.free = (level - 1) * 10; c.skillPts = level - 1; c.gold = 3000;
  for (const s of SLOTS) { const it = rollItem(r, c.nextUid++, s, tierOf(level), 1, cls); it.plus = level >= 15 ? 5 : level >= 10 ? 4 : 2; c.bag.push(it); } equipBest(c); c.hpPot = 15; c.mpPot = 12;
  return new Game(c, seed);
}
export function play(cls: ClassId, level: number) {
  for (let seed = 1; seed <= 6; seed++) {
    const b = new Bot(cls, seed); b.g = geared(cls, level, seed); const c = b.g.c; Object.assign(c, { map: 'tien_mon', x: 61, y: 32 }); c.quest = { i: questIndex('q27'), state: 'active', step: 0, count: 0, used: [] }; b.g = new Game(c, seed); (b as any).build(); b.g.refresh(); c.hp = b.g.stats.hp; c.mp = b.g.stats.mp;
    let far = '', at = 0, log: string[] = []; const pots = c.hpPot;
    b.run(1000, () => { const D = b.g.dun; if (D) { const k = `${D.open}.${D.wave}`; if (k !== far) { far = k; log.push(`${k}@${Math.round(900 - D.left)}s♥${D.lives}`); } at = 900 - D.left; } return b.clears > 0 || (b.runs > 0 && !D); });
    console.log(`${cls} cấp ${level} #${seed} ${b.clears ? 'THẮNG' : 'thua'} ${Math.round(at)}s chết ${c.deaths} đan ${pots - c.hpPot} hp ${b.g.stats.hp} công ${b.g.stats.atk} thủ ${b.g.stats.def} | ${log.join(' ')}`);
  }
}
void QUESTS;
