/** Biết đi tới một con quái và đánh nó. Tự đánh và người chơi máy đều dùng. */
import { allowsFlight } from '../content/maps/map-types';
import { EMPTY, PHYSICS, SOLID, TICK_SECONDS, TILE, tileAt } from '../core/physics';
import type { Game } from '../game/game';
import type { Input } from '../game/input';
import { noInput } from '../game/input';
import type { Device } from '../world/devices';
import { isFlying, isHiding } from '../world/entities';
import type { Hazard, Mob } from '../world/entities';
import type { FarmActivity } from './auto-farm';
import { AutoPilot, flightMpCost } from './autopilot';
import { deviceToUse, throwingStance } from './device-use';
import { isLevelFloor, navGraphFor, nodeBelow, standingNode, travelTimes } from './nav-graph';
import { chooseSkill } from './skill-choice';

/** Nước hay dịch vị ngập cả sân: chỉ leo lên cao mới tránh được. */
const FLOOD_KINDS = new Set<Hazard['kind']>(['flood', 'acid']);

/** Đứng cách món đồ khả nghi chừng này mà đánh. */
const PROBE_GAP = 14;

/** Tìm đường tới một con quái rồi đánh nó, kể cả khi nó ở trên bục cao hay đảo bay. Treo máy và bot kiểm thử dùng chung. */
export class Hunter {
  activity: FarmActivity = 'waiting';
  time = 0;
  protected pilot = new AutoPilot();
  protected targetId = 0;
  private targetHp = 0;
  /** Đứng đánh bao lâu mà chưa trúng, và đi đường bao lâu mà chưa tới. */
  private missTimer = 0;
  protected travelTimer = 0;
  protected travelTimeout = 0;
  private reconsiderTimer = 0;
  protected engaged = false;
  protected targetTravelTime = 0;
  protected ignoredUntil = new Map<number, number>();
  private goalKey = '';
  private goalX = 0;
  private goalY = 0;
  /** Thời gian đi từ ô đang đứng tới mọi ô khác. */
  private travelTimeByNode = new Map<number, number>();
  private travelTimeKey = '';
  protected reset() {
    this.pilot = new AutoPilot();
    this.goalKey = '';
  }
  protected allowedSkills(): readonly boolean[] {
    return [];
  }

