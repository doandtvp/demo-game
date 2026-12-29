import {
  AutoPilot,
  buyPotion,
  chooseSkill,
  CLASSES,
  createCharacter,
  currentGuide,
  currentStep,
  DUNGEONS,
  enhanceCost,
  findItem,
  findNpc,
  forgeNpc,
  Game,
  Hunter,
  MAP_ORDER,
  nextWaypoint,
  potionSellers,
  questGuide,
  QUESTS,
  Rng,
  runCommand,
  SLOTS,
  TILE,
} from '../../src';
import type { ClassId, CommandName, Commands, DungeonId, MapId, NpcId, Waypoint } from '../../src';
import { allocate, equipBest, learn } from '../../src/game/character-actions';
import { noInput } from '../../src/game/input';
import type { Input } from '../../src/game/input';
import { nearestInteractable } from '../../src/game/interaction';
import { targetMob } from '../../src/game/targeting';
import { dodgeLightning, escapeDirection, hazardUnderfoot, isLightningAhead, shouldJumpOverShot } from './bot-dodging';

type Guide = ReturnType<typeof currentGuide>;
type Mob = Game['mobs'][number];
/** Một nhiệm vụ vừa trả xong, để in bảng nhịp chơi. */
export interface QuestRecord {
  quest: string;
  level: number;
  time: number;
  deaths: number;
  kills: number;
}
interface Prey {
  mob?: string;
  isLeader?: boolean;
  isAnything?: boolean;
}

/** Bot chậm nhất chơi hết sáu mươi nhiệm vụ mất chừng ba tiếng rưỡi trong game. */
export const STORY_TIME_LIMIT = 4 * 3600;
const TICKS_PER_SECOND = 60;
const CHORE_INTERVAL_TICKS = 120;
/** Không tiến thêm được gì trong ngần này giây thì coi như kẹt. */
const STUCK_SECONDS = 200;
/** Thứ tự cộng điểm chiêu khi còn dư. */
const SKILL_PRIORITY = [8, 5, 2, 3, 0, 4, 6, 7, 1];
/** Nhiệm vụ thứ 19 dạy ngự kiếm qua Vân Hải. */
const FLYING_QUEST_INDEX = 18;

/** Bot chơi cốt truyện như một người mới biết nghe lời: đi theo chỉ dẫn, dùng thuốc, né vùng đỏ. */
export class StoryBot {
  game: Game;
  readonly pilot = new AutoPilot();
  readonly questRecords: QuestRecord[] = [];
  readonly log: string[] = [];
  tribulationAttempts = 0;
  bountiesSeen = 0;
  dungeonRuns = 0;
  dungeonClears = 0;
  /** Ép bot chỉ săn đúng một loại quái, dùng cho công cụ đo thủ lĩnh. */
  onlyTarget: { mob: string; rank: number } | null = null;
  private hunter = new Hunter();
  private waypoint: Waypoint | null = null;
  private stuckTicks = 0;
  private lastProgress = '';
  constructor(classId: ClassId, seed: number) {
    this.game = new Game(createCharacter('Bot', classId, 'hoa', new Rng(seed)), seed);
  }

  // ---------- Vòng chơi ----------
  get isStoryDone() {
    return this.game.character.quest.index >= QUESTS.length;
  }
  /** Chơi tới khi xong truyện hoặc đạt điều kiện. Trả về false khi kẹt hoặc hết giờ. */
  run(maxSeconds: number, isReached?: () => boolean): boolean {
    for (let tick = 0; tick < maxSeconds * TICKS_PER_SECOND; tick++) {
      this.game.tick(this.think(tick));
      this.handleEvents();
      if (this.isStoryDone || isReached?.()) {
        this.handleEvents();
        return true;
      }
      if (this.isStuck()) {
        this.log.push(this.describeStuck());
        return false;
      }
    }
    this.log.push('hết giờ');
    return false;
  }
  private isStuck() {
    const { quest, level, exp } = this.game.character;
    const progress = [quest.index, quest.state, quest.step, quest.count, level, exp].join();
    if (progress !== this.lastProgress) {
      this.lastProgress = progress;
      this.stuckTicks = 0;
      return false;
    }
    this.stuckTicks++;
    return this.stuckTicks > STUCK_SECONDS * TICKS_PER_SECOND;
  }
  private describeStuck() {
    const { character, stats } = this.game;
    const { quest, map, x, y, hp } = character;
    const guide = JSON.stringify(questGuide(character)).slice(0, 200);
    return (
      `KẸT ở ${QUESTS[quest.index]?.id} ${quest.state} bước ${quest.step}, ${map} (${x},${y}), ` +
      `hp ${Math.floor(hp)}/${stats.hp}, chỉ dẫn ${guide}`
    );
  }

