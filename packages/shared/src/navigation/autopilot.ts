import { dungeonDoor, dungeonRoom, DUNGEONS, isDungeonId } from '../content/dungeons';
import type { Portal, Prop } from '../content/maps/map-types';
import { allowsFlight } from '../content/maps/map-types';
import { PHYSICS, TILE } from '../core/physics';
import type { Motion } from '../core/physics';
import type { Game } from '../game/game';
import { noInput } from '../game/input';
import type { Input } from '../game/input';
import { FLY_MP_PER_SECOND } from '../game/player-tick';
import { nextPortal, questGuide } from '../quests/quest-guide';
import type { Guide } from '../quests/quest-guide';
import { isAimable } from '../world/entities';
import { isWithin } from '../world/terrain';
import { findFlyPath } from './fly-path';
import { findPath, navGraphFor, nodeBelow, standingNode } from './nav-graph';
import { PathFollower } from './path-follower';

/** Mục tiêu trên bản đồ hiện tại: chính đích, hoặc cổng dẫn tới đích. */
export interface Waypoint {
  x: number;
  y: number;
  portal: boolean;
  prop?: Prop;
}
/** Đang đi tới một vật thì chỉ đổi sang vật khác khi nó gần hơn hẳn chừng này, kẻo đứng giữa hai vật mà quay đi quay lại. */
const SWITCH_PROP_GAIN = 160;
/** current: mốc đang đi tới, nếu có. */
export function nextWaypoint(
  game: Game,
  guide: Guide = currentGuide(game),
  current: Waypoint | null = null,
): Waypoint | null {
  if (guide.portal) return { x: guide.portal.x, y: guide.portal.y, portal: true };
  if (!guide.map || guide.x === undefined) return null;
  if (guide.map !== game.map.id) {
    const portal = nextPortal(game.character, guide.map);
    return portal ? { x: portal.x, y: portal.y, portal: true } : null;
  }
  if (guide.props?.length) {
    const near = nearestProp(game, guide.props, current?.prop);
    return { x: near.x, y: near.y, portal: false, prop: near };
  }
  if (guide.mob) {
    const nearest = game.mobs
      .filter(
        mob =>
          (game.dungeonView ? mob.def.ai !== 'dummy' : mob.type === guide.mob && (!guide.leader || mob.rank === 2)) &&
          game.isMobActive(mob) &&
          isAimable(mob),
      )
      .sort((a, b) => weightedDistance(game, a.body, 1) - weightedDistance(game, b.body, 1))[0];
    if (nearest) {
      return { x: nearest.body.x / TILE, y: nearest.homeY / TILE, portal: false };
    }
  }
  return { x: guide.x, y: guide.y!, portal: false };
}
function nearestProp(game: Game, props: Prop[], current?: Prop): Prop {
  const [nearest] = [...props].sort((a, b) => weightedDistance(game, a) - weightedDistance(game, b));
  const isCurrentGood =
    current &&
    props.some(({ id }) => id === current.id) &&
    weightedDistance(game, current) < weightedDistance(game, nearest) + SWITCH_PROP_GAIN;
  return isCurrentGood ? current : nearest;
}
/** Chỉ dẫn hiện tại: trong bí cảnh thì theo từng phòng, ngoài ra theo mạch truyện. */
export function currentGuide(game: Game): Guide {
  const dungeon = game.dungeonView;
  const map = game.map.id;
  if (!dungeon || !isDungeonId(map)) return questGuide(game.character);
  const base = { title: game.map.name, map };
  const toDoor = (text: string, door: Portal): Guide => ({
    ...base,
    text,
    action: 'use',
    x: door.x,
    y: door.y,
    portal: door,
  });
  if (dungeon.outcome) {
    const { cleared, expelled } = DUNGEONS[map].texts;
    return toDoor(dungeon.outcome === 1 ? cleared : expelled, dungeonDoor(map, game.map.rooms!.length));
  }
  if (dungeon.roomsCleared > dungeon.room) {
    const next = dungeonRoom(map, dungeon.roomsCleared);
    if (game.motion.x < (next.entryX - 6) * TILE) {
      return toDoor(`Cửa đã mở, sang ${next.name}`, dungeonDoor(map, dungeon.roomsCleared));
    }
    return { ...base, text: `Tiến vào ${next.name}`, action: 'use', x: next.entryX + 4, y: next.y };
  }
  const room = dungeonRoom(map, dungeon.room);
  if (room.goalX !== undefined) {
    return {
      ...base,
      text: `${room.name}: bay qua tới bờ bên kia`,
      action: 'use',
      x: room.goalX + 4,
      y: room.y,
      tip: 'Rơi xuống nước thì đừng hoảng, có Ông đỡ',
    };
  }
  const mob = game.mobs.find(candidate => game.isMobActive(candidate) && !candidate.def.illusion);
  const { advice, lives } = DUNGEONS[map];
  const needsAdvice = !!advice && lives - dungeon.lives >= advice.afterFalls;
  const task = room.task ?? (room.wardX === undefined ? 'hạ hết quái' : 'đừng để chúng vây quanh đèn');
  return {
    ...base,
    text: `${room.name}: ${task}${dungeon.waveCount > 1 ? `, đợt ${Math.min(dungeon.wave + 1, dungeon.waveCount)}/${dungeon.waveCount}` : ''}`,
    action: 'kill',
    mob: mob?.type ?? room.waves[0][0].mob,
    x: (room.x0 + room.x1) / 2,
    y: room.y,
    tip: needsAdvice ? advice.text : mob?.def.hint,
  };
}
const weightedDistance = (game: Game, point: { x: number; y: number }, verticalWeight = TILE) =>
  Math.abs(point.x * verticalWeight - game.motion.x) + 2 * Math.abs(point.y * verticalWeight - game.motion.y);

