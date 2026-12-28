/** Đạn, vùng nguy hiểm và đồ rơi ở máy khách, dựng lại từ ảnh chụp của máy chủ. */
import { makeBody, TICK_SECONDS } from '../core/physics';
import type { Item } from '../core/types';
import { createHazard, createShot } from '../world/entities';
import type { NetGame } from './net-game';
import { DROP_KINDS, HAZARD_KINDS, SHOT_KINDS } from './protocol';
import type { Snapshot } from './protocol';

/** Đạn và vùng nguy hiểm được đẩy tới đúng thời điểm phím bấm của ta sẽ có hiệu lực: thấy né được là né được. */
export function syncProjectiles(game: NetGame, snapshot: Snapshot) {
  const lead = game.pendingInputs.length * TICK_SECONDS;
  syncShots(game, snapshot.s, lead);
  syncHazards(game, snapshot.h, lead);
  syncDrops(game, snapshot.d);
}

function forgetMissing(seen: Set<number>, live: Set<number>) {
  for (const id of seen) {
    if (!live.has(id)) {
      seen.delete(id);
    }
  }
}

function syncShots({ world, seenShotIds }: NetGame, rows: Snapshot['s'], lead: number) {
  const live = new Set(rows.map(row => row[0]));
  world.shots = world.shots.filter(shot => shot.owner || live.has(shot.id));
  forgetMissing(seenShotIds, live);
  for (const [id, kind, x, y, vx, vy, life, radius, fromPlayer] of rows) {
    if (seenShotIds.has(id)) continue;
    seenShotIds.add(id);
    // đạn của người khác không làm hại ta nên không cần đẩy tới trước
    const ahead = fromPlayer ? 0 : lead;
    world.shots.push(
      createShot({
        id,
        kind: SHOT_KINDS[kind],
        x: x + vx * ahead,
        y: y + vy * ahead,
        vx,
        vy,
        life: life - ahead,
        radius,
        fromPlayer: !!fromPlayer,
        visualOnly: !!fromPlayer,
      }),
    );
  }
}

function syncHazards({ world, seenHazardIds }: NetGame, rows: Snapshot['h'], lead: number) {
  const live = new Set(rows.map(row => row[0]));
  world.hazards = world.hazards.filter(hazard => live.has(hazard.id) || hazard.timer < 0.1);
  forgetMissing(seenHazardIds, live);
  for (const [id, kind, x, y, w, h, timer, duration, linger] of rows) {
    if (seenHazardIds.has(id)) continue;
    seenHazardIds.add(id);
    world.hazards.push(
      createHazard({ id, kind: HAZARD_KINDS[kind], x, y, w, h, timer: Math.max(0.02, timer - lead), duration, linger }),
    );
  }
}

function syncDrops(game: NetGame, rows: Snapshot['d']) {
  const oldDrops = new Map(game.drops.map(drop => [drop.id, drop]));
  game.drops = rows.map(([id, kindIndex, x, y, quality]) => {
    const known = oldDrops.get(id);
    if (known) {
      known.body.x += (x - known.body.x) * 0.5;
      known.body.y += (y - known.body.y) * 0.5;
      return known;
    }
    const kind = DROP_KINDS[kindIndex];
    // máy khách chỉ cần biết phẩm chất để chọn màu, món đồ thật nằm ở máy chủ
    const item = kind === 'item' ? { item: { quality } as Item } : {};
    return { id, kind, amount: 1, age: 1, body: makeBody(x, y, 6, 6), ...item };
  });
}