  /** Mỗi nhịp quyết định bấm phím gì. Các bước xếp theo độ gấp: việc trước nhận thì bỏ qua việc sau. */
  think(tick: number): Input {
    const { game } = this;
    const input = noInput();
    if (game.deadTimer > 0) {
      this.hunter = new Hunter();
      return input;
    }
    if (tick % CHORE_INTERVAL_TICKS === 0) {
      this.doChores();
    }
    input.drinkHp = game.character.hp < game.stats.hp * 0.5;
    input.drinkMp = game.character.mp < game.stats.mp * 0.3;
    if (game.tribulation) return this.playTribulation(input);
    if (this.dodge(input, tick)) return input;
    input.jump = shouldJumpOverShot(game);

    const guide = currentGuide(game);
    if (this.shouldRestBeforeArena(guide)) return input;
    return (
      this.fightAsTold(input, guide) ??
      this.forgeAsTold(input, guide) ??
      this.grind(input, guide) ??
      this.fightBack(input) ??
      this.followGuide(input, guide)
    );
  }

  // ---------- Sự kiện ----------
  protected handleEvents() {
    const { game } = this;
    const { character } = game;
    for (const event of game.drainEvents()) {
      switch (event.type) {
        case 'talk':
          this.talkTo(event.npc);
          break;
        case 'dungeon':
          this.dungeonClears += Number(event.phase === 'clear');
          break;
        case 'reward':
          this.recordQuest(event.result.quest.id);
          break;
        case 'board':
          if (!character.bounty) {
            this.command('bounty', 0);
          }
          break;
        case 'altar':
          this.command('tribulation');
          break;
        case 'tribulation':
          this.tribulationAttempts += Number(event.phase === 'start');
          break;
        case 'bounty':
          this.bountiesSeen++;
          break;
        case 'level':
          this.spendPoints();
          break;
      }
    }
  }
  /** Đi đúng đường của giao diện thật, để lệnh nào bị chặn nhầm thì bài test cũng kẹt theo. */
  private command<K extends CommandName>(name: K, ...args: Commands[K][0]) {
    return runCommand(this.game, name, args) as Commands[K][1];
  }
  private talkTo(npc: NpcId) {
    const step = currentStep(this.game.character);
    if (step?.type === 'dungeon' && DUNGEONS[step.map].gatekeeper === npc) {
      this.enterDungeon(step.map);
      return;
    }
    for (let page = 0; page < 4; page++) {
      if (!this.command('talk', npc).action) return;
    }
  }
  private enterDungeon(id: DungeonId) {
    const { game } = this;
    const { character } = game;
    const shop = this.nearestShop();
    // cạn đan thì về mua đã, đừng vào tay không
    if (character.hpPotions < 6 && character.gold > 500 && shop && this.canTravel()) {
      this.goShopping(shop.map);
      return;
    }
    if (!this.command('dungeon', id)) {
      this.dungeonRuns++;
    }
  }
  protected recordQuest(quest: string) {
    const { level, playTime, deaths, kills } = this.game.character;
    this.questRecords.push({ quest, level, time: playTime, deaths, kills });
  }

