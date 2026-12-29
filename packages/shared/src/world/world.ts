import type { MapDef } from '../content/maps/map-types';
import { TILE } from '../core/physics';
import type { Rng } from '../core/rng';
import { Scheduler } from '../core/scheduler';
import { feelReflectedBlow } from '../game/combat';
import type { Game } from '../game/game';
import type { GameEvent } from '../game/game-events';
import { createDevices, tickDevices } from './devices';
import type { Device } from './devices';
import type { Dungeon } from './dungeon';
import type { Hazard, Mob, Shot } from './entities';
import { kill } from './kill-rewards';
import { extendForLatency, tickMobs } from './mob-tick';
import type { OnMobFault } from './mob-tick';
import { tickHazards, tickShots } from './projectiles';
import { addMob } from './spawning';
import { tickStorm } from './storm';
import { isWithin } from './terrain';
import { forgetWoundOwner } from './wounds';

/** Phần dùng chung của một khu: quái, đạn, vùng nguy hiểm. Chơi một mình thì chỉ có một người ở trong. */
export class World {
  players: Game[] = [];
  mobs: Mob[] = [];
  shots: Shot[] = [];
  hazards: Hazard[] = [];
  /** Đèn mồi, lò rèn, hải đăng: cả khu dùng chung. */
  devices: Device[];
  time = 0;
  /** Bản sao ở máy khách: chỉ để hiển thị và dự đoán, không tự quyết định kết quả. */
  replica = false;
  /** Lượt bí cảnh đang diễn ra trong thế giới này. */
  dungeon: Dungeon | null = null;
  nextEntityId = 1;
  private readonly scheduler = new Scheduler();
  constructor(
    public map: MapDef,
    public rng: Rng,
    public shared = false,
  ) {
    this.devices = createDevices(map);
  }
  /** Bản sao dùng số âm để không trùng với số do máy chủ cấp. */
  nextId() {
    return this.replica ? -this.nextEntityId++ : this.nextEntityId++;
  }
  join(player: Game) {
    if (!this.players.includes(player)) {
      this.players.push(player);
    }
  }
  leave(player: Game) {
    this.players = this.players.filter(other => other !== player);
    this.shots = this.shots.filter(shot => shot.owner !== player);
    for (const mob of this.mobs) {
      mob.threat.delete(player);
      forgetWoundOwner(mob, player);
      if (mob.tauntedBy === player) {
        mob.tauntedBy = undefined;
      }
    }
  }
  /** Gửi cho mọi người trong khu. */
  emit(event: GameEvent) {
    for (const player of this.players) {
      player.emit(event);
    }
  }
  /** Hẹn một việc sau `delay` giây, tính theo đồng hồ của khu. */
  schedule(delay: number, action: () => void) {
    this.scheduler.add(this.time + delay, action);
  }

  tick(dt: number, onMobFault?: OnMobFault) {
    this.time += dt;
    for (const mob of this.mobs) {
      mob.prevX = mob.body.x;
      mob.prevY = mob.body.y;
    }
    const firstNewId = this.nextEntityId;
    this.scheduler.runDue(this.time);
    extendForLatency(this, firstNewId);
    if (!this.players.length) return;
    tickMobs(this, dt, onMobFault);
    tickShots(this, dt);
    tickStorm(this, dt);
    tickHazards(this, dt);
    tickDevices(this, dt);
    this.dungeon?.tick(dt);
  }

  // ---------- Sát thương và phần thưởng ----------
  damageMob(mob: Mob, amount: number, crit: boolean, elemental: boolean, attacker?: Game) {
    if (mob.state === 'dead') return;
    if (attacker && !mob.def.isReflection) {
      mob.threat.set(attacker, (mob.threat.get(attacker) ?? 0) + Math.min(amount, mob.hp));
    }
    if (!attacker || !mob.def.isReflection) {
      mob.hp -= amount;
    }
    mob.hurtTimer = 0.16;
    this.wake(mob);
    attacker?.emit({
      type: 'damage',
      x: mob.body.x,
      y: mob.body.y - mob.body.h,
      amount,
      crit,
      byPlayer: true,
      elemental,
      mobId: mob.id,
    });
    if (attacker && mob.def.isReflection) return feelReflectedBlow(attacker, amount / mob.stats.hp);
    if (mob.def.boss && !mob.enraged && mob.hp > 0 && mob.hp < mob.stats.hp * 0.5) {
      this.enrage(mob);
    }
    if (mob.hp <= 0) {
      kill(this, mob);
    }
  }
  private enrage(boss: Mob) {
    boss.enraged = true;
    this.announceCry(boss, 'rage');
    if (boss.type !== 'lang_vuong') return;
    // Lang Vương gọi thêm hai con sói, mỗi bên một con
    for (const side of [-5, 5]) {
      const x = Math.max(boss.minX / TILE - 10, Math.min(boss.maxX / TILE + 10, boss.body.x / TILE + side));
      const wolf = addMob(this, 'hac_lang', x - 6, x + 6, boss.homeY / TILE, { at: x, once: true });
      wolf.aggressive = true;
      wolf.minX = boss.minX - 200;
      wolf.maxX = boss.maxX + 200;
    }
  }
  announceCry(mob: Mob, cry: 'roar' | 'rage') {
    this.emitToHunters(mob, { type: 'boss', cry, mobType: mob.type });
  }
  /** Đàn em còn sống của một thủ lĩnh. */
  countMinions(leader: Mob) {
    return this.mobs.filter(mob => mob.leaderId === leader.id && mob.state !== 'dead').length;
  }
  /** Đòn đánh từ phía này lọt qua khiên mấy phần, 1 là không có gì che. */
  shieldLeak({ def, state, rank, face, body, rootTimer }: Mob, fromX: number) {
    const { shield } = def;
    if (!shield) return 1;
    const { side, openIn = ['wind', 'act', 'rest'] } = shield;
    const isOpen = openIn.includes(state) || (openIn.length > 0 && rootTimer > 0);
    const hitSide = Math.sign(fromX - body.x) === face ? 'front' : 'back';
    if (isOpen || (side !== 'all' && side !== hitSide)) return 1;
    return rank === 2 ? shield.leaderLeak : shield.leak;
  }
  emitToHunters(mob: Mob, event: GameEvent) {
    for (const player of this.players) {
      if (player.isMobActive(mob)) {
        player.emit(event);
      }
    }
  }
  wake(mob: Mob) {
    if (!mob.aggressive && mob.def.ai !== 'dummy') {
      mob.aggressive = true;
      if (mob.state === 'idle') {
        mob.stateTimer = 0;
      }
      this.wakePack(mob);
    }
  }
  private wakePack({ type, body, def }: Mob) {
    if (!def.packRange) return;
    for (const other of this.mobs) {
      if (other.type === type && other.state !== 'dead' && isWithin(other.body, body, def.packRange, 40)) {
        this.wake(other);
      }
    }
  }
}