  // ---------- Đường đi ----------
  /** Từ đây tới ô đó mất mấy giây, đi bộ hoặc ngự kiếm. Infinity là không tới được. */
  travelTimeTo(game: Game, node: number | null): number {
    if (node === null) return Infinity;
    const tiles = game.map.tiles;
    const me = game.motion;
    const character = game.character;
    const distance = Math.hypot((node % tiles.w) * TILE + 8 - me.x, Math.floor(node / tiles.w) * TILE - me.y);
    if (me.flying) return distance / PHYSICS.fly + 0.5;
    this.updateTravelTimes(game);
    return (
      this.travelTimeByNode.get(node) ??
      (allowsFlight(game.map, character)
        ? (distance / PHYSICS.fly) * 1.25 +
          2 +
          Math.max(0, flightMpCost(distance / TILE) - character.mp) / (game.stats.mp * 0.05 + 1)
        : Infinity)
    );
  }
  private updateTravelTimes({ map, motion, character: { doubleJump } }: Game) {
    if (!motion.onGround) return;
    const node = standingNode(map.tiles, motion);
    const cacheKey = `${map.id}${node}${doubleJump}`;
    if (cacheKey === this.travelTimeKey) return;
    this.travelTimeKey = cacheKey;
    this.travelTimeByNode = travelTimes(navGraphFor(map.id, doubleJump), node);
  }
  /** Nước sắp tràn qua đây: leo lên chỗ khô gần nhất rồi đợi nước rút. null là không có gì phải tránh. */
  escapeFlood(game: Game, input: Input): Input | null {
    const { motion, map } = game;
    const flood = game.hazards.find(
      ({ kind, done, x, w }) => FLOOD_KINDS.has(kind) && !done && Math.abs(x - motion.x) < w / 2 + TILE,
    );
    if (!flood) return null;
    const waterline = flood.y - flood.h;
    if (motion.y <= waterline && (motion.onGround || motion.flying)) return input;
    this.updateTravelTimes(game);
    const { w } = map.tiles;
    const isDry = (node: number) =>
      Math.floor(node / w) * TILE <= waterline || Math.abs((node % w) * TILE + 8 - flood.x) > flood.w / 2 + TILE;
    let refuge: number | undefined;
    let bestTime = Infinity;
    for (const [node, time] of this.travelTimeByNode) {
      if (time < bestTime && isDry(node)) {
        bestTime = time;
        refuge = node;
      }
    }
    if (refuge === undefined) return input;
    return this.travelTo(game, 'flood', refuge % w, Math.floor(refuge / w), 8) ?? input;
  }
  /** Ô đất dưới chân con quái: chỗ phải tới để đánh nó. Con bay lạc ra ngoài mép thì lấy chỗ đất gần nhất trong ổ. */
  protected nodeUnder(game: Game, mob: Mob): number | null {
    const tiles = game.map.tiles;
    const node = nodeBelow(tiles, mob.body.x, mob.body.y);
    const row = Math.round(mob.homeY / TILE);
    if (node !== null && (!isFlying(mob) || Math.floor(node / tiles.w) <= row + 3)) return node;
    for (let offset = 1; offset < 14; offset++) {
      for (const shift of [-offset, offset]) {
        if (isLevelFloor(tiles, mob.body.x + shift * TILE, mob.body.x + shift * TILE, row)) {
          return row * tiles.w + Math.floor(mob.body.x / TILE) + shift;
        }
      }
    }
    return node;
  }
  /** Đứng ngay đây đánh được chưa: đã trong tầm đòn mà không vướng vách, hoặc đang chung một mạch sàn liền để cứ thế áp sát. */
  canReach(game: Game, target: Mob): boolean {
    const me = game.motion;
    const b = target.body;
    const tiles = game.map.tiles;
    const dx = Math.abs(b.x - me.x);
    const dy = b.y - me.y;
    const range = game.classDef.basic.range;
    const far = range > 100;
    if (dx > 200) return false;
    if (dx - b.w / 2 < range * 0.8 && (far ? Math.abs(dy) < 80 : dy > -40 && dy < b.h + 14)) {
      let ok = true;
      for (let step = 1; step < 8 && ok; step++) {
        ok =
          tileAt(
            tiles,
            Math.floor((me.x + ((b.x - me.x) * step) / 8) / TILE),
            Math.floor((me.y - 15 + ((dy + 15 - b.h / 2) * step) / 8) / TILE),
          ) !== SOLID;
      }
      if (ok) return true;
    }
    const row = Math.round(me.y / TILE);
    const footing = this.nodeUnder(game, target);
    return (
      footing !== null &&
      Math.floor(footing / tiles.w) === row &&
      isLevelFloor(tiles, me.x, (footing % tiles.w) * TILE + 8, row)
    );
  }

