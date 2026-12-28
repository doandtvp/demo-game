import { BAG_SIZE, isBetter, junkItems } from '../character/inventory';
import { TICK_SECONDS, TILE } from '../core/physics';
import type { MapId } from '../core/types';
import type { Game } from '../game/game';
import type { GameEvent } from '../game/game-events';
import { noInput } from '../game/input';
import type { Input } from '../game/input';
import { questGuide } from '../quests/quest-guide';
import type { Drop, Mob } from '../world/entities';
import { threatens } from '../world/entities';
import { isWithin } from '../world/terrain';
import type { FarmOptions } from './farm-options';
import { Hunter } from './hunter';
import { nodeBelow } from './nav-graph';

export type FarmActivity = 'fighting' | 'traveling' | 'looting' | 'resting' | 'dead' | 'waiting' | 'dodging';
/** Nửa bề rộng vùng săn khi chọn đứng quanh một chỗ. */
export const FARM_HOME_RANGE = 300;
/** Đồ rơi xa hơn ngần này giây đi đường thì bỏ. */
const MAX_PICK_UP_TIME = 3.2;

/** Tự treo máy: chỉ đưa ra phím bấm như một người chơi, nên dùng được cả khi chơi một mình lẫn chơi mạng. */
export class AutoFarm extends Hunter {
  /** Khác rỗng là đã tự dừng, kèm lý do. */
  stopReason = '';
  home: { map: MapId; x: number; y: number };
  kills = 0;
  exp = 0;
  gold = 0;
  stones = 0;
  items = 0;
  deaths = 0;
  private resting = false;
  private recentDeaths: number[] = [];
  private killsSeen = 0;
  private wasDead = false;
  private choreTimer = 1;
  private spawnIndex = -1;
  private spawnVisitedAt: number[] = [];
  private dropId = 0;
  /** Vừa dọn xong một bầy thì còn chịu đợi chúng mọc lại bao lâu. */
  private respawnPatience = 0;
  constructor(
    game: Game,
    public options: FarmOptions,
  ) {
    super();
    this.home = { map: game.map.id, x: game.motion.x, y: game.motion.y };
    this.killsSeen = game.character.kills;
  }
  /** Lý do không treo máy được ở đây, null là được. */
  static refusalReason(game: Game): string | null {
    return game.tribulation
      ? 'Đang độ kiếp'
      : game.dungeonView
        ? 'Bí cảnh phải tự tay mà đánh'
        : game.map.safe || !game.map.spawns.some(spawn => spawn.mob !== 'moc_nhan')
          ? 'Nơi này không có yêu thú, hãy ra ngoài thôn rồi bật'
          : null;
  }
  /** Lấy chỗ đang đứng làm tâm vùng săn mới, dùng sau khi người chơi tự đi chỗ khác. */
  setHome(game: Game) {
    this.home = { map: game.map.id, x: game.motion.x, y: game.motion.y };
    this.targetId = 0;
    this.reset();
  }
  protected allowedSkills() {
    return this.options.skills;
  }

  /** Cộng dồn thành quả để báo cáo. */
  recordGains(ev: readonly GameEvent[]) {
    for (const event of ev) {
      if (event.type === 'exp') {
        this.exp += event.amount;
      } else if (event.type === 'loot') {
        if (event.kind === 'gold') {
          this.gold += event.amount;
        } else if (event.kind === 'stone') {
          this.stones += event.amount;
        } else if (event.kind === 'item') {
          this.items++;
        }
      }
    }
  }
  /** Việc vặt cần nhờ tới lệnh trên bảng: mặc đồ tốt hơn, phân giải đồ thừa. */
  nextChore(game: Game): 'equipBest' | 'junk' | null {
    if (this.choreTimer > 0 || game.deadTimer > 0) return null;
    this.choreTimer = 4;
    if (this.options.wearBetterItems && game.character.bag.some(i => isBetter(game.character, i))) return 'equipBest';
    return this.options.dismantleJunk && game.character.bag.length >= BAG_SIZE - 3 && junkItems(game.character).length
      ? 'junk'
      : null;
  }

