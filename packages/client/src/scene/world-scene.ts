/** Cảnh chơi: giữ các phần của cảnh và gọi chúng theo đúng thứ tự mỗi khung hình. Không chứa luật chơi. */
import * as Phaser from 'phaser';
import { ENVOY_SCENERIES, isHeartDemon, MOBS, NetGame, TILE, TRIBULATIONS } from '@ctl/shared';
import type { Game, GameEvent, MapDef, MapTheme, Mob } from '@ctl/shared';
import type { App } from '../app/app';
import { lerp } from '../art/drawing/math';
import type { Point } from '../art/drawing/math';
import { drawParticleSprites } from '../art/environment/particle-sprites';
import { ART_DENSITY } from '../art/drawing/painter';
import { drawPaintedProps, drawPropSprites } from '../art/environment/prop-sprites';
import { MAP_LANDSCAPES } from '../art/landscape/map-landscapes';
import { DamageNumbers } from '../effects/damage-numbers';
import { EffectSystem } from '../effects/effect-system';
import { SpellEffects } from '../effects/spell-effects';
import { Ambience } from './ambience';
import { Backdrop } from './backdrop';
import { Bakery } from './bakery';
import { CameraRig } from './camera-rig';
import { Curtain } from './curtain';
import { Darkness } from './darkness';
import { DropViews } from './drop-views';
import { playEventEffect } from './event-effects';
import { ExpCounter } from './exp-counter';
import { Ground } from './ground';
import { GuideArrow } from './guide-arrow';
import { HazardViews } from './hazard-views';
import { IllusionViews } from './illusion-views';
import { LandscapeView } from './landscape/landscape-view';
import { LiftViews } from './lift-views';
import { MapObjects } from './map-objects';
import { MobGallery } from './mob-gallery';
import { mobTypesOn, MobViews } from './mob-views';
import { PlayerView } from './player-view';
import { RemotePlayers } from './remote-players';
import { ensureTexture, groundBelow } from './scene-kit';
import { SceneryTextures } from './scenery-textures';
import { SceneDim } from './scene-dim';
import { ScreenFlash } from './screen-flash';
import { ShotViews } from './shot-views';
import { SpeechBubbles } from './speech-bubbles';
import { particleTexture, propTexture } from './texture-keys';
import { zoomFor } from './view-scale';
import { Wardrobe } from './wardrobe';
import { Water } from './water';

/** Máy yếu hoặc người chơi chọn "ít hiệu ứng": giảm số hạt còn ngần này. */
const LOW_EFFECTS_AMOUNT = 0.45;
const STRUGGLING_EFFECTS_AMOUNT = 0.35;
/** Khung hình lâu hơn mức này (mili giây) là chậm; chậm liên tiếp nhiều khung thì bớt hạt. */
const SLOW_FRAME_MS = 26;
const SLOW_FRAMES_LIMIT = 150;
/** Máy không có luồng phụ thì mỗi khung hình dành ngần này mili giây để vẽ trước hình. */
const BAKE_BUDGET_MS = 6;

const PREFETCH_REACH = 460;

export class WorldScene extends Phaser.Scene {
  app!: App;
  zoom = 4;
  /** Số giây hình đã chạy, dùng cho mọi chuyển động lặp. */
  clock = 0;
  /** Chỗ vẽ người chơi ở khung hình này, đã nội suy giữa hai nhịp luật chơi. */
  playerX = 0;
  playerY = 0;

  effects!: EffectSystem;
  spells!: SpellEffects;
  damageNumbers!: DamageNumbers;
  expCounter!: ExpCounter;
  wardrobe!: Wardrobe;
  readonly sceneryTextures = new SceneryTextures(this);
  readonly bakery = new Bakery();
  readonly mobGallery = new MobGallery(this, this.bakery);
  private curtain!: Curtain;
  camera!: CameraRig;
  flash!: ScreenFlash;
  private dim!: SceneDim;
  /** Nét vẽ lại mỗi khung hình: thanh máu, dấu cảnh báo. */
  overlay!: Phaser.GameObjects.Graphics;

  player!: PlayerView;
  mobs!: MobViews;
  illusions!: IllusionViews;
  ground!: Ground;
  landscape!: LandscapeView;
  speech!: SpeechBubbles;
  darkness!: Darkness;
  private remotePlayers!: RemotePlayers;
  private backdrop!: Backdrop;
  private ambience!: Ambience;
  private water!: Water;
  private lifts!: LiftViews;
  private mapObjects!: MapObjects;
  private shots!: ShotViews;
  private drops!: DropViews;
  private hazards!: HazardViews;
  private guideArrow!: GuideArrow;

