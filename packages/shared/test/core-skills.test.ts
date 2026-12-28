import { describe, expect, it } from 'vitest';
import { CLASSES, hurtPlayer } from '../src';
import type { ClassId } from '../src';
import { noInput } from '../src/game/input';
import { addCompanion, attackFor, damageOf, faceMob, slotOf } from './helpers/duel';
import { wait } from './helpers/test-games';

const castOn = (classId: ClassId, skillId: string, distance: number) => {
  const { game, mob } = faceMob(classId, distance);
  game.tick({ ...noInput(), skill: slotOf(classId, skillId), targetId: mob.id });
  return { game, mob };
};

describe('thần thông Kim Đan', () => {
  it('Kiếm Đan giáng xuống sau nửa giây, rồi kiếm khí còn rền thêm một nhịp', () => {
    const { game, mob } = castOn('kiem', 'kiem_dan', 60);
    wait(game, 0.4);
    expect(mob.hp, 'còn đang giơ tay').toBe(1e7);
    wait(game, 0.2);
    const firstCut = 1e7 - mob.hp;
    expect(firstCut).toBeGreaterThan(0);
    wait(game, 0.4);
    const aftershock = 1e7 - mob.hp - firstCut;
    expect(aftershock).toBeGreaterThan(firstCut * 0.3);
    expect(aftershock).toBeLessThan(firstCut * 0.6);
  });
  it('Ngũ Hành nổ đủ năm hệ: chí mạng, chậm, hồi máu, bỏng, choáng', () => {
    const { game, mob } = faceMob('phap', 90);
    game.character.hp = game.stats.hp * 0.5;
    game.drainEvents();
    game.tick({ ...noInput(), skill: slotOf('phap', 'ngu_hanh'), targetId: mob.id });
    let longestSlow = 0;
    let longestHold = 0;
    const events = wait(game, 2, () => {
      longestSlow = Math.max(longestSlow, mob.slowTimer);
      longestHold = Math.max(longestHold, mob.rootTimer);
    });
    const bursts = events.filter(event => event.type === 'effect' && event.effect === 'elementBurst');
    expect(bursts.map(event => event.type === 'effect' && event.radius)).toEqual([0, 1, 2, 3, 4]);
    expect(events.some(event => event.type === 'damage' && event.byPlayer && event.crit)).toBe(true);
    expect(events.some(({ type }) => type === 'heal')).toBe(true);
    expect(longestSlow).toBeGreaterThan(2);
    expect(mob.burn.timer).toBeGreaterThan(0);
    expect(longestHold).toBeGreaterThan(0.5);
  });
  it('Kim Cương Bất Hoại: trúng đòn nặng mấy cũng còn một giọt máu, càng chịu nhiều thì cú nổ cuối càng mạnh', () => {
    const lastBlast = (hits: number) => {
      const { game, mob } = castOn('the', 'kim_cuong', 40);
      for (let i = 0; i < hits; i++) {
        game.invulnerableTimer = 0;
        hurtPlayer(game, game.stats.hp * 5);
      }
      expect(game.character.hp).toBeGreaterThanOrEqual(1);
      expect(game.deadTimer).toBe(0);
      const { x } = mob.body;
      wait(game, CLASSES.the.skills[slotOf('the', 'kim_cuong')].form!.seconds + 0.2, () => {
        mob.rootTimer = 1;
        mob.body.x = x;
      });
      return 1e7 - mob.hp;
    };
    const unhurt = lastBlast(0);
    expect(unhurt).toBeGreaterThan(0);
    expect(lastBlast(3) / unhurt).toBeGreaterThan(1.7);
  });
  it('hết Kim Cương Bất Hoại thì lại ngã như thường', () => {
    const { game } = castOn('the', 'kim_cuong', 200);
    wait(game, 5.2);
    game.invulnerableTimer = 0;
    hurtPlayer(game, game.stats.hp * 5);
    expect(game.deadTimer).toBeGreaterThan(0);
  });
  it('Cửu Tinh bắn chín mũi, con đang nhắm ngã giữa chừng thì mấy mũi sau tìm con khác', () => {
    const { game, mob } = faceMob('cung', 120);
    const next = { ...mob, id: mob.id + 1000, body: { ...mob.body, x: mob.body.x + 20 }, threat: new Map() };
    game.world.mobs.push(next);
    Object.assign(mob, { hp: 1, stats: { ...mob.stats, hp: 1 } });
    game.tick({ ...noInput(), skill: slotOf('cung', 'cuu_tinh'), targetId: mob.id });
    const shotIds = new Set<number>();
    wait(game, 2, () => {
      for (const shot of game.world.shots) {
        if (shot.kind === 'star') {
          shotIds.add(shot.id);
        }
      }
    });
    expect(shotIds.size).toBe(9);
    expect(mob.state).toBe('dead');
    expect(next.hp).toBeLessThan(1e7);
  });
  it('Phượng Minh đỡ đồng đội đã ngã dậy và hồi máu cho cả đội, người ngoài thì không', () => {
    const { game } = faceMob('cam', 220);
    game.partyId = 'đội';
    const fallen = addCompanion(game, -60, 'đội');
    const stranger = addCompanion(game, -60, '');
    for (const person of [fallen, stranger]) {
      hurtPlayer(person, 1e6);
      expect(person.deadTimer).toBeGreaterThan(0);
    }
    game.tick({ ...noInput(), skill: slotOf('cam', 'phuong_minh') });
    wait(game, 0.6);
    expect(fallen.deadTimer).toBe(0);
    expect(fallen.character.hp).toBeGreaterThan(fallen.stats.hp * 0.3);
    expect(stranger.deadTimer).toBeGreaterThan(0);
  });
  it('đang Bách Quỷ thì lũ quỷ tự cào quái quanh mình, và đòn nào cũng tính là đánh sau lưng', () => {
    const { game, mob } = castOn('anh', 'bach_quy', 30);
    wait(game, 0.8);
    const events = wait(game, 1.6);
    const claws = events.filter(event => event.type === 'effect' && event.effect === 'ghostClaw');
    expect(claws.length).toBeGreaterThanOrEqual(3);
    expect(mob.hp).toBeLessThan(1e7);
    Object.assign(game.motion, { x: mob.body.x - 30, face: 1 });
    mob.face = -1; // đang nhìn thẳng vào mình
    game.charge = 0;
    attackFor(game, mob, 0.2);
    expect(game.charge).toBe(2);
  });
  it('tung chiêu hóa thân không làm mất Huyết Khí hay Hồn Ấn đã tích', () => {
    const { game, mob } = faceMob('anh', 60);
    game.charge = CLASSES.anh.charge!.max;
    damageOf(game, mob, 'bach_quy', 0.1);
    expect(game.charge).toBe(CLASSES.anh.charge!.max);
  });
});
