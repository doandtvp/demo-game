import { describe, expect, it } from 'vitest';
import {
  BAG_SIZE,
  dismantleItem,
  dismantleJunk,
  equipItem,
  Game,
  isPrecious,
  Rng,
  rollItem,
  runCommand,
  sellItem,
  STORAGE_SIZE,
} from '../src';
import type { Item } from '../src';
import { newCharacter, startVeteranAt } from './helpers/test-games';

const giveItem = (game: Game, quality: number, changes: Partial<Item> = {}) => {
  const { character } = game;
  const item = { ...rollItem(new Rng(1), character.nextUid++, 'mu', 0, quality, 'kiem'), ...changes };
  character.bag.push(item);
  return item;
};

describe('khóa đồ', () => {
  it('món đã khóa thì không bán, không phân giải, không bị dọn chung với đồ thừa', () => {
    const game = new Game(newCharacter(), 1);
    const { character } = game;
    equipItem(character, giveItem(game, 1).uid);
    const { uid } = giveItem(game, 0);
    const { gold, stones } = character;
    expect(runCommand(game, 'lock', [uid, true])).toBe(true);
    expect(sellItem(character, uid)).toBe(0);
    expect(dismantleItem(character, uid)).toBe(0);
    expect(dismantleJunk(character).count).toBe(0);
    expect(character.bag.some(item => item.uid === uid)).toBe(true);
    expect([character.gold, character.stones]).toEqual([gold, stones]);
  });
  it('mở khóa thì bán được như thường', () => {
    const game = new Game(newCharacter(), 1);
    const { uid } = giveItem(game, 0);
    runCommand(game, 'lock', [uid, true]);
    runCommand(game, 'lock', [uid, false]);
    expect(sellItem(game.character, uid)).toBeGreaterThan(0);
  });
  it('khóa món không có thật thì không được gì', () => {
    expect(runCommand(new Game(newCharacter(), 1), 'lock', [999, true])).toBe(false);
  });
});

describe('đồ quý', () => {
  it('từ phẩm Huyền hoặc đã cường hóa là đồ quý, không bị dọn chung với đồ thừa', () => {
    const game = new Game(newCharacter(), 1);
    const { character } = game;
    equipItem(character, giveItem(game, 4).uid);
    const junk = giveItem(game, 0);
    const keepsakes = [giveItem(game, 2), giveItem(game, 0, { enhanceLevel: 1 })];
    expect(isPrecious(junk)).toBe(false);
    expect(keepsakes.every(isPrecious)).toBe(true);
    expect(dismantleJunk(character).count).toBe(1);
    expect(keepsakes.every(item => character.bag.includes(item))).toBe(true);
  });
});

describe('dọn đồ Huyền', () => {
  it('bảo dọn cả đồ Huyền thì chỉ mất món kém hơn đồ đang mặc, chưa cường hóa và không khóa', () => {
    const game = new Game(newCharacter(), 1);
    const { character } = game;
    equipItem(character, giveItem(game, 3).uid);
    const outclassed = giveItem(game, 2);
    const kept = [
      giveItem(game, 2, { enhanceLevel: 1 }),
      giveItem(game, 2, { locked: true }),
      giveItem(game, 2, { tier: 5 }),
      giveItem(game, 3, { bonusStats: [] }),
    ];
    expect(runCommand(game, 'junk', [])).toEqual({ count: 0, stones: 0 });
    expect(runCommand(game, 'junk', [true])).toMatchObject({ count: 1 });
    expect(character.bag).not.toContain(outclassed);
    expect(kept.every(item => character.bag.includes(item))).toBe(true);
  });
});

describe('kho đồ', () => {
  const startInTown = () => startVeteranAt('tien_mon', 40, 30);

  it('cất vào kho rồi lấy ra vẫn nguyên món đó', () => {
    const game = startInTown();
    const { bag, storage } = game.character;
    const item = giveItem(game, 2, { locked: true });
    expect(runCommand(game, 'store', [item.uid])).toBe(true);
    expect(bag).not.toContain(item);
    expect(storage).toEqual([item]);
    expect(runCommand(game, 'takeOut', [item.uid])).toBe(true);
    expect(bag).toContain(item);
    expect(storage).toEqual([]);
  });
  it('đồ trong kho không bị dọn, bán hay phân giải', () => {
    const game = startInTown();
    const { character } = game;
    equipItem(character, giveItem(game, 3).uid);
    const { uid } = giveItem(game, 0);
    runCommand(game, 'store', [uid]);
    runCommand(game, 'junk', [true]);
    expect(runCommand(game, 'sell', [uid])).toBe(0);
    expect(runCommand(game, 'dismantle', [uid])).toBe(0);
    expect(character.storage).toHaveLength(1);
  });
  it('kho đầy thì không cất thêm, túi đầy thì không lấy ra', () => {
    const game = startInTown();
    const { bag, storage } = game.character;
    while (storage.length < STORAGE_SIZE) {
      expect(runCommand(game, 'store', [giveItem(game, 0).uid])).toBe(true);
    }
    expect(runCommand(game, 'store', [giveItem(game, 0).uid])).toBe(false);
    while (bag.length < BAG_SIZE) {
      giveItem(game, 0);
    }
    expect(runCommand(game, 'takeOut', [storage[0].uid])).toBe(false);
    expect([bag.length, storage.length]).toEqual([BAG_SIZE, STORAGE_SIZE]);
  });
  it('ngoài nơi an toàn thì không mở được kho', () => {
    const game = startVeteranAt('linh_dien', 60, 30);
    const { uid } = giveItem(game, 0);
    expect(runCommand(game, 'store', [uid])).toBe(false);
    expect(game.character.storage).toEqual([]);
  });
});
