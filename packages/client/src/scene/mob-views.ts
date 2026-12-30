/** Hình của quái: thân, bóng, tên, thanh máu và dấu hiệu sắp ra đòn. */
import {
  elementMultiplier,
  ELEMENTS,
  isFlying,
  isHeartDemon,
  LEADER_MOVE,
  levelThreat,
  mobName,
  MOBS,
} from '@ctl/shared';
import type { ElementId, MapDef, Mob, MobDef, MobId, Rank } from '@ctl/shared';
import { HERO_FRAME } from '../art/characters/hero/hero-atlas';
import { heroFrameAt } from '../art/characters/hero/hero-clips';
import { lerp } from '../art/drawing/math';
import { drawElementSign } from '../art/icons/element-sign';
import type { ArtMobId } from '../art/mobs/mob-table';
import { isInDisguise } from './illusion-views';
import {
  createMobAnimation,
  fightingStyle,
  hasJustLanded,
  isAtPeace,
  isDisguised,
  nextHeartDemonPose,
  nextMobFrame,
  sunkFraction,
} from './mob-animation';
import type { MobAnimation } from './mob-animation';
import { leakDemonAura, leakStatusParticles, playMobEffects } from './mob-effects';
import { drawRestraint } from './mob-restraint';
import { bodyAlpha, tintMob } from './mob-tint';
import type { MobSheet } from './mob-gallery';
import { createLabel, createShadow, cropImage, ensureTexture, loopFrame, placeShadow } from './scene-kit';
import type { SceneImage, SceneLabel } from './scene-kit';
import { effectTexture, elementTexture, particleTexture } from './texture-keys';
import type { WorldScene } from './world-scene';

export interface MobView {
  sprite: SceneImage;
  shadow: SceneImage;
  label: SceneLabel;
  /** Vòng khí dưới chân thủ lĩnh. */
  aura: SceneImage | null;
  /** Hơi băng đang phun của Giao Long. */
  breath: SceneImage | null;
  /** Khối băng, sao choáng hay tên ghim lúc đang bị giữ. */
  restraint: SceneImage | null;
  sheet: MobSheet | null;
  /** Đã có hình đủ động tác chưa; chưa thì đang đứng yên một khung. */
  hasOwnSheet: boolean;
  animation: MobAnimation;
  flashTimer: number;
  /** Vừa trúng đòn: khựng và rung tại chỗ thêm bấy nhiêu giây. */
  holdTimer: number;
  /** Phần máu đang hiện trên thanh, tụt dần theo máu thật. */
  shownHp: number;
  facing: number;
  x: number;
  y: number;
}
type AnimatedView = MobView & { sheet: MobSheet };

const LEADER_TINTS: Partial<Record<MobId, number>> = {
  son_tru: 0xffa050,
  truc_yeu: 0x9cf070,
  hac_bien: 0xc080ff,
  thach_linh: 0xff9a60,
  hong_ho: 0xff8ac8,
  khoi_loi: 0xffd070,
  am_binh: 0x7ff0d0,
  ngao_dao: 0x6ad8d0,
  diep_hau: 0xc090ff,
  giao_nhan_hau: 0x9fe8ff,
};
const DEFAULT_LEADER_TINT = 0xffb060;
export const leaderTint = (type: MobId, fallback = DEFAULT_LEADER_TINT) => LEADER_TINTS[type] ?? fallback;

const TRAINING_DUMMY: MobId = 'moc_nhan';
const LABEL_COLORS = { elite: '#ffb84d', dangerous: '#ff8a7a', normal: '#f0e8e0' };
/** Tên thủ lĩnh nói ngay có nên đánh không: đỏ là nó hơn cấp, vàng là ngang sức, xanh là đã dễ. */
const LEADER_LABEL_COLORS = { deadly: '#ff7a6a', even: '#ffd45a', easy: '#8cf0a0' };
const UNLIT_ELEMENT_TINT = 0x8a8a94;
const LABEL_SIZES: Record<Rank, number> = { 0: 7, 1: 8, 2: 9 };

