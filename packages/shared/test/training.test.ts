import { describe, expect, it } from 'vitest';
import { CLASS_IDS, CLASSES, Game, runCommand } from '../src';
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
