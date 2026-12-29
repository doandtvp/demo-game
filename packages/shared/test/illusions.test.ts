import { describe, expect, it } from 'vitest';
import {
  currentGuide,
  DUNGEONS,
  isAimable,
  isHiding,
  isUntouchable,
  nextWaypoint,
  noInput,
  openDungeon,
  questIndex,
  TILE,
} from '../src';
import type { DungeonId, Game, Mob, MobId } from '../src';
import { hitMob, hurtPlayer } from '../src/game/combat';
import { npcServices } from '../src/game/npc-services';
import { startVeteranAt, wait } from './helpers/test-games';

const LEVEL = 30;
/** Vào sân riêng của một trùm, đợi nó hiện ra. */
function enterArena(id: DungeonId, quest: string, type: MobId) {
  const game = startVeteranAt('tien_mon', 60, 32, LEVEL);
  game.character.quest = { index: questIndex(quest), state: 'active', step: 0, count: 0, used: [] };
  expect(openDungeon(game, id)).toBeNull();
  const [room] = game.world.dungeon!.rooms;
  Object.assign(game.motion, { x: (room.entryX + 2) * TILE, y: room.y * TILE });
  const findBoss = () => game.mobs.find(mob => mob.type === type);
  for (let tick = 0; tick < 8 * 60 && !findBoss()?.aggressive; tick++) {
    game.invulnerableTimer = 1;
    game.tick(noInput());
  }
  return { game, boss: findBoss()! };
}

describe('kẻ canh đầu ruộng', () => {
  const enterMemory = () => enterArena('ky_uc', 'q57', 'tam_ma_guong');

  it('đánh nó bao nhiêu thì mình đau bấy nhiêu, máu hai bên luôn bằng phần nhau', () => {
    const { game, boss } = enterMemory();
    const { character, stats } = game;
    character.hp = stats.hp;
    game.invulnerableTimer = 0;
    stats.acc = 1e9;
    expect(hitMob(game, boss, 1, 0)).toBe(true);
    expect(character.hp).toBeLessThan(stats.hp);
    game.tick(noInput());
    expect(boss.hp / boss.stats.hp).toBeCloseTo(character.hp / stats.hp, 1);
  });
  it('một đòn dội lại không lấy quá một phần tư máu, nên không ai ngã vì một cú đánh', () => {
    const { game, boss } = enterMemory();
    const { character, stats } = game;
    character.hp = stats.hp;
    game.invulnerableTimer = 0;
    stats.acc = 1e9;
    hitMob(game, boss, 500, 0);
    expect(character.hp).toBeGreaterThanOrEqual(Math.floor(stats.hp * 0.7));
  });
  it('buông tay đứng yên thì nó ngồi xuống rồi tan, lượt vượt ải thành công', () => {
    const { game } = enterMemory();
    game.character.hp = game.stats.hp;
    const events = wait(game, 20);
    expect(events.some(event => event.type === 'dungeon' && event.phase === 'clear')).toBe(true);
    expect(game.character.hp).toBeGreaterThan(game.stats.hp * 0.5);
  });
  it('ngã hai lần thì sư tôn nói thẳng cách thắng, chỉ đường cũng đổi theo', () => {
    const { game } = enterMemory();
    const { advice } = DUNGEONS.ky_uc;
    const fall = () => {
      game.invulnerableTimer = 0;
      hurtPlayer(game, 1e9, true, 99, 9999);
      return wait(game, 4).filter(event => event.type === 'dungeon' && event.phase === 'advice');
    };
    expect(fall()).toHaveLength(0);
    expect(currentGuide(game).tip).not.toBe(advice!.text);
    expect(fall()).toHaveLength(1);
    expect(currentGuide(game).tip).toBe(advice!.text);
  });
  it('chỉ mở trong đúng đoạn truyện, xem xong thì thôi', () => {
    const { character } = startVeteranAt('tien_mon', 60, 32, LEVEL);
    const isOffered = (quest: string, state: 'offer' | 'active') => {
      character.quest = { index: questIndex(quest), state, step: 0, count: 0, used: [] };
      return npcServices(character, 'su_ton').some(service => service.kind === 'dungeon');
    };
    expect(isOffered('q57', 'offer')).toBe(false);
    expect(isOffered('q57', 'active')).toBe(true);
    expect(isOffered('q58', 'offer')).toBe(false);
  });
});