/** Tự chạy tới một điểm trên bản đồ hiện tại, bằng chân hoặc ngự kiếm. */
export class AutoPilot {
  private follower: PathFollower | null = null;
  private goalKey = '';
  private retryTicks = 0;
  failures = 0;
  /** Đang đứng hồi linh lực để bay. */
  resting = false;
  /** Đang đi dở một đường. */
  get busy() {
    return !!this.follower && !this.follower.done;
  }
  /** null khi đã tới nơi hoặc không có đường. */
  step(game: Game, x: number, y: number, tolerance = 14): Input | null {
    const input = noInput();
    const motion = game.motion;
    const goal = { x: x * TILE + 8, y: y * TILE };
    const inAir = !motion.onGround && !motion.flying;
    this.resting = false;
    if (this.isFallingOffIsland(game)) {
      this.follower = null;
      return { ...input, fly: true };
    }
    // đang giữa cú nhảy thì chưa tính là tới
    if (!inAir && this.hasArrived(motion, goal, tolerance)) {
      this.follower = null;
      this.failures = 0;
      return null;
    }
    if (this.retryTicks > 0) {
      this.retryTicks--;
      this.resting = motion.onGround;
      return input;
    }
    const key = `${game.map.id}:${Math.round(x)}:${y}:${motion.flying}`;
    if (!this.busy || (key !== this.goalKey && !inAir)) {
      // đích nhích đi giữa cú nhảy thì cứ đáp xuống đã rồi mới tính lại
      if (inAir) return input;
      this.goalKey = key;
      this.follower = this.planPath(game, goal.x, goal.y);
      if (!this.follower) {
        this.failures++;
        this.retryTicks = 20;
        return this.failures > 6 ? null : input;
      }
      if (this.follower.steps[0]?.kind === 'fly' && !motion.flying) return this.takeOff(game, this.follower, input);
    }
    const steer = this.follower!.next(game.map.tiles, motion);
    if (!steer) {
      this.follower = null;
      return input;
    }
    return { ...input, ...steer, moveY: steer.moveY ?? 0 };
  }
  /** Hụt chân khỏi đảo, bên dưới là vực: phải gọi phi kiếm. */
  private isFallingOffIsland({ motion, character, map }: Game) {
    const isFalling = !motion.onGround && !motion.flying && motion.vy > 60;
    const mayFly = allowsFlight(map, character) && character.mp > 20;
    return isFalling && mayFly && nodeBelow(map.tiles, motion.x, motion.y) === null;
  }
  private hasArrived(motion: Motion, goal: { x: number; y: number }, tolerance: number) {
    return motion.flying ? isWithin(motion, goal, Math.min(tolerance, 7), 24) : isWithin(motion, goal, tolerance, 14);
  }
  /** Chưa đủ linh lực bay hết chặng thì đứng nghỉ đã. */
  private takeOff({ character, stats }: Game, path: PathFollower, input: Input): Input {
    if (character.mp < Math.min(stats.mp * 0.9, flightMpCost(path.steps.length))) {
      this.follower = null;
      this.retryTicks = 30;
      this.resting = true;
      return input;
    }
    this.goalKey = '';
    return { ...input, fly: true };
  }
  private planPath(game: Game, gx: number, gy: number): PathFollower | null {
    const tiles = game.map.tiles;
    const motion = game.motion;
    if (!motion.flying) {
      const a = motion.onGround ? standingNode(tiles, motion) : nodeBelow(tiles, motion.x, motion.y);
      const b = nodeBelow(tiles, gx, gy);
      const path =
        a !== null && b !== null ? findPath(navGraphFor(game.map.id, game.character.doubleJump), a, b) : null;
      if (path && (Math.abs(Math.floor(b! / tiles.w) * TILE - gy) < 40 || !allowsFlight(game.map, game.character))) {
        return path.length ? new PathFollower(path) : null;
      }
    }
    if (!allowsFlight(game.map, game.character)) return null;
    const flyPath = findFlyPath(tiles, motion.x, motion.y - 2, gx, gy - 3);
    return flyPath?.length ? new PathFollower(flyPath) : null;
  }
}
/** Linh lực cần để bay hết ngần ấy ô, đã chừa phần dư. */
export const flightMpCost = (cells: number) => ((cells * TILE) / PHYSICS.fly) * FLY_MP_PER_SECOND * 1.35 + 14;
