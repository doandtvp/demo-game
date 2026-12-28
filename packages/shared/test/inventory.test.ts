import { describe, expect, it } from 'vitest';
import { dismantleItem, dismantleJunk, equipItem, Game, isPrecious, Rng, rollItem, runCommand, sellItem } from '../src';
import type { Item } from '../src';
import { newCharacter } from './helpers/test-games';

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
