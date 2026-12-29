import { describe, expect, it } from 'vitest';
import { isLit, MAPS, noInput, QUEEN_SOOTHED, QUEEN_WEEP, SINGER_SONG, TILE } from '../src';
import type { Game, Mob, MobId } from '../src';
import { interact } from '../src/game/interaction';
import { holdMob } from '../src/world/control';
import { addMob } from '../src/world/spawning';
import { killMob, startVeteranAt, wait } from './helpers/test-games';

const LEVEL = 27;
/** Đứng ở tầng có loài này, chỉ giữ lại đúng những con cần. */
function meet(type: MobId, x: number, y: number, count = 1) {
  const game = startVeteranAt('tram_thien', x, y, LEVEL);
  const mobs = game.mobs.filter(mob => mob.type === type && mob.homeY === y * TILE).slice(0, count);
  expect(mobs).toHaveLength(count);
  game.world.mobs = mobs;
  return { game, mobs };
}
const placeAt = (game: Game, { body }: Mob, gap: number) => {
  Object.assign(body, { x: game.motion.x + gap, y: game.motion.y, onGround: true });
};
/** Chạy game mà không đòn nào chạm được người chơi, dừng khi gặp điều đang đợi. */
function waitUntil(game: Game, seconds: number, isReached: () => boolean): boolean {
  for (let tick = 0; tick < seconds * 60; tick++) {
    game.invulnerableTimer = 1;
    game.tick(noInput());
    if (isReached()) return true;
  }
  return false;
}

describe('San Hô Vệ', () => {
  const shards = ({ world }: Game) => world.shots.filter(({ kind }) => kind === 'shard');
  function breakGuard(gap: number) {
    const { game, mobs } = meet('san_ho_ve', 56, 30);
    placeAt(game, mobs[0], gap);
    game.character.hp = game.stats.hp;
    killMob(game, mobs[0]);
    const events = wait(game, 0.4);
    expect(events.some(event => event.type === 'effect' && event.effect === 'crackle')).toBe(true);
    expect(shards(game), 'giáp rạn trước, chưa bắn').toHaveLength(0);
    return game;
  }

  it('ngã xuống thì giáp rạn, một lúc sau mới bắn mảnh: đứng sát thì trúng', () => {
    const game = breakGuard(20);
    let flying = 0;
    wait(game, 1, () => (flying = Math.max(flying, shards(game).length)));
    expect(flying).toBeGreaterThan(4);
    expect(game.character.hp).toBeLessThan(game.stats.hp);
  });
  it('lùi ra xa thì mảnh vỡ không với tới', () => {
    const game = breakGuard(170);
    wait(game, 1.5);
    expect(game.character.hp).toBe(game.stats.hp);
  });
});

describe('Giao Nhân Nhạc Sư', () => {
  function meetWoundedGuard() {
    const { game, mobs } = meet('giao_nhan_nhac_su', 108, 62);
    const [singer] = mobs;
    placeAt(game, singer, 90);
    const friend = addMob(game.world, 'san_ho_ve', 108, 108, 62);
    placeAt(game, friend, 60);
    friend.hp = Math.round(friend.stats.hp * 0.4);
    for (const mob of [singer, friend]) {
      game.world.wake(mob);
    }
    expect(waitUntil(game, 8, () => singer.state === 'wind' && singer.attackIndex === SINGER_SONG)).toBe(true);
    return { game, singer, friend, hpBefore: friend.hp };
  }

  it('hát xong một câu thì đồng bọn lành vết thương', () => {
    const { game, friend, hpBefore } = meetWoundedGuard();
    wait(game, 1.2);
    expect(friend.hp).toBeGreaterThan(hpBefore + friend.stats.hp * 0.1);
  });
  it('bị choáng giữa câu thì câu hát đứt, không ai lành', () => {
    const { game, singer, friend, hpBefore } = meetWoundedGuard();
    holdMob(singer, 1.5, 'stun');
    wait(game, 1.2);
    expect(friend.hp).toBeLessThanOrEqual(hpBefore);
  });
});

describe('Giao Nhân Hậu', () => {
  function meetQueen() {
    const { game, mobs } = meet('giao_nhan_hau', 50, 62);
    const [queen] = mobs;
    placeAt(game, queen, 90);
    game.world.wake(queen);
    return { game, queen };
  }
  const litShells = ({ world }: Game) => world.devices.filter(device => device.kind === 'shell' && isLit(device));

  it('bà khóc thì ba vỏ sò gần người nhất đọng ngọc sáng', () => {
    const { game, queen } = meetQueen();
    expect(litShells(game)).toHaveLength(0);
    expect(waitUntil(game, 12, () => queen.state === 'wind' && queen.attackIndex === QUEEN_WEEP)).toBe(true);
    const playerX = game.motion.x;
    expect(waitUntil(game, 3, () => litShells(game).length === 3)).toBe(true);
    const farthest = Math.max(...litShells(game).map(({ prop }) => Math.abs(prop.x * TILE + 8 - playerX)));
    const dark = MAPS.tram_thien.props.filter(
      prop => prop.kind === 'shell' && !litShells(game).some(device => device.prop === prop),
    );
    expect(dark.every(prop => Math.abs(prop.x * TILE + 8 - playerX) >= farthest - TILE)).toBe(true);
  });
  it('nhặt ngọc ném trả thì bà mất một mảng máu và lặng đi, sò tắt thì không nhặt được', () => {
    const { game, queen } = meetQueen();
    const [shell] = game.world.devices.filter(({ kind }) => kind === 'shell');
    Object.assign(game.motion, { x: shell.prop.x * TILE + 8, y: shell.prop.y * TILE });
    interact(game);
    expect(game.carrying, 'chưa có lệ').toBeNull();
    shell.litTimer = 5;
    interact(game);
    expect(game.carrying).toBe('pearl');
    expect(isLit(shell)).toBe(false);
    placeAt(game, queen, 80);
    game.motion.face = 1;
    const hpBefore = queen.hp;
    game.tick({ ...noInput(), attack: true, targetId: queen.id });
    expect(waitUntil(game, 1.5, () => queen.attackIndex === QUEEN_SOOTHED)).toBe(true);
    expect(queen.state).toBe('rest');
    expect(hpBefore - queen.hp).toBeGreaterThanOrEqual(Math.round(queen.stats.hp * 0.06));
  });
  it('sóng nước chạy hai phía sát đất: nhảy lên là qua', () => {
    const { game } = meetQueen();
    game.character.hp = game.stats.hp;
    expect(waitUntil(game, 14, () => game.world.shots.some(({ kind }) => kind === 'gust'))).toBe(true);
    const waves = game.world.shots.filter(({ kind }) => kind === 'gust');
    expect(new Set(waves.map(({ vx }) => Math.sign(vx)))).toEqual(new Set([-1, 1]));
    expect(waves.every(({ y }) => game.motion.y - y < 24)).toBe(true);
  });
});
