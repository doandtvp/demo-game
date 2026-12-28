import { describe, expect, it } from 'vitest';
import { attackNow, CLASS_IDS, CLASSES, defenseOf, Game, hitMob, holdMob, hurtPlayer, tauntMob } from '../src';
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

/** Thêm một người đứng cách `game` bấy nhiêu điểm ảnh trong cùng một khu. */
function addCompanion(game: Game, distance: number, partyId: string): Game {
  const companion = new Game(createVeteran(20, 'kiem'), 7);
  companion.enterMap('linh_dien', 80, 25, game.world);
  Object.assign(companion.motion, { x: game.motion.x + distance, y: game.motion.y });
  companion.partyId = partyId;
  companion.stats.acc = 1e9;
  companion.character.hp = 100;
  return companion;
}

describe('Cầm Tu', () => {
  it('ba đòn thường trúng đích thì chiêu kế ngân lại lần nữa, chưa đủ nốt thì giữ lại', () => {
    const { game, mob } = faceMob('cam', 60);
    const { max, echo } = CLASSES.cam.charge!;
    attackFor(game, mob, 0.4);
    expect(game.charge).toBe(1);
    const plain = damageOf(game, mob, 'sat_am');
    expect(game.charge, 'chưa đủ nốt').toBe(1);
    attackFor(game, mob, 2);
    expect(game.charge).toBe(max);
    wait(game, 1);
    const echoed = damageOf(game, mob, 'sat_am');
    expect(game.charge).toBe(0);
    expect(Math.abs(echoed / plain - (1 + echo!.power))).toBeLessThan(0.15);
  });
  it('Hồi Xuân Khúc hồi máu cho đồng đội đứng gần, không hồi cho người ngoài hay người ở xa', () => {
    const { game } = faceMob('cam', 200);
    game.partyId = 'đội';
    const near = addCompanion(game, -60, 'đội');
    const stranger = addCompanion(game, -60, '');
    const far = addCompanion(game, -400, 'đội');
    game.character.hp = 100;
    game.tick({ ...noInput(), skill: slotOf('cam', 'hoi_xuan') });
    wait(game, 0.5);
    const { base, perLevel } = CLASSES.cam.skills[slotOf('cam', 'hoi_xuan')].heal!;
    const healed = 100 + near.stats.hp * (base + perLevel * 4);
    expect(near.character.hp).toBeCloseTo(healed, -1);
    expect(game.character.hp).toBeGreaterThan(100 + game.stats.hp * base);
    expect(stranger.character.hp).toBe(100);
    expect(far.character.hp).toBe(100);
  });
  it('đứng trong Cửu Tiêu Hoàn Bội thì đồng đội đánh đau hơn, hết vùng thì thôi', () => {
    const { game, mob } = faceMob('cam', 60);
    game.partyId = 'đội';
    const friend = addCompanion(game, 0, 'đội');
    const stranger = addCompanion(game, 0, '');
    const before = attackNow(friend);
    game.tick({ ...noInput(), skill: slotOf('cam', 'cuu_tieu'), targetId: mob.id });
    wait(game, 0.6);
    expect(attackNow(friend) / before).toBeCloseTo(1.23, 2);
    expect(attackNow(stranger)).toBe(before);
    wait(friend, 2);
    expect(attackNow(friend)).toBe(before);
  });
  it('Trấn Hồn Khúc ru ngủ; đòn đánh thức đau hơn và kẻ vừa tỉnh thì chậm chân', () => {
    const { game, mob } = faceMob('cam', 80);
    const lostToHit = () => {
      const hpBefore = mob.hp;
      hitMob(game, mob, 1, 0);
      return hpBefore - mob.hp;
    };
    const awake = lostToHit();
    game.tick({ ...noInput(), skill: slotOf('cam', 'tran_hon'), targetId: mob.id });
    wait(game, 1);
    expect(mob.heldBy).toBe('sleep');
    expect(mob.rootTimer).toBeGreaterThan(3);
    expect(lostToHit() / awake).toBeGreaterThan(1.4);
    expect(mob.rootTimer).toBe(0);
    expect(mob.slowTimer).toBeGreaterThan(0);
    expect(lostToHit() / awake).toBeLessThan(1.2);
  });
  it('Lăng Ba để lại sóng âm ở chỗ vừa rời đi', () => {
    const { game, mob } = faceMob('cam', 20);
    const hpBefore = mob.hp;
    game.tick({ ...noInput(), skill: slotOf('cam', 'lang_ba'), targetId: mob.id });
    wait(game, 0.6);
    expect(game.motion.x - mob.body.x).toBeGreaterThan(50);
    expect(mob.hp).toBeLessThan(hpBefore);
  });
});