  step(game: Game, dt = TICK_SECONDS): Input {
    const input = noInput();
    if (this.stopReason) return input;
    this.time += dt;
    this.choreTimer -= dt;
    this.countKills(game);
    if (game.deadTimer > 0) {
      this.waitForRevival();
      return input;
    }
    this.wasDead = false;
    this.stopReason = AutoFarm.refusalReason(game) ?? '';
    if (this.stopReason) return input;
    if (game.map.id !== this.home.map) {
      this.setHome(game);
    }
    this.drinkPotions(game, input);
    if (this.dodge(game, input)) {
      this.activity = 'dodging';
      return input;
    }
    if (this.needsRest(game)) {
      this.activity = 'resting';
      this.targetId = 0;
      return input;
    }
    const target = this.chooseMob(game);
    const inMelee = !!target?.aggressive && isWithin(target.body, game.motion, 70, 40);
    if (this.options.pickUpDrops && !inMelee) {
      const canFight = !!target && !game.motion.flying && this.canReach(game, target);
      const pickUpInput = this.goPickUp(game, input, canFight);
      if (pickUpInput) {
        this.activity = 'looting';
        this.engaged = false;
        return pickUpInput;
      }
    }
    if (target) {
      this.spawnIndex = -1;
      return this.fight(game, target, input);
    }
    return this.goToNextSpawn(game, input) ?? this.returnHome(game, input);
  }