  // ---------- Việc vặt ----------
  private canTravel() {
    return this.game.combatTimer <= 0 && this.game.travelCooldown <= 0;
  }
  private doChores() {
    this.buyPotions();
    this.tidyBag();
    const { attributePoints, skillPoints } = this.game.character;
    if (attributePoints || skillPoints) {
      this.spendPoints();
    }
  }
  spendPoints() {
    const { game } = this;
    const { character } = game;
    const { mainAttribute, skills } = CLASSES[character.classId];
    allocate(game, mainAttribute, Math.round(character.attributePoints * 0.5));
    allocate(game, 'the', Math.round(character.attributePoints * 0.7));
    allocate(game, 'than', character.attributePoints);
    const step = currentStep(character);
    if (step?.type === 'learn') {
      learn(game, step.skill);
    }
    const isBigSkillNear = [3, 5].some(
      skill => character.level < skills[skill].level && character.level >= skills[skill].level - 1,
    );
    if (isBigSkillNear) return; // để dành điểm cho chiêu sắp mở
    for (const skill of SKILL_PRIORITY) {
      while (learn(game, skill));
    }
  }
  protected tidyBag() {
    const { character } = this.game;
    equipBest(this.game);
    for (const { uid, slot, quality } of [...character.bag]) {
      const item = findItem(character, uid);
      if (item && character.equipment[slot] && quality < 2 && character.bag.length > 6) {
        character.bag.splice(character.bag.indexOf(item), 1);
        character.stones += 1 + item.tier + item.quality * 2;
      }
    }
  }
  /** Chỗ bán đan ở vùng xa nhất đã tới: đang ở biển thì không ai chạy về tiên môn mua. */
  private nearestShop() {
    const { character } = this.game;
    const shops = potionSellers(character).map(npc => findNpc(character, npc));
    const visited = shops.filter(shop => shop && character.visitedMaps.includes(shop.map));
    return visited.sort((a, b) => MAP_ORDER.indexOf(a!.map) - MAP_ORDER.indexOf(b!.map)).at(-1);
  }
  /** Đi ngang chỗ bán thì mua đan; cạn đan mà còn tiền thì độn thổ về mua, như người chơi thật. */
  protected buyPotions() {
    const { game } = this;
    const { character } = game;
    const shop = this.nearestShop();
    if (!shop || game.dungeonView || game.tribulation) return;
    const isAtShop = game.map.id === shop.map;
    if (isAtShop) {
      this.fillPouch();
    }
    if (character.quest.index > 7 && game.map.id === findNpc(character, forgeNpc(character))?.map) {
      this.enhanceEverything();
    }
    const isOutOfPotions = character.hpPotions === 0 && character.gold > 260;
    if (!isAtShop && isOutOfPotions && this.canTravel() && character.quest.index > 4) {
      this.goShopping(shop.map);
    }
  }
  /** Tới nơi là mua luôn: có vùng cổng ra ngay cạnh chỗ đáp, để tới lượt việc vặt sau thì đã đi mất. */
  private goShopping(map: MapId) {
    this.command('travel', map);
    if (this.game.map.id === map) {
      this.fillPouch();
    }
  }
  private fillPouch() {
    const { character } = this.game;
    buyPotion(character, 'hpPotions', Math.min(15 - character.hpPotions, Math.floor((character.gold * 0.6) / 25)));
    buyPotion(character, 'mpPotions', Math.min(10 - character.mpPotions, Math.floor((character.gold * 0.3) / 20)));
  }
  /** Rảnh tay thì cường hóa cả bộ lên +4. */
  private enhanceEverything() {
    const { character } = this.game;
    for (const slot of SLOTS) {
      const item = character.equipment[slot];
      for (let attempt = 0; item && item.enhanceLevel < 4 && attempt < 12 && character.gold > 500; attempt++) {
        if (typeof this.command('enhance', item.uid) === 'string') break;
      }
    }
  }
  protected teleport(map: MapId) {
    this.command('travel', map);
  }
  protected enhanceItem(uid: number) {
    this.command('enhance', uid);
  }