describe('Huyết Nguyệt Tả Sứ', () => {
  /** Đánh hắn xuống dưới ba phần tư máu rồi đợi hắn trốn. */
  function makeHimHide() {
    const { game, boss } = enterArena('than_lau', 'q59', 'ta_su');
    boss.hp = Math.round(boss.stats.hp * 0.74);
    for (let tick = 0; tick < 10 * 60 && !isHiding(boss); tick++) {
      game.invulnerableTimer = 1;
      game.tick(noInput());
    }
    expect(isHiding(boss)).toBe(true);
    return { game, boss };
  }
  const decoys = (game: Game) => game.mobs.filter(({ def, state }) => def.illusion === 'decoy' && state !== 'dead');
  const echoes = (game: Game) => game.mobs.filter(({ def, state }) => def.illusion === 'echo' && state !== 'dead');
  const hit = (game: Game, mob: Mob) => {
    game.stats.acc = 1e9;
    return hitMob(game, mob, 1, 0);
  };
  const waitSafely = (game: Game, seconds: number) => wait(game, seconds, () => (game.invulnerableTimer = 1));

  it('mất một phần tư máu thì đổi cảnh, trốn giữa năm vật giả, một bóng trùm cũ hiện ra', () => {
    const { game } = makeHimHide();
    expect(decoys(game)).toHaveLength(5);
    expect(echoes(game)).toHaveLength(1);
    expect(game.dungeonView!.scenery).toBe('cave');
  });
  it('không ai chỉ ra cho: tự ngắm, đổi mục tiêu và chỉ đường đều bỏ qua hắn', () => {
    const { game, boss } = makeHimHide();
    expect([boss, ...decoys(game), ...echoes(game)].some(isAimable)).toBe(false);
    Object.assign(game.motion, { x: boss.body.x - 30, y: boss.homeY });
    game.tick({ ...noInput(), nextTarget: true });
    expect(game.targetId).toBe(0);
    const pointsAt = nextWaypoint(game)!.x * TILE;
    const suspects = [boss, ...decoys(game)];
    expect(
      suspects.every(({ body }) => Math.abs(pointsAt - body.x) > 2 * TILE),
      'mũi tên không trỏ vào món nào',
    ).toBe(true);
  });
  it('đánh trúng hắn thì ảo ảnh vỡ hết và hắn hở người', () => {
    const { game, boss } = makeHimHide();
    waitSafely(game, 1);
    expect(hit(game, boss)).toBe(true);
    waitSafely(game, 0.2);
    expect(boss.state).toBe('rest');
    expect(boss.brokenTimer).toBeGreaterThan(3);
    expect(decoys(game)).toHaveLength(0);
    expect(echoes(game)).toHaveLength(0);
    expect(game.dungeonView!.scenery).toBeUndefined();
  });
  it('vật giả đánh là vỡ mà không được gì, bóng cũ thì đánh xuyên qua', () => {
    const { game } = makeHimHide();
    const { kills, exp, gold } = game.character;
    const [firstDecoy] = decoys(game);
    expect(hit(game, firstDecoy)).toBe(true);
    expect(firstDecoy.state).toBe('dead');
    const [firstEcho] = echoes(game);
    expect(isUntouchable(firstEcho)).toBe(true);
    expect(hit(game, firstEcho)).toBe(false);
    expect(game.character).toMatchObject({ kills, exp, gold });
  });
  it('không tìm ra thì hắn tự chui ra, trận đánh không bao giờ kẹt', () => {
    const { game, boss } = makeHimHide();
    waitSafely(game, 17);
    expect(isHiding(boss)).toBe(false);
    expect(decoys(game)).toHaveLength(0);
    expect(isAimable(boss)).toBe(true);
  });
});