  private countKills(game: Game) {
    const { kills } = game.character;
    if (kills > this.killsSeen) {
      this.kills += kills - this.killsSeen;
      this.respawnPatience = 6;
    }
    this.killsSeen = kills;
  }
  private waitForRevival() {
    if (!this.wasDead) {
      this.deaths++;
      this.recentDeaths.push(this.time);
      this.recentDeaths = this.recentDeaths.filter(diedAt => this.time - diedAt < 240);
      if (this.recentDeaths.length >= 3) {
        this.stopReason = 'Trọng thương ba lần liên tiếp, nơi này quá sức';
      }
    }
    this.wasDead = true;
    this.targetId = 0;
    this.reset();
    this.activity = 'dead';
  }
  private drinkPotions({ character, stats, potionCooldowns }: Game, input: Input) {
    const { hpThreshold, mpThreshold } = this.options;
    const isLow = (current: number, max: number, percent: number) => (current / max) * 100 < percent;
    if (isLow(character.hp, stats.hp, hpThreshold) && character.hpPotions > 0 && potionCooldowns[0] <= 0) {
      input.drinkHp = true;
    }
    if (isLow(character.mp, stats.mp, mpThreshold) && character.mpPotions > 0 && potionCooldowns[1] <= 0) {
      input.drinkMp = true;
    }
  }
  /** Hết đan thì lui về dưỡng sức, trừ khi còn con nào bám theo. */
  private needsRest(game: Game) {
    const { character } = game;
    const hpRatio = character.hp / game.stats.hp;
    if (hpRatio < 0.32 && character.hpPotions <= 0) {
      this.resting = true;
    }
    if (hpRatio > 0.85) {
      this.resting = false;
    }
    return (
      this.resting &&
      !game.mobs.some(mob => mob.aggressive && game.isMobActive(mob) && isWithin(mob.body, game.motion, 130, 60))
    );
  }
  private dodge(game: Game, input: Input): boolean {
    const me = game.motion;
    const escape = this.escapeFlood(game, input);
    if (escape) {
      const { drinkHp, drinkMp } = input;
      Object.assign(input, escape, { drinkHp, drinkMp });
      return true;
    }
    const danger = game.hazards.find(hazard => !hazard.done && threatens(hazard, me));
    if (danger) {
      const arena = game.map.arena;
      const run = Math.sign(me.vx);
      let direction =
        Math.abs(me.vx) > 60 && ((danger.x - me.x) * run + danger.w / 2 + 10) / 118 < danger.timer
          ? run
          : me.x >= danger.x
            ? 1
            : -1;
      if (arena && me.x > (arena.x1 - 1) * TILE) {
        direction = -1;
      }
      if (arena && me.x > (arena.x0 - 1) * TILE && me.x < (arena.x0 + 1) * TILE) {
        direction = 1;
      }
      input.move = direction;
      input.dash = danger.timer < 0.3 && me.dashCooldown <= 0;
      return true;
    }
    if (
      game.shots.some(
        shot =>
          !shot.fromPlayer &&
          shot.kind === 'gust' &&
          Math.abs(shot.x - me.x) < 46 &&
          Math.sign(shot.vx) === Math.sign(me.x - shot.x),
      )
    ) {
      input.jump = me.onGround;
    }
    return false;
  }
  // ---------- Chọn mục tiêu ----------
  private questPrey(game: Game) {
    const gd = this.options.prey === 'quest' ? questGuide(game.character) : null;
    return gd?.action === 'kill' && gd.map === game.map.id ? gd.mob : undefined;
  }
  private chooseMob(game: Game): Mob | undefined {
    const me = game.motion;
    const options = this.options;
    const home = this.home;
    const want = this.questPrey(game);
    const ok = (mob: Mob) => {
      if (!game.isMobActive(mob) || mob.def.ai === 'dummy' || (this.ignoredUntil.get(mob.id) ?? 0) > this.time) {
        return false;
      }
      const on = mob.aggressive && Math.abs(mob.body.x - me.x) < 110 && Math.abs(mob.body.y - me.y) < 60;
      if (on) return true;
      if (
        mob.def.boss ||
        (mob.rank === 1 && !options.huntElites) ||
        (mob.rank === 2 && !options.huntLeaders) ||
        (want && mob.type !== want)
      ) {
        return false;
      }
      return (
        !options.stayNearby || (Math.abs(mob.body.x - home.x) < FARM_HOME_RANGE && Math.abs(mob.homeY - home.y) < 70)
      );
    };
    const target = this.chooseTarget(game, game.mobs.filter(ok));
    if (target && this.respawnPatience > 0 && !this.engaged && !target.aggressive && this.targetTravelTime > 4.5) {
      this.respawnPatience -= TICK_SECONDS;
      this.targetId = 0;
      return undefined;
    } // chỗ kia xa quá, đợi bầy quanh đây mọc lại còn nhanh hơn
    if (!target && this.respawnPatience > 0) {
      this.respawnPatience -= TICK_SECONDS;
    }
    return target;
  }
  // ---------- Nhặt đồ, đổi bãi, quay về ----------
  private goPickUp(game: Game, input: Input, canFight: boolean): Input | null {
    const me = game.motion;
    const { tiles } = game.map;
    const drop = this.chooseDrop(game);
    if (!drop) return null;
    const giveUpDrop = () => {
      this.ignoredUntil.set(-drop.id, this.time + 60);
      this.dropId = 0;
      return null;
    };
    if (Math.abs(drop.body.x - me.x) < 30 && Math.abs(drop.body.y - me.y) < 40) {
      // đủ gần thì đồ tự bay vào người; sắp phải đi xa thì nán lại một nhịp cho nhặt xong
      if (canFight) return null;
      if ((this.travelTimer += TICK_SECONDS) > 1.5) return giveUpDrop();
      return me.flying && this.isAboveGround(game) ? { ...input, fly: true } : input;
    }
    const node = nodeBelow(tiles, drop.body.x, drop.body.y);
    if (node === null || (this.travelTimer += TICK_SECONDS) > 7) return giveUpDrop();
    const walkInput = this.travelTo(game, `d${drop.id}`, node % tiles.w, Math.floor(node / tiles.w), 22);
    if (walkInput) return { ...walkInput, drinkHp: input.drinkHp, drinkMp: input.drinkMp };
    if (this.pilot.failures) {
      this.ignoredUntil.set(-drop.id, this.time + 60);
      this.reset();
    }
    return null;
  }
  /** Món đang đi nhặt dở, không thì món tới được nhanh nhất ở gần. */
  private chooseDrop(game: Game): Drop | undefined {
    const bagFull = game.character.bag.length >= BAG_SIZE;
    const candidates = game.drops.filter(
      drop =>
        drop.age >= 0.4 && !(drop.kind === 'item' && bagFull) && (this.ignoredUntil.get(-drop.id) ?? 0) <= this.time,
    );
    const current = candidates.find(drop => drop.id === this.dropId);
    if (current) return current;
    let nearest: Drop | undefined;
    let bestTime = MAX_PICK_UP_TIME;
    for (const drop of candidates) {
      if (!isWithin(drop.body, game.motion, 260, 140)) continue;
      const time = this.travelTimeTo(game, nodeBelow(game.map.tiles, drop.body.x, drop.body.y));
      if (time < bestTime) {
        bestTime = time;
        nearest = drop;
      }
    }
    this.dropId = nearest?.id ?? 0;
    if (nearest) {
      this.travelTimer = 0;
    }
    return nearest;
  }
  /** Quanh đây hết quái: sang ổ khác gần nhất mà lâu rồi chưa ghé. Chơi mạng chỉ thấy quái ở gần nên phải tự đi tìm. */
  private goToNextSpawn(game: Game, input: Input): Input | null {
    if (this.options.stayNearby || this.respawnPatience > 0) return null;
    const tiles = game.map.tiles;
    const spawns = game.map.spawns;
    const want = this.questPrey(game);
    const node = (i: number) => nodeBelow(tiles, ((spawns[i].x0 + spawns[i].x1 + 1) / 2) * TILE, spawns[i].y * TILE);
    if (this.spawnIndex < 0) {
      let bestTime = Infinity;
      spawns.forEach((spawn, i) => {
        if (
          spawn.questId ||
          spawn.mob === 'moc_nhan' ||
          (spawn.leader && !this.options.huntLeaders) ||
          (want && spawn.mob !== want) ||
          this.time - (this.spawnVisitedAt[i] ?? -99) < 15
        ) {
          return;
        }
        const time = this.travelTimeTo(game, node(i));
        if (time < bestTime) {
          bestTime = time;
          this.spawnIndex = i;
        }
      });
      if (this.spawnIndex < 0) return null;
      this.travelTimer = 0;
      this.travelTimeout = bestTime * 1.8 + 8;
    }
    const target = node(this.spawnIndex)!;
    const walkInput = this.travelTo(game, `z${this.spawnIndex}`, target % tiles.w, Math.floor(target / tiles.w), 40);
    if (!this.pilot.resting) {
      this.travelTimer += TICK_SECONDS;
    }
    if (walkInput && this.travelTimer < this.travelTimeout) {
      this.activity = 'traveling';
      return { ...walkInput, drinkHp: input.drinkHp, drinkMp: input.drinkMp };
    }
    this.spawnVisitedAt[this.spawnIndex] = this.time;
    this.spawnIndex = -1;
    this.reset();
    return null;
  }
  /** Không còn con nào: đứng quanh một chỗ thì quay về tâm, còn lại chờ quái hồi. */
  private returnHome(game: Game, input: Input): Input {
    const home = this.home;
    if (this.options.stayNearby && (Math.abs(game.motion.x - home.x) > 90 || Math.abs(game.motion.y - home.y) > 40)) {
      const walkInput = this.travelTo(game, 'home', Math.round((home.x - 8) / TILE), Math.round(home.y / TILE), 24);
      if (walkInput) {
        this.activity = 'traveling';
        return { ...walkInput, drinkHp: input.drinkHp, drinkMp: input.drinkMp };
      }
      if (this.pilot.failures) {
        this.setHome(game);
      }
    }
    if (game.motion.flying && this.isAboveGround(game)) {
      input.fly = true;
    }
    this.activity = 'waiting';
    return input;
  }
}