describe('Ảnh Tu', () => {
  /** Đặt người chơi đứng trước mặt hoặc sau lưng con quái đang bị giữ im, rồi vung một nhát. */
  const strikeFrom = (side: 'front' | 'behind') => {
    const { game, mob } = faceMob('anh', 30);
    mob.face = side === 'front' ? -1 : 1;
    attackFor(game, mob, 0.2);
    return game;
  };
  it('đánh trước mặt khắc một Hồn Ấn, đánh sau lưng khắc hai, đủ năm thì dồn vào chiêu kế', () => {
    expect(strikeFrom('front').charge).toBe(1);
    expect(strikeFrom('behind').charge).toBe(2);
    const { game, mob } = faceMob('anh', 30);
    const { max, bonus } = CLASSES.anh.charge!;
    game.charge = max - 1;
    const plain = damageOf(game, mob, 'nguyet_nha');
    expect(game.charge, 'chưa đủ thì giữ lại').toBe(max - 1);
    game.charge = max;
    const finishing = damageOf(game, mob, 'nguyet_nha');
    expect(game.charge).toBe(0);
    expect(finishing / plain).toBeGreaterThan(1 + bonus * max - 0.15);
  });
  it('Độn Ảnh làm quái mất dấu; đòn kế chắc chắn chí mạng, tính là đánh sau lưng rồi hiện hình', () => {
    const { game, mob } = faceMob('anh', 60);
    mob.aggressive = true;
    game.tick({ ...noInput(), skill: slotOf('anh', 'don_anh') });
    const x = mob.body.x;
    wait(game, 1.5);
    expect(game.guard?.hides).toBe(true);
    expect(mob.body.x, 'mất dấu thì đứng im').toBe(x);
    expect(game.character.hp).toBe(game.stats.hp);
    game.motion.x = mob.body.x - 30;
    mob.face = -1;
    game.drainEvents();
    game.tick({ ...noInput(), attack: true, targetId: mob.id });
    const hits = wait(game, 0.3).filter(event => event.type === 'damage' && event.byPlayer);
    expect(hits).toMatchObject([{ crit: true }]);
    expect(game.charge).toBe(2);
    expect(game.guard).toBeUndefined();
  });
  it('thủ lĩnh vẫn đánh hơi ra người đang ẩn thân', () => {
    const { game, mob } = faceMob('anh', 140);
    Object.assign(mob, { rank: 2, aggressive: true });
    game.tick({ ...noInput(), skill: slotOf('anh', 'don_anh') });
    const x = mob.body.x;
    wait(game, 0.5);
    expect(mob.body.x).toBeLessThan(x);
  });
  it('Câu Hồn giật quái về sát mình và chổng lưng lại; gặp thủ lĩnh thì mình bị kéo tới', () => {
    const light = faceMob('anh', 90);
    const { x: startX } = light.game.motion;
    light.game.tick({ ...noInput(), skill: slotOf('anh', 'cau_hon'), targetId: light.mob.id });
    wait(light.game, 0.6);
    expect(light.game.motion.x).toBe(startX);
    expect(light.mob.body.x - startX).toBeLessThan(30);
    expect(light.mob.face, 'chổng lưng về phía mình').toBe(1);
    const heavy = faceMob('anh', 90);
    heavy.mob.rank = 2;
    heavy.mob.rootTimer = 5;
    const { x: bossX } = heavy.mob.body;
    heavy.game.tick({ ...noInput(), skill: slotOf('anh', 'cau_hon'), targetId: heavy.mob.id });
    wait(heavy.game, 0.6);
    expect(heavy.mob.body.x).toBe(bossX);
    expect(bossX - heavy.game.motion.x).toBeLessThan(45);
  });
  it('Di Hình Hoán Vị hiện ra sau lưng địch, mặt quay về phía nó, địch chưa kịp quay lại', () => {
    const { game, mob } = faceMob('anh', 90);
    mob.face = -1;
    game.tick({ ...noInput(), skill: slotOf('anh', 'di_hinh'), targetId: mob.id });
    expect(game.motion.x).toBeGreaterThan(mob.body.x);
    wait(game, 0.4);
    expect(game.motion.face).toBe(-1);
    expect(mob.face).toBe(-1);
    expect(mob.hp).toBeLessThan(1e7);
  });
  it('Tỏa Hồn Liên trói cả nhóm', () => {
    const { game, mob } = faceMob('anh', 90);
    game.tick({ ...noInput(), skill: slotOf('anh', 'toa_hon'), targetId: mob.id });
    wait(game, 0.5);
    expect(mob.heldBy).toBe('chain');
    expect(mob.rootTimer).toBeGreaterThan(2);
  });
  it('địch càng ít máu, Vô Thường Đoạt Mệnh càng nặng', () => {
    const { game, mob } = faceMob('anh', 50);
    const healthy = damageOf(game, mob, 'vo_thuong');
    mob.hp = mob.stats.hp * 0.1;
    expect(damageOf(game, mob, 'vo_thuong') / healthy).toBeGreaterThan(1.7);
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