  // ---------- Giữ mạng ----------
  private playTribulation(input: Input): Input {
    const { game } = this;
    if (dodgeLightning(game, input, 43 * TILE)) return input;
    const target = targetMob(game);
    if (target && !isLightningAhead(game, target.body.x)) {
      this.attack(input, target);
    }
    if (game.shots.some(shot => !shot.fromPlayer && Math.abs(shot.x - game.motion.x) < 40)) {
      input.jump = game.motion.onGround;
    }
    return input;
  }
  private dodge(input: Input, tick: number): boolean {
    const { game } = this;
    const { motion } = game;
    const { arena } = game.map;
    const escape = this.hunter.escapeFlood(game, input);
    if (escape) {
      const { drinkHp, drinkMp } = input;
      Object.assign(input, escape, { drinkHp, drinkMp });
      return true;
    }
    const hazard = hazardUnderfoot(game);
    if (!hazard) return false;
    input.move = escapeDirection(game, hazard);
    // không chạy vào góc sân trùm, không chạy ra khỏi cửa sân
    if (arena && motion.x > arena.x1 * TILE) {
      input.move = -1;
    }
    if (arena && Math.abs(motion.x / TILE - arena.x0) < 1) {
      input.move = 1;
    }
    input.dash = hazard.timer < 0.3 && tick % 3 === 0;
    return true;
  }
  /** Đứng trước cửa sân trùm thì dưỡng sức cho đầy đã. */
  private shouldRestBeforeArena(guide: Guide): boolean {
    const { game } = this;
    const { motion } = game;
    const { arena } = game.map;
    if (!arena || game.dungeonView || guide.action !== 'kill' || guide.map !== game.map.id) return false;
    return (
      game.character.hp < game.stats.hp * 0.92 &&
      game.combatTimer <= 0 &&
      motion.onGround &&
      Math.abs(motion.x / TILE - arena.x0) < 12 &&
      !game.mobs.some(mob => mob.aggressive && game.isMobActive(mob) && Math.abs(mob.body.x - motion.x) < 200)
    );
  }

  // ---------- Đánh ----------
  private fightAsTold(input: Input, guide: Guide): Input | null {
    if (this.game.dungeonView && guide.action === 'kill') return this.hunt(input, { isAnything: true });
    if (!this.onlyTarget) return null;
    return this.hunt(input, { mob: this.onlyTarget.mob, isLeader: this.onlyTarget.rank === 2 });
  }
  private grind(input: Input, guide: Guide): Input | null {
    const { game } = this;
    if (guide.map !== game.map.id || (guide.action !== 'kill' && guide.action !== 'grind')) return null;
    if (guide.action === 'grind' && !game.character.bounty) {
      const board = game.map.props.find(prop => prop.kind === 'board');
      // đường về bảng dài cả bản đồ: cả bầy bám theo mà chỉ né thì bị dồn mãi một chỗ
      if (board) return this.fightBack(input) ?? this.walkTo(input, board.x, board.y, true);
    }
    return this.hunt(input, { mob: guide.mob, isLeader: guide.leader });
  }
  /** Đang bị bám thì đánh trả nếu ở gần. */
  private fightBack(input: Input): Input | null {
    const { motion } = this.game;
    const target = targetMob(this.game);
    if (!target?.aggressive || motion.flying) return null;
    if (Math.abs(target.body.x - motion.x) >= 60 || Math.abs(target.body.y - motion.y) >= 40) return null;
    // vách chắn mất đường đạn thì đi tiếp, đừng đứng bắn vào vách
    if (this.game.classDef.basic.shot && !this.hunter.canReach(this.game, target)) return null;
    this.attack(input, target);
    return input;
  }
  private attack(input: Input, target: Mob) {
    input.attack = true;
    if (this.game.isMobActive(target)) {
      input.skill = chooseSkill(this.game, target);
    }
  }
  private hunt(input: Input, prey: Prey): Input {
    const { game } = this;
    const candidates = game.mobs.filter(mob => game.isMobActive(mob) && this.isPrey(mob, prey));
    if (candidates.length) {
      this.hunter.time += 1 / TICKS_PER_SECOND;
      const target = this.hunter.chooseTarget(game, candidates);
      if (target) return this.hunter.fight(game, target, input);
    }
    const waypoint = nextWaypoint(game);
    return waypoint ? this.walkTo(input, waypoint.x, waypoint.y, false) : input;
  }
  private isPrey(mob: Mob, { mob: type, isLeader, isAnything }: Prey): boolean {
    if (isAnything) return true;
    if (isLeader) {
      const isBlockingTheWay = mob.aggressive && Math.abs(mob.body.x - this.game.motion.x) < 60;
      return (mob.rank === 2 && mob.type === type) || isBlockingTheWay;
    }
    if (mob.rank >= 2) return false;
    return type ? mob.type === type || mob.aggressive : mob.type !== 'moc_nhan';
  }