  private builtMapId = '';
  /** Cảnh vật đang dựng; Tả Sứ đổi được cảnh mà bản đồ vẫn là một. */
  private builtTheme: MapTheme | null = null;
  private slowFrames = 0;

  constructor() {
    super('world');
  }

  // ---------- Khởi tạo ----------
  private loadTextures<Name extends string>(
    sprites: Record<Name, HTMLCanvasElement>,
    textureKey: (name: Name) => string,
    density = 1,
  ) {
    for (const name of Object.keys(sprites) as Name[]) {
      ensureTexture(this, textureKey(name), () => sprites[name], density);
    }
  }
  create() {
    this.loadTextures(drawPropSprites(), propTexture);
    this.loadTextures(drawPaintedProps(), propTexture, ART_DENSITY);
    this.loadTextures(drawParticleSprites(), particleTexture);
    this.effects = new EffectSystem(this, this.bakery);
    this.effects.floorBelow = (x, y) => this.floorBelow(x, y);
    this.spells = new SpellEffects({
      effects: this.effects,
      playerPosition: this.followPlayer,
      shake: strength => this.camera.shake(strength),
      flash: (strength, color) => this.flash.playIfStronger(strength, color),
      kick: (x, y) => this.camera.recoil(x, y),
      dim: (strength, seconds, color) => this.dim.play(strength, seconds, color),
      pressGrass: (x, y, reach, direction) => this.landscape.pressGrass(x, y, reach, direction),
      after: (ms, action) => this.afterOnThisMap(ms, action),
      findHazard: (kind, x) =>
        this.gameState.hazards.find(hazard => hazard.kind === kind && Math.abs(hazard.x - x) < 2),
    });
    this.setLowEffects(this.app.lowEffects);
    this.damageNumbers = new DamageNumbers(this);
    this.expCounter = new ExpCounter(this);
    this.wardrobe = new Wardrobe(this, this.bakery);
    this.overlay = this.add.graphics().setDepth(45);
    this.camera = new CameraRig(this);
    this.flash = new ScreenFlash(this);
    this.dim = new SceneDim(this);
    this.curtain = new Curtain(this);

    this.player = new PlayerView(this);
    this.mobs = new MobViews(this);
    this.illusions = new IllusionViews(this);
    this.remotePlayers = new RemotePlayers(this);
    this.speech = new SpeechBubbles(this);
    this.shots = new ShotViews(this);
    this.drops = new DropViews(this);
    this.hazards = new HazardViews(this);
    this.guideArrow = new GuideArrow(this);
    this.backdrop = new Backdrop(this);
    this.ground = new Ground(this);
    this.landscape = new LandscapeView(this);
    this.mapObjects = new MapObjects(this);
    this.ambience = new Ambience(this);
    this.water = new Water(this);
    this.lifts = new LiftViews(this);
    this.darkness = new Darkness(this);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.onPointerDown(pointer));
    this.fitZoom();
    this.scale.on('resize', () => this.fitZoom());
  }
  /** Hẹn giờ, tự hủy khi đã sang khu khác. */
  private afterOnThisMap(ms: number, action: () => void) {
    const mapId = this.builtMapId;
    this.time.delayedCall(ms, () => {
      if (this.builtMapId === mapId) {
        action();
      }
    });
  }
  /** Mặt đất đầu tiên bên dưới một điểm, để hạt nảy lên thay vì chui xuống đất. */
  private floorBelow(x: number, y: number) {
    const groundY = this.app.game && groundBelow(this.app.game.map.tiles, x, y);
    return typeof groundY === 'number' ? groundY - 1 : Infinity;
  }

  // ---------- Khung nhìn ----------
  /** Trạng thái trận đang chơi. Chỉ dùng khi chắc chắn đã vào game. */
  get gameState(): Game {
    return this.app.game!;
  }
  get viewWidth() {
    return this.scale.width / this.zoom;
  }
  get viewHeight() {
    return this.scale.height / this.zoom;
  }
  /** Mép trái và mép trên của phần nhìn thấy, theo tọa độ bản đồ. */
  get viewLeft() {
    return this.cameras.main.scrollX + this.screenLeft;
  }
  get viewTop() {
    return this.cameras.main.scrollY + this.screenTop;
  }
  get viewCenter(): Point {
    const camera = this.cameras.main;
    return { x: camera.scrollX + camera.width / 2, y: camera.scrollY + camera.height / 2 };
  }
  /** Mép màn hình đối với những hình đứng yên (không cuộn theo máy quay). */
  get screenLeft() {
    return this.scale.width / 2 - this.viewWidth / 2;
  }
  get screenTop() {
    return this.scale.height / 2 - this.viewHeight / 2;
  }
  readonly followPlayer = (): Point => ({ x: this.playerX, y: this.playerY });

  /** Đổi mức phóng thì dựng lại bản đồ cho chữ nét. */
  private fitZoom() {
    const zoom = zoomFor(this.scale.width, this.scale.height);
    if (zoom !== this.zoom) {
      this.zoom = zoom;
      this.invalidateMap();
    }
    this.damageNumbers.buildFont(zoom);
    this.cameras.main.setZoom(zoom);
    this.layoutScreen();
  }
  private layoutScreen() {
    this.backdrop.layout();
    this.flash.layout();
    this.dim.layout();
  }
  setLowEffects(isLow: boolean) {
    this.effects.amount = isLow ? LOW_EFFECTS_AMOUNT : 1;
    this.slowFrames = 0;
  }

  // ---------- Bản đồ ----------
  /** Bắt dựng lại mọi thứ ở khung hình kế tiếp. */
  invalidateMap() {
    this.builtMapId = '';
  }
  private buildMap(map: MapDef) {
    this.builtMapId = map.id;
    const { mobs, illusions, shots, drops, hazards, remotePlayers, speech } = this;
    for (const part of [mobs, illusions, shots, drops, hazards, remotePlayers, speech]) {
      part.clear();
    }
    this.effects.clear();
    this.damageNumbers.clear();
    this.sceneryTextures.enter(map.id);
    if (mobTypesOn(map).some(type => MOBS[type].ai === 'envoy')) {
      // lát nữa Tả Sứ đổi cảnh, vẽ sẵn để giữa trận không bị khựng
      for (const theme of ENVOY_SCENERIES) {
        this.buildLand({ ...map, theme });
      }
    }
    const scenery = { ...map, theme: this.themeOf(map) };
    this.buildLand(scenery);
    this.mapObjects.build(map);
    this.ambience.build(scenery);
    this.water.build(map);
    this.lifts.build(map);
    this.darkness.build(map);
    const { motion, character } = this.gameState;
    this.camera.jumpTo(motion.x, motion.y - 30);
    this.mobs.preload(map);
    if (meetsHeartDemon(map)) {
      // tâm ma mượn hình người chơi, vẽ sẵn để lúc nó hiện ra không bị khựng
      this.wardrobe.wear({ classId: character.classId, robe: 0, weapon: 0, shadow: true }, true);
    }
    this.layoutScreen();
    this.sceneryTextures.discardFar();
    if (!this.landscape.isReady) {
      this.curtain.drop();
    }
  }

  private themeOf(map: MapDef): MapTheme {
    return this.gameState.dungeonView?.scenery ?? map.theme;
  }
  private buildLand(scenery: MapDef) {
    this.builtTheme = scenery.theme;
    const landscape = MAP_LANDSCAPES[scenery.id];
    if (landscape) {
      this.backdrop.clear();
      this.ground.clear();
      this.landscape.build(scenery, landscape);
      return;
    }
    this.landscape.destroy();
    this.backdrop.build(scenery);
    this.ground.build(scenery);
  }

  // ---------- Mỗi khung hình ----------
  update(_time: number, ms: number) {
    const { app } = this;
    app.faults.run(() => app.update(ms));
    app.faults.run(() => this.draw(ms));
  }
  private draw(ms: number) {
    const dt = Math.min(0.05, ms / 1000);
    this.clock += dt;
    this.bakery.workHere(BAKE_BUDGET_MS);
    const { game } = this.app;
    if (!game) return;
    if (this.builtMapId !== game.map.id) {
      this.buildMap(game.map);
    }
    const theme = this.themeOf(game.map);
    if (this.builtTheme !== theme) {
      const scenery = { ...game.map, theme };
      this.buildLand(scenery);
      this.ambience.build(scenery);
      this.layoutScreen();
    }
    this.mapObjects.syncNpcs();
    this.placePlayer(game);

    const actionDt = dt * this.actionSpeed();
    this.overlay.clear();
    this.player.update(actionDt);
    this.mobs.update(actionDt);
    this.illusions.update();
    if (game instanceof NetGame) {
      this.remotePlayers.update(game, actionDt);
      this.speech.update(game, actionDt);
    }
    this.shots.update(actionDt);
    this.drops.update(actionDt);
    this.hazards.update(actionDt);
    this.mapObjects.update(actionDt);
    this.effects.update(actionDt);
    this.expCounter.update(dt);
    this.damageNumbers.update(actionDt);
    this.camera.update(dt);
    this.guideArrow.update();
    this.updateScenery(dt);
    this.flash.update(dt);
    this.dim.update(actionDt);
    this.curtain.update(dt, this.landscape.isReady);
    // sau khi mọi người đã báo đang mặc gì, không thì gỡ nhầm bộ đang mặc
    this.wardrobe.discardUnworn(dt);
    this.adaptToSlowDevice(ms);
  }
  private placePlayer(game: Game) {
    const { alpha } = this.app;
    const correction = game instanceof NetGame ? { x: game.correctionX, y: game.correctionY } : { x: 0, y: 0 };
    this.playerX = lerp(game.prevX, game.motion.x, alpha) + correction.x;
    this.playerY = lerp(game.prevY, game.motion.y, alpha) + correction.y;
  }
  /** Mở bảng khi chơi một mình thì cảnh chậm lại; vừa chém trúng đòn mạnh thì khựng trong tích tắc. */
  private actionSpeed() {
    const { ui, game, freezeMs } = this.app;
    if (ui.isBlocking && !(game instanceof NetGame)) return 0.25;
    return freezeMs > 0 ? 0.12 : 1;
  }
  /** Tới gần cổng nào thì vẽ sẵn cảnh bên kia cổng ấy. */
  private prefetchBeyondPortal() {
    const portal = this.gameState.map.portals.find(({ x }) => Math.abs(x * TILE - this.playerX) < PREFETCH_REACH);
    if (portal) {
      this.landscape.prefetch(portal.to);
    }
  }
  private updateScenery(dt: number) {
    this.prefetchBeyondPortal();
    const gust = 1 + 0.5 * Math.sin(this.clock * 0.37) + 0.3 * Math.sin(this.clock * 0.83);
    this.backdrop.update();
    this.ground.update(dt, gust);
    this.landscape.update(dt, gust);
    this.ambience.update(dt, gust);
    this.water.update(dt);
    this.lifts.update(dt);
    this.darkness.update(dt);
  }
  private adaptToSlowDevice(ms: number) {
    if (ms <= SLOW_FRAME_MS) {
      this.slowFrames = Math.max(0, this.slowFrames - 1);
      return;
    }
    this.slowFrames++;
    if (this.slowFrames > SLOW_FRAMES_LIMIT && this.effects.amount > STRUGGLING_EFFECTS_AMOUNT) {
      this.effects.amount = STRUGGLING_EFFECTS_AMOUNT;
      this.slowFrames = 0;
    }
  }

  // ---------- Từ luật chơi và người chơi ----------
  onEvent(event: GameEvent) {
    playEventEffect(this, event);
  }
  /** Bấm vào quái thì chọn làm mục tiêu, vào người chơi thì mở bảng bạn bè, vào nhân vật thì đi tới. */
  private onPointerDown(pointer: Phaser.Input.Pointer) {
    const { game, ui, controls, link } = this.app;
    if (!game || ui.isBlocking) return;
    const { x, y } = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const mob = game.mobs.find(candidate => game.isMobActive(candidate) && isPointOnMob(candidate, x, y));
    if (mob) {
      controls.pickedTargetId = mob.id;
      return;
    }
    if (link && ui.social.playerAt(x, y)) {
      void ui.social.openPanel();
      return;
    }
    const npc = this.mapObjects.npcAt(x, y);
    if (npc) {
      this.app.autoMove.walkToNpc(Math.floor(npc.x / TILE), npc.y / TILE);
    }
  }
}

/** Nơi có kẻ mang hình của chính người chơi. */
const meetsHeartDemon = (map: MapDef) =>
  TRIBULATIONS.some(tribulation => tribulation.map === map.id) ||
  mobTypesOn(map).some(type => isHeartDemon({ def: MOBS[type] }));

const isPointOnMob = ({ body }: Mob, x: number, y: number) =>
  Math.abs(body.x - x) < body.w / 2 + 10 && y < body.y + 8 && y > body.y - body.h - 12;
