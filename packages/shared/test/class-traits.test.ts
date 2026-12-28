import { describe, expect, it } from 'vitest';
import { CLASS_IDS, CLASSES, defenseOf, Game, holdMob, hurtPlayer, tauntMob } from '../src';
import type { ClassId, MobId } from '../src';
import { noInput } from '../src/game/input';
import { createVeteran, wait } from './helpers/test-games';

type Mob = Game['mobs'][number];

const slotOf = (classId: ClassId, skillId: string) => CLASSES[classId].skills.findIndex(({ id }) => id === skillId);

/** Một người cấp 20 học đủ chiêu, đứng cách một con quái thật trâu bấy nhiêu điểm ảnh; quanh đó không còn con nào khác. */
function faceMob(classId: ClassId, distance: number, type: MobId = 'son_tru'): { game: Game; mob: Mob } {
  const character = createVeteran(20, classId);
  character.skills = [5, 5, 5, 5, 5, 5, 0, 0];
  Object.assign(character, { map: 'linh_dien', x: 80, y: 25 });
  const game = new Game(character, 4);
  const mob = game.mobs.find(candidate => candidate.type === type && !candidate.rank)!;
  game.world.mobs = [mob];
  Object.assign(mob, { hp: 1e7, stats: { ...mob.stats, hp: 1e7, eva: 0, atk: 1 } });
  game.motion.x = mob.body.x - distance;
  game.motion.y = mob.homeY;
  game.motion.face = 1;
  Object.assign(game.stats, { acc: 1e9, crit: 0 });
  character.hp = game.stats.hp;
  character.mp = game.stats.mp;
  game.drainEvents();
  return { game, mob };
}
/** Giữ con quái đứng im rồi tung một chiêu, trả về máu nó mất trong bấy nhiêu giây. */
function damageOf(game: Game, mob: Mob, skillId: string, seconds = 2.5) {
  const hpBefore = mob.hp;
  const { x } = mob.body;
  const skill = slotOf(game.character.classId, skillId);
  game.character.mp = game.stats.mp;
  game.tick({ ...noInput(), skill, targetId: mob.id });
  wait(game, seconds, () => {
    mob.rootTimer = 1;
    mob.body.x = x;
  });
  game.skillCooldowns.fill(0);
  return hpBefore - mob.hp;
}
const attackFor = (game: Game, mob: Mob, seconds: number) => {
  const { x } = mob.body;
  for (let tick = 0; tick < seconds * 60; tick++) {
    mob.rootTimer = 1;
    mob.body.x = x;
    game.tick({ ...noInput(), attack: true, targetId: mob.id });
  }
};

describe('Thể Tu', () => {
  it('nhịp thứ ba bổ đất trúng cả hai bên và làm chảy máu', () => {
    const { game, mob } = faceMob('the', 30);
    const other = { ...mob, id: mob.id + 1000, body: { ...mob.body, x: game.motion.x - 24 }, threat: new Map() };
    other.bleed = { timer: 0, damage: 0 };
    game.world.mobs.push(other);
    attackFor(game, mob, 0.8);
    expect(other.hp).toBe(1e7);
    attackFor(game, mob, 1);
    expect(other.hp).toBeLessThan(1e7);
    expect(mob.bleed.timer).toBeGreaterThan(0);
    const hpBefore = mob.hp;
    wait(game, 1.5);
    expect(mob.hp).toBeLessThan(hpBefore);
  });
  it('trúng đòn thì tích Huyết Khí, đầy thì chiêu kế mạnh hơn rồi về không', () => {
    const { game, mob } = faceMob('the', 40);
    const { max, bonus } = CLASSES.the.charge!;
    game.charge = max - 1;
    const plain = damageOf(game, mob, 'toan_phong');
    expect(game.charge, 'chưa đầy thì giữ lại').toBe(max - 1);
    while (game.charge < max) {
      game.invulnerableTimer = 0;
      hurtPlayer(game, 10);
    }
    wait(game, 1);
    game.motion.x = mob.body.x - 40;
    const charged = damageOf(game, mob, 'toan_phong');
    expect(game.charge).toBe(0);
    expect(charged / plain).toBeGreaterThan(1 + bonus * max - 0.25);
  });
  it('Huyền Thiết Thân giảm sát thương và không cho gì làm chậm chân', () => {
    const { game } = faceMob('the', 200);
    const lostTo = () => {
      const hpBefore = game.character.hp;
      while (game.character.hp === hpBefore) {
        game.invulnerableTimer = 0;
        hurtPlayer(game, 600, false, 20);
      }
      return hpBefore - game.character.hp;
    };
    const plain = lostTo();
    game.shieldTimer = 5;
    expect(lostTo() / plain).toBeLessThan(0.75);
    expect(game.guard?.isSteady).toBe(true);
  });
  it('mất máu càng nhiều, Khai Thiên Nhất Phủ càng nặng', () => {
    const { game, mob } = faceMob('the', 50);
    const healthy = damageOf(game, mob, 'khai_thien');
    game.character.hp = game.stats.hp * 0.1;
    game.motion.x = mob.body.x - 50;
    expect(damageOf(game, mob, 'khai_thien') / healthy).toBeGreaterThan(1.2);
  });
  it('bị khiêu khích thì quái bỏ người đánh đau hơn để quay sang mình', () => {
    const { game: hunter, mob } = faceMob('kiem', 40);
    const tank = new Game(createVeteran(20, 'the'), 5);
    tank.enterMap('linh_dien', 80, 25, hunter.world);
    tank.motion.x = mob.body.x + 60;
    tank.motion.y = mob.homeY;
    hunter.world.damageMob(mob, 5000, false, false, hunter);
    wait(hunter, 0.1);
    expect(mob.face, 'đang nhìn người gây nhiều sát thương').toBe(-1);
    mob.state = 'chase';
    tauntMob(mob, tank, 3);
    wait(hunter, 0.1);
    expect(mob.face).toBe(1);
  });
});