  /** Đang bay mà ngay dưới chân là đất: thu kiếm được. */
  protected isAboveGround(game: Game) {
    const tiles = game.map.tiles;
    const me = game.motion;
    const column = Math.floor(me.x / TILE);
    for (let row = Math.floor(me.y / TILE); row <= Math.floor(me.y / TILE) + 3; row++) {
      if (tileAt(tiles, column, row) !== EMPTY) return true;
    }
    return false;
  }
  /** Chọn con tới được nhanh nhất trong danh sách và bám nó tới khi hạ xong. */
  chooseTarget(game: Game, all: Mob[]): Mob | undefined {
    const me = game.motion;
    const mobs = all.filter(mob => !mob.def.illusion && (this.ignoredUntil.get(mob.id) ?? 0) <= this.time);
    const cost = (mob: Mob) => this.travelTimeTo(game, this.nodeUnder(game, mob)) - (mob.aggressive ? 0.8 : 0);
    let target = mobs.find(mob => mob.id === this.targetId);
    const best = () => {
      let boss: Mob | undefined;
      let bestCost = Infinity;
      for (const mob of mobs) {
        const mobCost = cost(mob);
        if (mobCost < bestCost) {
          bestCost = mobCost;
          boss = mob;
        }
      }
      return boss;
    };
    if (!target) {
      target = best();
    } else if (!target.aggressive) {
      // con khác đang cắn mình thì đánh con đó trước; đang đi xa mà có con gần hơn hẳn thì đổi
      const bite = mobs.find(mob => mob.aggressive && Math.abs(mob.body.x - me.x) < 90 && this.canReach(game, mob));
      if (bite) {
        target = bite;
      } else if (!this.engaged && me.onGround && (this.reconsiderTimer -= TICK_SECONDS) <= 0) {
        this.reconsiderTimer = 1;
        const boss = best();
        if (boss && cost(boss) < cost(target) * 0.6 - 0.5) {
          target = boss;
        }
      }
    }
    if (!target) return undefined;
    if (target.id !== this.targetId) {
      this.targetId = target.id;
      this.targetHp = target.hp;
      this.missTimer = this.travelTimer = 0;
      this.targetTravelTime = Math.max(0, cost(target));
      this.travelTimeout = Math.min(90, this.targetTravelTime * 1.8 + 8);
      this.engaged = false;
      this.reconsiderTimer = 1;
    } else {
      if (target.hp < this.targetHp) {
        this.missTimer = 0;
      }
      this.targetHp = target.hp;
    } // con quái hồi máu thì mốc so cũng phải lên theo
    return target;
  }
  protected giveUp(id: number, sec: number) {
    this.ignoredUntil.set(id, this.time + sec);
    this.targetId = 0;
    this.engaged = false;
    this.reset();
  }

