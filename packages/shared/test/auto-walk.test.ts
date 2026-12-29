import { expect, it } from 'vitest';
import { nextWaypoint, questGuide, questIndex, TILE } from '../src';
import type { Waypoint } from '../src';
import { AutoPilot } from '../src/navigation/autopilot';
import { startVeteranAt } from './helpers/test-games';

it('đứng giữa hai tấm bia xa bằng nhau thì đi một mạch tới một tấm, không quay đi quay lại', () => {
  const game = startVeteranAt('tram_thien', 114, 76, 27);
  game.character.quest = { index: questIndex('q54'), state: 'active', step: 1, count: 0, used: [] };
  game.world.mobs = [];
  const guide = questGuide(game.character);
  expect(guide.props?.length).toBeGreaterThan(1);
  const pilot = new AutoPilot();
  const targets = new Set<string>();
  let waypoint: Waypoint | null = null;
  for (let tick = 0; tick < 60 * 60; tick++) {
    game.invulnerableTimer = 1;
    waypoint = nextWaypoint(game, guide, waypoint);
    targets.add(waypoint!.prop!.id);
    const input = pilot.step(game, waypoint!.x, waypoint!.y);
    if (!input) break;
    game.tick(input);
  }
  expect(Math.abs(game.motion.x - waypoint!.x * TILE)).toBeLessThan(2 * TILE);
  expect(game.motion.y).toBe(waypoint!.y * TILE);
  expect(targets.size).toBeLessThanOrEqual(2);
});