describe('Cung Tu', () => {
  it('đòn thường bắn trúng từ xa mới tích Tiễn Ý, và không quá mức tối đa', () => {
    const near = faceMob('cung', 30);
    attackFor(near.game, near.mob, 3);
    expect(near.mob.hp).toBeLessThan(1e7);
    expect(near.game.charge).toBe(0);
    const far = faceMob('cung', 150);
    attackFor(far.game, far.mob, 6);
    expect(far.game.charge).toBe(CLASSES.cung.charge!.max);
    damageOf(far.game, far.mob, 'xuyen_van', 0.1);
    expect(far.game.charge).toBe(0);
  });
  it('càng đứng xa bắn càng đau', () => {
    const damageFrom = (distance: number) => {
      const { game, mob } = faceMob('cung', distance);
      return damageOf(game, mob, 'xa_nhat');
    };
    expect(damageFrom(190) / damageFrom(40)).toBeGreaterThan(1.15);
  });
  it('Định Thân Tiễn ghim chân đúng một con', () => {
    const { game, mob } = faceMob('cung', 100);
    game.tick({ ...noInput(), skill: slotOf('cung', 'dinh_than'), targetId: mob.id });
    wait(game, 0.6);
    expect(mob.rootTimer).toBeGreaterThan(1);
    expect(mob.heldBy).toBe('pin');
  });
  it('Hồi Yến Bộ lùi ra xa mà mặt vẫn nhìn về phía địch', () => {
    const { game, mob } = faceMob('cung', 30);
    game.tick({ ...noInput(), skill: slotOf('cung', 'hoi_yen'), targetId: mob.id });
    wait(game, 0.3);
    expect(mob.body.x - game.motion.x).toBeGreaterThan(90);
    expect(game.motion.face).toBe(1);
  });
});

describe('khống chế', () => {
  it('trùm không bị giữ chân mà hở thế thủ', () => {
    const { mob } = faceMob('kiem', 50);
    holdMob(mob, 2, 'stun');
    expect(mob.rootTimer).toBe(2);
    expect(defenseOf(mob)).toBe(mob.stats.def);
    const boss: Mob = { ...mob, def: { ...mob.def, boss: true }, rootTimer: 0 };
    holdMob(boss, 2, 'stun');
    expect(boss.rootTimer).toBe(0);
    expect(defenseOf(boss)).toBeLessThan(boss.stats.def);
  });
});

it.each(CLASS_IDS)('%s có đủ sáu chiêu, hai tâm pháp và mở đúng cấp như nhau', classId => {
  const { skills } = CLASSES[classId];
  expect(skills.map(({ level }) => level)).toEqual([2, 5, 8, 12, 15, 18, 10, 14]);
  expect(skills.map(({ passive }) => !!passive)).toEqual([false, false, false, false, false, false, true, true]);
});
