import { describe, expect, it } from 'vitest';
import { MAPS } from '../src';
import { allowsFlight } from '../src/content/maps/map-types';
import { createHazard } from '../src/world/entities';
import { startVeteranAt, wait } from './helpers/test-games';

describe('bay theo cảnh giới', () => {
  const foundation = { canFly: true, realm: 1 };

  it('vùng không ghi cảnh giới thì ai cũng phải đi bộ', () => {
    expect(allowsFlight(MAPS.truc_lam, { canFly: true, realm: 9 })).toBe(false);
  });
  it('Vân Hải thì Trúc Cơ bay được, biển sâu thì phải Kim Đan', () => {
    expect(allowsFlight(MAPS.van_hai, foundation)).toBe(true);
    expect(allowsFlight({ flyFromRealm: 2 }, foundation)).toBe(false);
    expect(allowsFlight({ flyFromRealm: 2 }, { canFly: true, realm: 2 })).toBe(true);
  });
  it('chưa học ngự kiếm thì cảnh giới nào cũng không bay', () => {
    expect(allowsFlight(MAPS.van_hai, { canFly: false, realm: 2 })).toBe(false);
  });
});

describe('khiên che một phía', () => {
  const game = startVeteranAt('co_chien', 30, 44);
  const guard = game.mobs.find(({ type, rank }) => type === 'am_binh' && !rank)!;
  Object.assign(guard, { state: 'chase', face: 1 });

  it('đánh trước mặt chỉ lọt một phần, đánh sau lưng thì trúng đủ', () => {
    expect(game.world.shieldLeak(guard, guard.body.x + 40)).toBe(0.3);
    expect(game.world.shieldLeak(guard, guard.body.x - 40)).toBe(1);
  });
  it('đang vung giáo thì khiên hạ xuống', () => {
    expect(game.world.shieldLeak({ ...guard, state: 'wind' }, guard.body.x + 40)).toBe(1);
  });
});

describe('vùng nguy hiểm còn lại sau đòn', () => {
  /** Máu mất mỗi lần trúng khi đứng yên trong vùng, tính theo phần máu tối đa. */
  function hitsTaken(linger: number, moveAfter = Infinity) {
    const game = startVeteranAt('truc_lam', 6, 28);
    game.world.mobs = [];
    const { x, y } = game.motion;
    game.world.hazards.push(
      createHazard({ id: 1, kind: 'fire', x, y, w: 60, h: 40, timer: 0.5, hpFraction: 0.1, linger }),
    );
    const hits: number[] = [];
    let elapsed = 0;
    let hpBefore = game.character.hp;
    wait(game, 4, () => {
      elapsed += 1 / 60;
      const lost = (hpBefore - game.character.hp) / game.stats.hp;
      if (lost > 0.01) hits.push(lost);
      hpBefore = game.character.hp;
      game.invulnerableTimer = 0;
      if (elapsed > moveAfter) game.motion.x = x + 120;
    });
    expect(game.hazards, 'hết giờ thì vùng phải biến mất').toHaveLength(0);
    return hits;
  }

  it('đòn thường chỉ trúng một lần', () => {
    expect(hitsTaken(0)).toHaveLength(1);
  });
  it('lửa còn cháy thì đứng trong đó bị bỏng tiếp, nhẹ hơn lúc sét đánh', () => {
    const [strike, ...burns] = hitsTaken(2);
    expect(burns.length).toBeGreaterThanOrEqual(3);
    for (const burn of burns) expect(burn).toBeLessThan(strike * 0.6);
  });
  it('bước ra ngoài thì thôi bỏng', () => {
    expect(hitsTaken(2, 0.7)).toHaveLength(1);
  });
});

describe('sét biển', () => {
  it('đánh theo nhịp ở những chỗ cố định, báo trước đủ lâu, và luôn chừa chỗ bên cạnh', () => {
    const game = startVeteranAt('toai_tinh', 60, 44, 21);
    game.world.mobs = [];
    const strikes = new Map<number, { x: number; warning: number; at: number }>();
    let elapsed = 0;
    wait(game, 20, () => {
      elapsed += 1 / 60;
      game.invulnerableTimer = 1;
      for (const { id, x, duration } of game.hazards) {
        if (!strikes.has(id)) strikes.set(id, { x, warning: duration, at: elapsed });
      }
    });
    const all = [...strikes.values()];
    expect(all.length).toBeGreaterThan(6);
    expect(new Set(all.map(({ x }) => x)).size, 'chỗ đánh lặp lại').toBeLessThan(all.length);
    expect(Math.min(...all.map(({ warning }) => warning))).toBeGreaterThanOrEqual(0.8);
    for (const strike of all) {
      const neighbours = all.filter(other => other !== strike && Math.abs(other.at - strike.at) < 0.5);
      expect(neighbours.every(({ x }) => Math.abs(x - strike.x) > 160)).toBe(true);
    }
  });
});
