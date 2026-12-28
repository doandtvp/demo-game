/** Sét biển: những chỗ cố định lần lượt bị đánh theo nhịp, nhìn quen là đi qua được. */
import { TILE } from '../core/physics';
import { createHazard } from './entities';
import type { World } from './world';

const BEAT_SECONDS = 3.2;
/** Mỗi nhịp chỉ đánh một phần ba số chỗ, nên bên cạnh lúc nào cũng có chỗ đứng. */
const BEATS_PER_ROUND = 3;
const WARNING_SECONDS = 1.3;
const STRIKE_WIDTH = 56;
const HP_FRACTION = 0.12;
/** Không có ai ở gần thì khỏi đánh. */
const AUDIENCE_RANGE = 480;

export function tickStorm(world: World, dt: number) {
  const { storm, levels } = world.map;
  if (!storm || world.replica) return;
  const beat = Math.floor(world.time / BEAT_SECONDS);
  if (beat === Math.floor((world.time - dt) / BEAT_SECONDS)) return;
  for (let index = beat % BEATS_PER_ROUND; index < storm.length; index += BEATS_PER_ROUND) {
    const x = storm[index].x * TILE + TILE / 2;
    if (!world.players.some(({ motion }) => Math.abs(motion.x - x) < AUDIENCE_RANGE)) continue;
    world.hazards.push(
      createHazard({
        id: world.nextId(),
        kind: 'bolt',
        x,
        y: storm[index].y * TILE,
        w: STRIKE_WIDTH,
        h: 400,
        timer: WARNING_SECONDS,
        hpFraction: HP_FRACTION,
        level: levels[1],
      }),
    );
  }
}