  /** Một nhịp đối phó với mục tiêu: đánh nếu đã trong tầm, chưa tới thì đi tiếp. */
  fight(game: Game, target: Mob, input: Input): Input {
    const me = game.motion;
    // đánh nó là đánh mình: buông tay đứng yên
    if (target.def.ai === 'mirror') return noInput();
    if (isHiding(target)) return this.probe(game, target, input);
    const device = deviceToUse(game, target);
    if (device) return this.useDevice(game, device, input);
    if (game.carrying) return this.throwCarried(game, target, input);
    if (me.flying) {
      if (this.isRightAbove(game, target)) {
        this.reset();
        input.fly = true;
        return input;
      }
    } else if (me.onGround ? this.canReach(game, target) : this.engaged) {
      return this.strike(game, target, input);
    }
    this.engaged = false;
    this.activity = 'traveling';
    return this.approach(game, target, input);
  }
  /** Kẻ đang giả làm đồ vật thì không ngắm được: tới sát bên, quay mặt vào mà đánh. */
  private probe({ motion }: Game, { body }: Mob, input: Input): Input {
    const dx = body.x - motion.x;
    this.missTimer = 0;
    this.activity = 'fighting';
    if (Math.abs(dx) > body.w / 2 + PROBE_GAP) return { ...input, move: Math.sign(dx) };
    const isFacing = Math.sign(dx) === motion.face;
    return isFacing ? { ...input, attack: true } : { ...input, move: Math.sign(dx) };
  }
  private useDevice(game: Game, { prop }: Device, input: Input): Input {
    this.engaged = false;
    this.missTimer = 0;
    this.activity = 'traveling';
    const walkInput = this.travelTo(game, prop.id, prop.x, prop.y, 16);
    if (!walkInput) return { ...input, interact: true };
    return { ...walkInput, drinkHp: input.drinkHp, drinkMp: input.drinkMp, jump: walkInput.jump || input.jump };
  }
  /** Cầm đồ trên tay thì đứng ngoài tầm với, đợi đúng lúc mới ném. */
  private throwCarried(game: Game, target: Mob, input: Input): Input {
    const { motion } = game;
    const { x, canThrow } = throwingStance(game, target);
    this.missTimer = 0;
    this.activity = 'fighting';
    input.targetId = target.id;
    if (canThrow) return { ...input, attack: true };
    return Math.abs(x - motion.x) > 24 ? { ...input, move: Math.sign(x - motion.x) } : input;
  }
  /** Đã ở ngay trên mặt sàn liền với con quái thì mới thu kiếm, không thu giữa trời. */
  private isRightAbove(game: Game, target: Mob) {
    const { tiles } = game.map;
    const me = game.motion;
    const myNode = nodeBelow(tiles, me.x, me.y);
    const targetNode = this.nodeUnder(game, target);
    if (myNode === null || targetNode === null) return false;
    const row = Math.floor(myNode / tiles.w);
    return (
      row === Math.floor(targetNode / tiles.w) &&
      row * TILE - me.y < 44 &&
      Math.abs(target.body.x - me.x) < 150 &&
      isLevelFloor(tiles, me.x, (targetNode % tiles.w) * TILE + 8, row)
    );
  }
  private strike(game: Game, target: Mob, input: Input): Input {
    if (!this.engaged) {
      this.engaged = true;
      this.reset();
    }
    this.travelTimer = 0;
    this.activity = 'fighting';
    input.targetId = target.id;
    input.attack = true;
    this.useSkill(game, target, input);
    if (isFlying(target) && game.motion.onGround) {
      this.reachForFlyer(game, target, input);
    }
    if ((this.missTimer += TICK_SECONDS) > 9) {
      this.giveUp(target.id, 12);
    }
    return input;
  }
  /** Con bay không tự hạ xuống: bước tới dưới nó, đứng gần thì nhảy lên chém. */
  private reachForFlyer(game: Game, target: Mob, input: Input) {
    const me = game.motion;
    const { range } = game.classDef.basic;
    const dx = target.body.x - me.x;
    const direction = Math.sign(dx);
    if (Math.abs(dx) - target.body.w / 2 > range * 0.7) {
      if (isLevelFloor(game.map.tiles, me.x, me.x + direction * 12, Math.round(me.y / TILE))) {
        input.move = direction;
      }
      return;
    }
    const inJumpReach = target.body.y < me.y - 40 && target.body.y > me.y - 100;
    if (range < 100 && inJumpReach && game.attackCooldown <= 0) {
      input.jump = true;
    }
  }
  private approach(game: Game, target: Mob, input: Input): Input {
    const me = game.motion;
    const { tiles } = game.map;
    const targetNode = this.nodeUnder(game, target);
    if (targetNode === null) {
      this.giveUp(target.id, 4);
      return input;
    }
    const walkInput = this.travelTo(game, `m${target.id}`, targetNode % tiles.w, Math.floor(targetNode / tiles.w), 20);
    if (!this.pilot.resting) {
      this.travelTimer += TICK_SECONDS;
    }
    if (walkInput) {
      if (this.travelTimer > this.travelTimeout) {
        this.giveUp(target.id, 25);
      }
      const mayDodgeJump = input.jump && !me.flying && me.onGround && !this.pilot.busy;
      return {
        ...walkInput,
        drinkHp: input.drinkHp,
        drinkMp: input.drinkMp,
        jump: walkInput.jump || mayDodgeJump,
      };
    }
    if (this.pilot.failures) {
      this.giveUp(target.id, 25);
    } else if (me.flying) {
      if (this.isAboveGround(game)) {
        this.reset();
        input.fly = true;
      }
    } else if ((this.missTimer += TICK_SECONDS) > 3) {
      this.giveUp(target.id, 12);
    }
    return input;
  }
  protected useSkill(game: Game, target: Mob, input: Input) {
    const slot = chooseSkill(game, target, this.allowedSkills());
    if (slot >= 0) {
      input.skill = slot;
    }
  }

  /** Đích chỉ nhích một hai ô thì giữ nguyên đường đang đi, khỏi khựng lại tính lại. */
  protected travelTo(game: Game, key: string, x: number, y: number, tolerance: number): Input | null {
    if (key !== this.goalKey) {
      this.pilot = this.pilot.busy && !game.motion.onGround ? this.pilot : new AutoPilot();
      this.goalKey = key;
      this.goalX = x;
      this.goalY = y;
    } else if (y !== this.goalY || Math.abs(x - this.goalX) > 2) {
      this.goalX = x;
      this.goalY = y;
    }
    return this.pilot.step(game, this.goalX, this.goalY, tolerance);
  }
}