function labelColor({ rank, level }: Mob, playerLevel: number) {
  if (rank === 2) return LEADER_LABEL_COLORS[levelThreat(playerLevel, level)];
  if (rank === 1) return LABEL_COLORS.elite;
  return LABEL_COLORS[level > playerLevel + 2 ? 'dangerous' : 'normal'];
}

export class MobViews {
  private views = new Map<number, MobView>();
  private readonly targetRing: SceneImage;
  /** Dấu ngũ hành cạnh tên con đang nhắm, sáng lên khi linh căn của người chơi khắc nó. */
  private readonly targetElement: SceneImage;
  constructor(private scene: WorldScene) {
    this.targetRing = scene.add
      .image(0, 0, effectTexture('runeCircle'), 0)
      .setDepth(18)
      .setTint(0xff6a5a)
      .setVisible(false);
    for (const element of Object.keys(ELEMENTS) as ElementId[]) {
      ensureTexture(scene, elementTexture(element), () => drawElementSign(element));
    }
    this.targetElement = scene.add.image(0, 0, elementTexture('kim')).setDepth(44).setVisible(false);
  }

  get(mobId: number) {
    return this.views.get(mobId);
  }
  clear() {
    for (const view of this.views.values()) {
      view.sprite.destroy();
      this.destroyParts(view);
    }
    this.views.clear();
  }
  /** Thôi quản lý một con quái nhưng giữ lại thân nó, để diễn cảnh ngã xuống. */
  release(mobId: number): MobView | undefined {
    const view = this.views.get(mobId);
    if (view) {
      this.views.delete(mobId);
      this.destroyParts(view);
    }
    return view;
  }
  private destroyParts({ shadow, aura, breath, restraint, label }: MobView) {
    for (const part of [shadow, aura, breath, restraint, label]) {
      part?.destroy();
    }
  }

  /** Xếp hàng vẽ trước hình các loại quái có trên bản đồ: con thường trước, rồi tinh anh, rồi thủ lĩnh. */
  preload(map: MapDef) {
    const types = mobTypesOn(map).filter(type => !isHeartDemon({ def: MOBS[type] }));
    const mayBeElite = (type: MobId) => !MOBS[type].boss && type !== TRAINING_DUMMY;
    for (const rank of [0, 1, 2] as const) {
      for (const type of types) {
        const mayHaveRank = rank === 0 || (mayBeElite(type) && (rank === 1 || !!LEADER_TINTS[type]));
        if (mayHaveRank) {
          this.scene.mobGallery.sheetFor(type as ArtMobId, rank);
        }
      }
    }
  }

  // ---------- Dựng hình ----------
  private create(mob: Mob): MobView {
    const { scene } = this;
    const { character } = scene.gameState;
    const isMirrored = isHeartDemon(mob);
    const view: MobView = {
      sheet: null,
      hasOwnSheet: isMirrored,
      sprite: scene.add
        .image(0, 0, particleTexture('dot'))
        .setDepth(mob.def.boss ? 19 : 20)
        .setVisible(isMirrored),
      shadow: createShadow(scene),
      aura: null,
      breath: null,
      restraint: null,
      label: createLabel(
        scene,
        mobName(mob.type, mob.rank),
        LABEL_SIZES[mob.rank],
        labelColor(mob, character.level),
      ).setDepth(44),
      animation: createMobAnimation(mob.state),
      flashTimer: 0,
      holdTimer: 0,
      shownHp: mob.hp / mob.stats.hp,
      facing: mob.face,
      x: 0,
      y: 0,
    };
    if (mob.rank === 2) {
      view.aura = scene.add
        .image(0, 0, scene.effects.textureOf('leaderAura'), 0)
        .setDepth(19)
        .setOrigin(0.5, 74 / 84)
        .setTint(leaderTint(mob.type));
    }
    if (mob.spawnTimer > 0.2) {
      this.announceSpawn(mob);
    }
    this.views.set(mob.id, view);
    return view;
  }
  private announceSpawn({ body, homeY, rank, type }: Mob) {
    const { effects, camera } = this.scene;
    const isLeader = rank === 2;
    effects.play('shockwave', body.x, homeY, {
      tint: isLeader ? DEFAULT_LEADER_TINT : 0xb8a8e8,
      scale: isLeader ? 1.1 : 0.5,
      depth: 17,
    });
    if (isLeader) {
      const tint = leaderTint(type);
      effects.play('lightBeam', body.x, homeY, { tint, duration: 1.2, fade: 'in', scale: 1.1, depth: 18 });
      camera.shake(0.35);
    }
  }
  /** Lấy hình cho một con: đủ động tác nếu đã vẽ xong, chưa thì tạm đứng yên một khung. */
  private assignSheet(view: MobView, mob: Mob) {
    const type = (mob.def.echoOf ?? mob.type) as ArtMobId;
    const isNear = Math.abs(view.x - this.scene.playerX) < this.scene.viewWidth;
    const { mobGallery } = this.scene;
    const ownSheet = mobGallery.sheetFor(type, mob.rank, isNear);
    view.hasOwnSheet = !!ownSheet;
    if (!ownSheet && (view.sheet || !isNear)) return;
    const sheet = ownSheet ?? mobGallery.stillFor(type, mob.rank);
    view.sheet = sheet;
    view.sprite
      .setTexture(sheet.key, 0)
      .setOrigin(sheet.anchorX / sheet.w, sheet.anchorY / sheet.h)
      .setVisible(true);
  }

