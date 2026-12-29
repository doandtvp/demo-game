import { describe, expect, it } from 'vitest';
import { MAPS, noInput, TILE } from '../src';
import type { Game } from '../src';
import { AutoPilot } from '../src/navigation/autopilot';
import { startVeteranAt } from './helpers/test-games';

const LEVEL = 27;
const { tiles } = MAPS.tram_thien;
const [firstLift] = tiles.lifts!;
const centerOf = ({ x0, x1 }: { x0: number; x1: number }) => ((x0 + x1 + 1) / 2) * TILE;

/** Đi bằng nút tự chạy tới một ô, trả về có tới nơi trong ngần ấy giây không. */
function walkTo(game: Game, x: number, y: number, seconds: number) {
  const pilot = new AutoPilot();
  for (let tick = 0; tick < seconds * 60; tick++) {
    game.invulnerableTimer = 1;
    const input = pilot.step(game, x, y);
    if (!input) return pilot.failures === 0;
    game.tick(input);
  }
  return false;
}

describe('cột bọt khí', () => {
  it('nhảy vào thì được đẩy lên tận tầng trên, đứng cạnh thì không', () => {
    const game = startVeteranAt('tram_thien', firstLift.x0, firstLift.bottom + 2, LEVEL);
    game.world.mobs = [];
    game.motion.x = centerOf(firstLift);
    const rideUp = () => {
      let highest = Infinity;
      for (let tick = 0; tick < 6 * 60; tick++) {
        game.tick({ ...noInput(), jump: tick === 5 });
        highest = Math.min(highest, game.motion.y);
      }
      return highest;
    };
    expect(rideUp()).toBeLessThan((firstLift.top + 3) * TILE);
    game.motion.x = centerOf(firstLift) + 5 * TILE;
    game.motion.y = (firstLift.bottom + 2) * TILE;
    expect(rideUp()).toBeGreaterThan((firstLift.top + 6) * TILE);
  });
  it('nút tự chạy tự biết bước hụt xuống đáy rồi cưỡi bọt lên lại cổng', () => {
    const { entrance } = MAPS.tram_thien;
    const game = startVeteranAt('tram_thien', entrance.x, entrance.y, LEVEL);
    game.world.mobs = [];
    const seabed = { x: 84, y: 94 };
    expect(walkTo(game, seabed.x, seabed.y, 90), 'xuống đáy').toBe(true);
    expect(Math.round(game.motion.y / TILE)).toBe(seabed.y);
    expect(walkTo(game, entrance.x, entrance.y, 90), 'lên lại cổng').toBe(true);
    expect(Math.round(game.motion.y / TILE)).toBe(entrance.y);
  });
});
