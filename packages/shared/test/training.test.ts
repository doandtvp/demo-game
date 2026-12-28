import { describe, expect, it } from 'vitest';
import {
  attributePointsSpent,
  CLASS_IDS,
  CLASSES,
  computeStats,
  Game,
  InvalidCommandError,
  resetCost,
  runCommand,
  skillPointsSpent,
} from '../src';
import { createVeteran } from './helpers/test-games';

const PASSIVE_SKILLS = [6, 7];

describe('học chiêu', () => {
  it.each(CLASS_IDS)('%s học tâm pháp thì chỉ số tăng ngay', classId => {
    for (const index of PASSIVE_SKILLS) {
      const game = new Game({ ...createVeteran(20, classId), skillPoints: 1 }, 1);
      const before = { ...game.stats };
      expect(runCommand(game, 'learn', [index])).toBe(true);
      const { passive } = CLASSES[classId].skills[index];
      for (const stat of Object.keys(passive!) as (keyof typeof before)[]) {
        expect(game.stats[stat]).toBeGreaterThan(before[stat]);
      }
    }
  });
});

describe('tẩy điểm', () => {
  /** Cấp 12, đã cộng 40 điểm tiềm năng và học 5 tầng chiêu. */
  function startTrained(gold: number) {
    const game = new Game({ ...createVeteran(12), attributePoints: 43, skillPoints: 6, gold }, 1);
    runCommand(game, 'allocate', ['can', 25]);
    runCommand(game, 'allocate', ['the', 15]);
    for (const skill of [0, 0, 0, 1, 6]) {
      runCommand(game, 'learn', [skill]);
    }
    return game;
  }
  it('tiềm năng về như lúc nhập môn, được trả lại đủ điểm và mất đúng giá', () => {
    const game = startTrained(5000);
    const { character } = game;
    character.hp = game.stats.hp;
    expect(runCommand(game, 'resetPoints', ['attributes'])).toBe(true);
    expect(character.attributes).toEqual({ can: 5, linh: 5, the: 5, than: 5 });
    expect(character.attributePoints).toBe(43);
    expect(character.gold).toBe(5000 - resetCost(character));
    expect(skillPointsSpent(character)).toBe(5);
    expect(game.stats).toEqual(computeStats(character));
    expect(character.hp).toBe(game.stats.hp);
  });
  it('kỹ năng quên hết, được trả lại đủ điểm, tâm pháp thôi cộng chỉ số', () => {
    const game = startTrained(5000);
    const { character } = game;
    expect(runCommand(game, 'resetPoints', ['skills'])).toBe(true);
    expect(character.skills).toEqual(CLASSES.kiem.skills.map(() => 0));
    expect(character.skillPoints).toBe(6);
    expect(attributePointsSpent(character)).toBe(40);
    expect(game.stats).toEqual(computeStats(character));
  });
  it('thiếu vàng hoặc chưa cộng điểm nào thì không tẩy, không mất gì', () => {
    const poor = startTrained(1199);
    expect(resetCost(poor.character)).toBe(1200);
    expect(runCommand(poor, 'resetPoints', ['attributes'])).toBe(false);
    expect(attributePointsSpent(poor.character)).toBe(40);
    expect(poor.character.gold).toBe(1199);

    const fresh = new Game({ ...createVeteran(12), gold: 9999 }, 1);
    expect(runCommand(fresh, 'resetPoints', ['skills'])).toBe(false);
    expect(fresh.character.gold).toBe(9999);
  });
  it('loại điểm lạ thì bị từ chối', () => {
    expect(() => runCommand(startTrained(5000), 'resetPoints', ['gold'])).toThrow(InvalidCommandError);
  });
});