  // ---------- Mỗi khung hình ----------
  update(dt: number) {
    const game = this.scene.gameState;
    const liveIds = new Set<number>();
    this.targetRing.setVisible(false);
    this.targetElement.setVisible(false);
    for (const mob of game.mobs) {
      if (!game.isMobActive(mob) || isInDisguise(mob)) continue;
      liveIds.add(mob.id);
      this.draw(mob, this.views.get(mob.id) ?? this.create(mob), dt);
    }
    for (const [id, view] of this.views) {
      if (!liveIds.has(id)) {
        view.sprite.destroy();
        this.destroyParts(view);
        this.views.delete(id);
      }
    }
  }
  private draw(mob: Mob, view: MobView, dt: number) {
    const { alpha } = this.scene.app;
    view.x = lerp(mob.prevX, mob.body.x, alpha);
    view.y = lerp(mob.prevY, mob.body.y, alpha);
    if (!view.hasOwnSheet) {
      this.assignSheet(view, mob);
    }
    if (!isHeartDemon(mob) && !view.sheet) {
      view.label.setVisible(false);
      return;
    }
    view.holdTimer = Math.max(0, view.holdTimer - dt);
    this.drawBody(mob, view, this.nextFrame(mob, view, view.holdTimer > 0 ? 0 : dt), dt);
    drawRestraint(this.scene, mob, view);
    leakStatusParticles(this.scene, mob, view, dt);
    view.aura
      ?.setPosition(view.x, view.y + (isFlying(mob) ? 14 : 2))
      .setScale(mob.body.w / 46 + 0.25)
      .setFrame(loopFrame(this.scene.clock, 0.0625, 16), false, false)
      .setAlpha(0.62 * spawnProgress(mob))
      .setVisible(!isDisguised(mob));
    playMobEffects(this.scene, mob, view, dt);
    this.drawStatus(mob, view, dt);
    if (mob.id === this.scene.gameState.targetId && !isDisguised(mob) && !isAtPeace(mob)) {
      this.placeTargetRing(mob, view);
      this.placeTargetElement(mob, view.label);
    }
  }
  private nextFrame(mob: Mob, view: MobView, dt: number): number {
    const { scene } = this;
    if (isHeartDemon(mob)) {
      if (!isAtPeace(mob)) {
        leakDemonAura(scene, view, dt);
      }
      return this.mirrorPlayer(mob, view, dt);
    }
    if (hasJustLanded(view.animation, mob)) {
      scene.spells.dust(view.x, view.y, mob.face, 1.1);
      if (mob.def.ai === 'leap') {
        scene.spells.dust(view.x, view.y, -mob.face, 1.1);
      }
    }
    return nextMobFrame(view.animation, mob, (view as AnimatedView).sheet.clips, dt);
  }
  /** Tâm ma mượn hình của chính người chơi. */
  private mirrorPlayer(mob: Mob, view: MobView, dt: number): number {
    const { wardrobe, gameState, clock } = this.scene;
    const { classId } = gameState.character;
    const [clip, time] = nextHeartDemonPose(view.animation, mob, clock, dt);
    const outfit = wardrobe.wear({ classId, robe: 0, weapon: 0, shadow: true }, true);
    const { key, isBorrowed } = wardrobe.textureFor(outfit, clip);
    const frame = isBorrowed ? 0 : heroFrameAt(classId, clip, time);
    if (view.sprite.texture.key !== key) {
      view.sprite
        .setTexture(key, frame)
        .setOrigin(HERO_FRAME.anchorX / HERO_FRAME.w, HERO_FRAME.anchorY / HERO_FRAME.h);
    }
    return frame;
  }
  private drawBody(mob: Mob, view: MobView, frame: number, dt: number) {
    const { x, y, sprite, animation } = view;
    const style = fightingStyle(mob);
    const isWindingUp = mob.state === 'wind';
    view.facing += (mob.face - view.facing) * Math.min(1, dt * (style === 'dragon' ? 9 : 20));
    if (Math.abs(mob.face - view.facing) < 0.12) {
      view.facing = mob.face;
    }
    // đang quay người thì hẹp lại, nhưng không bao giờ mỏng tới mức biến mất
    const turn = Math.abs(view.facing) < 0.3 ? 0.3 * Math.sign(view.facing || mob.face) : view.facing;
    // quái nổ phồng to dần trước khi nổ
    const swell = style === 'bomb' && isWindingUp ? 1 + animation.stateTime * 0.45 : 1;
    const shiver = Math.sin(this.scene.clock * 90) * (view.holdTimer > 0 ? 1.5 : 0);
    const tremble = isWindingUp ? Math.sin(this.scene.clock * 60) * (swell > 1 ? 1.6 : 0.7) : shiver;
    const appear = spawnProgress(mob);
    sprite
      .setPosition(x + tremble, y + 0.5)
      .setFrame(frame, false, false)
      .setScale(turn * swell, swell * (0.4 + 0.6 * appear))
      .setAlpha(appear * bodyAlpha(mob));
    view.flashTimer = Math.max(0, view.flashTimer - dt);
    const blinkSpeed = 18 + animation.stateTime * 60;
    const isBlinkingWhite = swell > 1 && Math.sin(animation.stateTime * blinkSpeed) > 0.3;
    tintMob(sprite, mob, view.flashTimer > 0 || isBlinkingWhite, this.scene.landscape.bodyTint);
    const shadowWidth = mob.body.w * (style === 'dragon' ? 2.1 : 1.5);
    placeShadow(view.shadow, this.scene.gameState.map.tiles, x, isFlying(mob) ? y - 6 : y, shadowWidth);
    this.sink(view, sunkFraction(animation, mob));
  }
  /** Chìm xuống nước: hạ cả hình xuống rồi cắt bỏ phần đã qua mặt nước. */
  private sink({ sprite, shadow, sheet }: MobView, fraction: number) {
    sprite.setVisible(fraction < 1);
    if (sheet && fraction > 0) {
      shadow.setVisible(false);
      const visibleHeight = Math.round(sheet.anchorY * (1 - fraction));
      cropImage(sprite, 0, 0, sheet.w, visibleHeight);
      sprite.y += sheet.anchorY - visibleHeight;
    } else if (sprite.isCropped) {
      sprite.setCrop();
    }
  }
  /** Tên, thanh máu và dấu chấm than trên đầu. Trùm và thủ lĩnh đang đánh có thanh máu lớn ở mép màn hình. */
  private drawStatus(mob: Mob, view: MobView, dt: number) {
    const { x, y } = view;
    const isLeader = mob.rank === 2;
    const isBoss = !!mob.def.boss;
    const height = mob.type === TRAINING_DUMMY ? 42 : mob.body.h + (isFlying(mob) ? 16 : 14) + (isLeader ? 7 : 0);
    const top = y - height;
    const hpRatio = Math.max(0, mob.hp / mob.stats.hp);
    view.shownHp = Math.max(hpRatio, view.shownHp - dt * 0.55);
    const isTarget = mob.id === this.scene.gameState.targetId;
    const isNoticed = (isTarget || mob.hp < mob.stats.hp || mob.rank > 0) && !isDisguised(mob);
    const hasBar = isNoticed && !isBoss && !(isLeader && mob.aggressive);
    view.label.setPosition(x, top - (hasBar ? 5 : 0)).setVisible(isNoticed && !isBoss);
    const color = labelColor(mob, this.scene.gameState.character.level);
    if (isLeader && view.label.style.color !== color) {
      view.label.setColor(color); // người chơi vừa lên cấp
    }
    if (hasBar) {
      this.drawHpBar(mob.rank, x, top, view.shownHp, hpRatio);
    }
    const hasOwnWarning = isBoss || mob.attackIndex === LEADER_MOVE;
    if (mob.state === 'wind' && !hasOwnWarning) {
      this.drawWarning(x, top, view.animation.stateTime);
    }
  }
  private drawHpBar(rank: Rank, x: number, top: number, shownHp: number, hpRatio: number) {
    const width = [26, 34, 46][rank];
    const height = rank === 2 ? 4 : 3;
    const left = x - width / 2;
    this.scene.overlay
      .fillStyle(rank ? 0x4a2c14 : 0x17131f, 0.95)
      .fillRect(left - 1, top - 4, width + 2, height + 2)
      .fillStyle(0xfff0c8)
      .fillRect(left, top - 3, width * shownHp, height)
      .fillStyle(rank ? 0xffa030 : 0xe04a4a)
      .fillRect(left, top - 3, width * hpRatio, height)
      .fillStyle(0xffffff, 0.35)
      .fillRect(left, top - 3, width * hpRatio, 1);
  }
  private drawWarning(x: number, top: number, stateTime: number) {
    const height = 7 * Math.min(1, stateTime / 0.12);
    this.scene.overlay
      .fillStyle(0x17131f, 0.9)
      .fillRect(x - 2.5, top - 22, 5, 14)
      .fillStyle(0xff5040)
      .fillRect(x - 1.5, top - 14 - height, 3, height)
      .fillRect(x - 1.5, top - 12, 3, 3);
  }
  private placeTargetRing(mob: Mob, { x, y }: MobView) {
    const { clock } = this.scene;
    this.targetRing
      .setVisible(true)
      .setPosition(x, (isFlying(mob) ? y + 6 : y) + 1)
      .setScale((mob.body.w + 20) / 114)
      .setFrame(loopFrame(clock, 0.06, 16), false, false)
      .setAlpha(0.8 + Math.sin(clock * 6) * 0.2);
  }
  /** Trùm không có tên trên đầu, dấu của nó nằm ở thanh máu lớn. */
  private placeTargetElement({ def }: Mob, label: SceneLabel) {
    if (!label.visible) return;
    const { clock, gameState } = this.scene;
    const isCountered = elementMultiplier(gameState.character.spiritRoot, def.element) > 1;
    this.targetElement
      .setVisible(true)
      .setTexture(elementTexture(def.element))
      .setPosition(label.x - label.displayWidth / 2 - 5, label.y - label.displayHeight / 2)
      .setTint(isCountered ? 0xffffff : UNLIT_ELEMENT_TINT)
      .setScale(isCountered ? 1.1 + Math.sin(clock * 5) * 0.1 : 0.85);
  }
}

/** Các loại quái có thể gặp trên bản đồ. Có Tả Sứ thì có cả những bóng hắn gọi ra. */
export function mobTypesOn(map: MapDef): MobId[] {
  const types = new Set<MobId>([
    ...map.spawns.map(spawn => spawn.mob),
    ...(map.rooms ?? []).flatMap(room => room.waves.flat().map(group => group.mob)),
  ]);
  if ([...types].some(type => MOBS[type].ai === 'envoy')) {
    for (const { echoOf } of Object.values<MobDef>(MOBS)) {
      if (echoOf) {
        types.add(echoOf);
      }
    }
  }
  return [...types];
}

/** Mới mọc lại thì to dần từ 0 tới 1. */
const spawnProgress = (mob: Mob) => (mob.spawnTimer > 0 ? 1 - mob.spawnTimer / 0.4 : 1);
