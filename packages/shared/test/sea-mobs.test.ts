import { describe, expect, it } from 'vitest';
import { Game, ISLAND_DIVE, ISLAND_EMERGE, TRIBULATIONS } from '../src';
import type { MobId } from '../src';
import { hitMob } from '../src/game/combat';
import { addMob } from '../src/world/spawning';
import { createVeteran, startVeteranAt, wait } from './helpers/test-games';

const SEA_BED = 44;
/** Trên biển Toái Tinh Hải, chỉ giữ lại một con quái đứng cách người chơi vài điểm ảnh. */
function faceOneMob(type: MobId, x: number, y: number, gap: number) {
  const game = startVeteranAt('toai_tinh', x, y, 23);
  const mob = game.mobs.find(candidate => candidate.type === type)!;
  game.world.mobs = [mob];
  Object.assign(mob.body, { x: game.motion.x + gap, y: game.motion.y });
  Object.assign(mob, { homeY: game.motion.y, minX: mob.body.x - 90, maxX: mob.body.x + 90 });
  Object.assign(mob, { face: gap > 0 ? -1 : 1, aggressive: true, state: 'chase' });
  return { game, mob };
}
/** Đứng yên, không đòn nào làm bị thương, ghi lại mọi thế của con quái. */
function watch(game: Game, seconds: number, onTick: () => void) {
  wait(game, seconds, () => {
    game.invulnerableTimer = 1;
    onTick();
  });
}

describe('Toái Giáp Giải', () => {
  it('giơ càng thì che trước mặt, bổ xong càng kẹt là hở', () => {
    const { game, mob } = faceOneMob('toai_giap_giai', 70, SEA_BED, 40);
    const leaks = { chase: 0, rest: 0 };
    watch(game, 6, () => {
      if (mob.state === 'chase' || mob.state === 'rest') {
        leaks[mob.state] = game.world.shieldLeak(mob, mob.body.x + mob.face * 40);
      }
    });
    expect(leaks.chase).toBeLessThan(1);
    expect(leaks.rest).toBe(1);
  });
});

describe('Kiếm Ngư', () => {
  it('phóng qua khỏi người chơi rồi mắc cạn', () => {
    const { game, mob } = faceOneMob('kiem_ngu', 178, 26, 70);
    const seen: string[] = [];
    let landedAt = 0;
    watch(game, 2.4, () => {
      if (seen.at(-1) !== mob.state) seen.push(mob.state);
      if (mob.state === 'rest') landedAt ||= mob.body.x;
    });
    expect(seen.join(' ')).toContain('wind act rest');
    expect(landedAt).toBeLessThan(game.motion.x);
  });
  it('sau lưng người chơi là nước sâu thì không phóng ra biển', () => {
    const { game, mob } = faceOneMob('kiem_ngu', 169, 26, 60);
    watch(game, 8, () => expect(mob.body.y).toBeLessThan((26 + 1) * 16));
  });
});

describe('Ngao Đảo', () => {
  const faceTurtle = (gap: number, x = 176) => faceOneMob('ngao_dao', x, SEA_BED, gap);

  it('chưa ai tới gần thì nằm im làm đảo', () => {
    const { game, mob } = faceTurtle(200);
    Object.assign(mob, { aggressive: false, state: 'idle' });
    const { x } = mob.body;
    watch(game, 4, () => expect(mob.state).toBe('idle'));
    expect(mob.body.x).toBe(x);
  });
  it('đánh vào mai gần như không thủng, đánh trước đầu thì đủ', () => {
    const { game, mob } = faceTurtle(80);
    expect(game.world.shieldLeak(mob, mob.body.x + mob.face * 60)).toBe(1);
    expect(game.world.shieldLeak(mob, mob.body.x - mob.face * 60)).toBeLessThan(0.1);
  });
  it('người chơi đứng yên trước mặt thì nó vẫn lặn, và trồi lên đúng chỗ người chơi', () => {
    const { game, mob } = faceTurtle(80);
    mob.specialCooldown = 7;
    let wasSubmerged = false;
    let emergedAt = 0;
    watch(game, 14, () => {
      if (mob.state === 'act' && mob.attackIndex === ISLAND_DIVE) {
        wasSubmerged = true;
        expect(hitMob(game, mob, 1, 0, true), 'đang lặn thì không đánh trúng được').toBe(false);
      }
      if (mob.attackIndex === ISLAND_EMERGE) emergedAt ||= mob.body.x;
    });
    expect(wasSubmerged).toBe(true);
    expect(Math.abs(emergedAt - game.motion.x)).toBeLessThan(1);
  });
  it('leo lên xác thuyền thì nước dâng không tới', () => {
    const isFlooded = (y: number) => {
      const { game, mob } = faceTurtle(120, 178);
      game.motion.y = game.prevY = y * 16;
      mob.specialCooldown = 0;
      let isHit = false;
      // xem hết con sóng, dừng trước lúc rùa trồi lên
      wait(game, 3.2, () => (isHit ||= game.deadTimer > 0 || game.character.hp < game.stats.hp * 0.97));
      return isHit;
    };
    expect(isFlooded(SEA_BED)).toBe(true);
    expect(isFlooded(41)).toBe(false);
  });
  it('người chơi trèo lên mai ở mép rạn thì nó vẫn bò đi được, không kẹt tại chỗ', () => {
    const { game, mob } = faceTurtle(0);
    mob.maxX = mob.body.x + 2;
    const { x } = mob.body;
    mob.specialCooldown = 99;
    watch(game, 3, () => {});
    expect(Math.abs(mob.body.x - x)).toBeGreaterThan(24);
  });
});

describe('Tâm Ma ở lần độ kiếp thứ hai', () => {
  it('biết lướt và biết tuyệt kỹ, lần đầu thì chưa', () => {
    const movesOf = (realm: number) => {
      const { map, platform } = TRIBULATIONS[realm];
      const character = Object.assign(createVeteran(20, 'phap'), { realm, map, x: platform.left + 4, y: platform.y });
      const game = new Game(character, 5);
      const demon = addMob(game.world, 'tam_ma', 30, 30, platform.y, { owner: game, level: 20 });
      demon.aggressive = true;
      const moves = new Set<string>();
      watch(game, 12, () => moves.add(demon.state + demon.attackIndex));
      return moves;
    };
    expect([...movesOf(0)]).not.toContain('wind1');
    const second = [...movesOf(1)];
    expect(second).toContain('wind1');
    expect(second.some(move => move.startsWith('act'))).toBe(true);
  });
});