  // ---------- Đi theo chỉ dẫn ----------
  /** Đủ tiền thì tới thợ rèn cường hóa vũ khí, chưa đủ thì đi săn kiếm thêm. */
  private forgeAsTold(input: Input, guide: Guide): Input | null {
    const { game } = this;
    const { character, map } = game;
    if (guide.action !== 'ui' || guide.panel !== 'forge') return null;
    const weapon = character.equipment.vu_khi!;
    const cost = enhanceCost(weapon);
    if (character.stones >= cost.stones && character.gold >= cost.gold) {
      return map.id === guide.map ? this.visitSmith(input, weapon.uid) : null;
    }
    if (!map.safe) return this.hunt(input, {});
    const exit = map.portals.at(-1)!;
    return this.walkTo(input, exit.x, exit.y, true);
  }
  /** Đứng cạnh thợ rèn rồi mới cường hóa, đúng luật chơi mạng. */
  private visitSmith(input: Input, weaponUid: number): Input {
    const { character } = this.game;
    const smith = findNpc(character, forgeNpc(character))!;
    const step = this.pilot.step(this.game, smith.x, smith.y);
    if (step) return step;
    this.enhanceItem(weaponUid);
    return input;
  }
  private followGuide(input: Input, guide: Guide): Input {
    const { game } = this;
    const { character, map, motion } = game;
    const isElsewhere = guide.map && guide.map !== map.id;
    if (isElsewhere && map.safe && this.canTravel() && this.canTeleportTo(guide.map!)) {
      this.teleport(guide.map!); // mua đan xong thì độn thổ quay lại chỗ đang làm dở
      return input;
    }
    const waypoint = (this.waypoint = nextWaypoint(game, guide, this.waypoint));
    if (!waypoint) return input;
    if (waypoint.prop?.kind === 'bell') return this.walkTo(input, waypoint.prop.x, waypoint.prop.y, false);
    const isFlyingLesson = character.quest.index === FLYING_QUEST_INDEX && map.id === 'van_hai';
    if (guide.action === 'use' && isFlyingLesson && !motion.flying) {
      input.fly = character.mp > 40 && motion.onGround;
      return input;
    }
    return this.walkTo(input, waypoint.x, waypoint.y, true);
  }
  private canTeleportTo(map: MapId) {
    const { visitedMaps, hpPotions } = this.game.character;
    return visitedMaps.includes(map) && hpPotions > 5;
  }
  private walkTo(input: Input, x: number, y: number, shouldInteract: boolean): Input {
    const { motion } = this.game;
    const step = this.pilot.step(this.game, x, y);
    if (step) {
      const { drinkHp, drinkMp } = input;
      return { ...step, drinkHp, drinkMp, jump: step.jump || (input.jump && !motion.flying) };
    }
    input.interact = shouldInteract;
    if (motion.flying && shouldInteract) {
      input.fly = nearestInteractable(this.game) !== null;
    }
    return input;
  }
}
