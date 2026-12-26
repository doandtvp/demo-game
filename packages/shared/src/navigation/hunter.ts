/** Biết đi tới một con quái và đánh nó. Tự đánh và người chơi máy đều dùng. */
import { EMPTY, PHYSICS, SOLID, TICK_SECONDS, TILE, tileAt } from '../core/physics';
import type { Game } from '../game/game';
import type { Input } from '../game/input';
import { isFlying } from '../world/entities';
import type { Mob } from '../world/entities';
import { hasFloorAt } from '../world/terrain';
import type { FarmActivity } from './auto-farm';
import { AutoPilot, flightMpCost } from './autopilot';
import { isLevelFloor, navGraphFor, nodeBelow, standingNode, travelTimes } from './nav-graph';

/** Thứ tự ưu tiên: chiêu mạnh trước. */
const SKILL_PRIORITY = [5, 2, 4, 3, 1, 0];
/** Chiêu bay ngang, không với tới mục tiêu lệch độ cao. */
const HORIZONTAL_SKILLS = new Set(['kiem_khi', 'van_kiem', 'truy_anh', 'long_quyen']);

/** Những điều cần biết về trận đánh để quyết định có nên ra chiêu không. */
interface FightSituation {
  gap: number;
  crowd: number;
  isTough: boolean;
  isHurt: boolean;
}
function assessFight(game: Game, target: Mob): FightSituation {
  const crowd = game.mobs.filter(
    mob =>
      game.isMobActive(mob) &&
      mob.def.ai !== 'dummy' &&
      Math.abs(mob.body.x - target.body.x) < 80 &&
      Math.abs(mob.body.y - target.body.y) < 50,
  ).length;
  return {
    gap: Math.abs(target.body.x - game.motion.x) - target.body.w / 2,
    crowd,
    isTough: target.hp > game.stats.atk * 5,
    isHurt: game.character.hp < game.stats.hp * 0.9,
  };
}

function isWorthCasting(game: Game, target: Mob, slot: number, situation: FightSituation): boolean {
  const { gap, crowd, isTough, isHurt } = situation;
  const me = game.motion;
  const skill = game.classDef.skills[slot];
  switch (skill.id) {
    case 'ho_the':
      return gap < 60 && target.aggressive && (isHurt || crowd > 1);
    case 'kiem_vuc':
      return gap < 50 && target.aggressive && (crowd > 1 || isTough);
    case 'truy_anh':
    case 'thuan_di': {
      // đừng lướt xuống vực hoặc ra khỏi sân
      const landingX = me.x + Math.sign(target.body.x - me.x) * 110;
      const minGap = skill.id === 'truy_anh' ? 0 : -20;
      const inReach = gap > minGap && gap < 90;
      return inReach && target.aggressive && (crowd > 1 || isTough) && hasFloorAt(game.world, landingX, me.y);
    }
  }
  if (HORIZONTAL_SKILLS.has(skill.id) && Math.abs(target.body.y - me.y) > 34) {
    const willSwoopDown = target.def.ai === 'fly' && target.body.y > me.y - 50;
    if (!willSwoopDown) return false;
  }
  if (gap > skill.range * 0.8) return false;
  // đừng phí chiêu lớn lên con sắp ngã
  return slot === 0 || crowd >= 2 || target.hp >= game.stats.atk * 1.5;
}

/** Chọn chiêu hợp lúc: chiêu lớn dành cho bầy đông hoặc con trâu, chiêu lướt chỉ dùng khi còn đủ chỗ. Trả về -1 nếu nên đánh thường. */
export function chooseSkill(game: Game, target: Mob, allowed: readonly boolean[] = []): number {
  if (game.castTimer > 0 || game.motion.flying) return -1;
  const { character, classDef, skillCooldowns } = game;
  const situation = assessFight(game, target);
  const isReady = (slot: number) =>
    allowed[slot] !== false &&
    !!character.skills[slot] &&
    skillCooldowns[slot] <= 0 &&
    character.mp >= classDef.skills[slot].mp;
  return SKILL_PRIORITY.find(slot => isReady(slot) && isWorthCasting(game, target, slot, situation)) ?? -1;
}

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
    if (me.onGround) {
      const at = standingNode(tiles, me);
      const cacheKey = `${game.map.id}${at}${character.doubleJump}`;
      if (cacheKey !== this.travelTimeKey) {
        this.travelTimeKey = cacheKey;
        this.travelTimeByNode = travelTimes(navGraphFor(game.map.id, character.doubleJump), at);
      }
    }
    return (
      this.travelTimeByNode.get(node) ??
      (character.canFly && game.map.allowFly
        ? (distance / PHYSICS.fly) * 1.25 +
          2 +
          Math.max(0, flightMpCost(distance / TILE) - character.mp) / (game.stats.mp * 0.05 + 1)
        : Infinity)
    );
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
  protected canReach(game: Game, target: Mob): boolean {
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
    const mobs = all.filter(mob => (this.ignoredUntil.get(mob.id) ?? 0) <= this.time);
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
