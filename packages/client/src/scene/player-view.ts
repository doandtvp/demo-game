/** Hình của chính người chơi, kèm phi kiếm, hộ thể, vòng tọa thiền và bụi dưới chân. */
import { isHidden, isSittingInPeace } from '@ctl/shared';
import * as Phaser from 'phaser';
import { smooth } from '../art/drawing/math';
import type { Point } from '../art/drawing/math';
import { effectAnimation } from '../art/effects/effect-library';
import type { EffectId } from '../art/effects/effect-library';
import { CLASS_EFFECTS } from '../effects/class-effects';
import type { Aura } from '../effects/class-effects';
import { CLASS_FOOTSTEPS } from '../effects/class-marks';
import { parseHexColor, SKY } from '../effects/colors';
import { showRevival } from '../effects/milestones';
import { sparkleBoost } from '../effects/music-effects';
import { Actor } from './actor';
import { HeldItem } from './held-item';
import { isInDisguise } from './illusion-views';
import { createShadow, leaveGhost, loopFrame, placeShadow, randomAngle } from './scene-kit';
import type { SceneImage } from './scene-kit';
import { effectTexture, particleTexture } from './texture-keys';
import type { WorldScene } from './world-scene';

const ORBITER_COUNT = 6;
/** Thứ sau ra trễ hơn thứ trước bấy nhiêu phần của cả đợt. */
const ORBITER_STAGGER = 0.11;
/** Khoảng cách giữa hai viên đếm Huyết Khí, Tiễn Ý. */
const CHARGE_SPACING = 5;
const MEDITATION_COLOR = 0xa8f0d0;
/** Tượng sắp vỡ thì rung trong chừng này giây cuối. */
const STATUE_TREMBLES = 0.7;
const AFTERIMAGE_TINT = 0x8ae0ff;
const HIDDEN_ALPHA = 0.5;
/** Máu còn dưới mức này thì đứng gập người ôm vết thương. */
const WEAK_SHARE = 0.25;
/** Trùm ở trong tầm này thì nắm chặt vũ khí. */
const BOSS_ALERT_DISTANCE = 420;

export class PlayerView {
  readonly actor: Actor;
  private readonly heldItem: HeldItem;
  private readonly shadow: SceneImage;
  private readonly flyingSword: SceneImage;
  private readonly shieldBubble: SceneImage;
  private readonly statue: SceneImage;
  private readonly meditationRune: SceneImage;
  /** Kiếm, đá, mảnh vàng hay lũ quỷ bay quanh người lúc hộ thân, hóa thân. */
  private readonly orbiters: SceneImage[] = [];
  /** Chúng đã tỏa ra tới đâu, từ 0 tới 1. */
  private orbitSpread = 0;
  /** Hình đang khoác; hết giờ vẫn giữ để thu về cho hết. */
  private aura: Aura | undefined;
  private trailTimer = 0;
  /** Đang nằm gục; đứng dậy được thì diễn cảnh hồi sinh. */
  private isFallen = false;
  constructor(private scene: WorldScene) {
    const { add } = scene;
    this.actor = new Actor(scene, scene.wardrobe, 'kiem', 30);
    this.heldItem = new HeldItem(scene);
    this.shadow = createShadow(scene);
    this.flyingSword = add.image(0, 0, particleTexture('flightSword')).setDepth(29).setVisible(false);
    this.shieldBubble = add.image(0, 0, effectTexture('spiritShield'), 0).setDepth(32).setVisible(false);
    this.statue = add.image(0, 0, particleTexture('dot')).setDepth(26.5).setVisible(false);
    this.meditationRune = add.image(0, 0, effectTexture('runeCircle'), 0).setDepth(9.5).setVisible(false);
    for (let i = 0; i < ORBITER_COUNT; i++) {
      this.orbiters.push(add.image(0, 0, effectTexture('orbitingSword'), 0).setDepth(31).setVisible(false));
    }
  }

  /** Vừa dựng hộ thân hay hóa thân: cho mọi thứ tỏa ra lại từ đầu. */
  restartOrbit() {
    this.orbitSpread = 0;
  }
  private get classEffects() {
    return CLASS_EFFECTS[this.scene.gameState.character.classId];
  }
  leaveAfterimage() {
    if (!this.actor.isDressed) return;
    leaveGhost(this.scene, this.actor.sprite, { tint: AFTERIMAGE_TINT, depth: 28, alpha: 0.5, duration: 300 });
  }
  leaveAfterimages(count: number, interval: number) {
    for (let i = 0; i < count; i++) {
      this.scene.time.delayedCall(i * interval, () => this.leaveAfterimage());
    }
  }

  update(dt: number) {
    const { playerX: x, playerY: y, clock } = this.scene;
    const { motion, map } = this.scene.gameState;
    const bodyY = y + (motion.flying ? Math.sin(clock * 3) * 1.8 : 0);
    const wasSeated = this.actor.isSeated;
    this.updateActor(x, bodyY, dt);
    this.tintActor();
    this.noticeRevival();
    placeShadow(this.shadow, map.tiles, x, y, 26);
    if (isHidden(this.scene.gameState)) {
      this.shadow.setVisible(false);
    }
    this.flyingSword
      .setVisible(motion.flying)
      .setPosition(x, bodyY + 3)
      .setScale(motion.face, 1)
      .setRotation(motion.vy * 0.0014 * motion.face);
    this.trailTimer -= dt;
    if (this.trailTimer <= 0) {
      this.trailTimer = this.leaveTrail(x, y, bodyY);
    }
    this.updateMeditation(x, y, wasSeated);
    this.updateAura(x, y, dt);
    if (this.scene.gameState.boostTimer > 0) {
      sparkleBoost(this.scene.spells, x, bodyY, dt);
    }
    this.drawCharge(x, bodyY);
    this.heldItem.update(x, bodyY);
  }
  /** Huyết Khí, Tiễn Ý đã tích: mỗi điểm một viên nhỏ dưới chân, chỗ mắt đang nhìn lúc đánh. */
  private drawCharge(x: number, y: number) {
    const { charge, classDef } = this.scene.gameState;
    if (!classDef.charge || charge <= 0) return;
    const { overlay, clock } = this.scene;
    const { max } = classDef.charge;
    const isFull = charge >= max;
    const left = x - max * CHARGE_SPACING * 0.5;
    for (let i = 0; i < max; i++) {
      const isLit = i < charge;
      const isFlashing = isFull && Math.sin(clock * 12 - i) > 0.4;
      overlay
        .fillStyle(0x17131f, 0.9)
        .fillRect(left + i * CHARGE_SPACING, y + 4, 4, 4)
        .fillStyle(isFlashing ? 0xffffff : isLit ? parseHexColor(classDef.color) : 0x4a4454, 1)
        .fillRect(left + i * CHARGE_SPACING + 1, y + 5, 2, 2);
    }
  }
  private noticeRevival() {
    const isFallen = this.scene.gameState.deadTimer > 0;
    if (this.isFallen && !isFallen) {
      showRevival(this.scene.spells, this.scene.followPlayer);
    }
    this.isFallen = isFallen;
  }
  /** Nhát chém vừa trúng ai đó. */
  feelImpact(seconds: number) {
    this.actor.holdForImpact(seconds);
  }
  private updateActor(x: number, y: number, dt: number) {
    const game = this.scene.gameState;
    const { motion, character, tribulation } = game;
    const { equipment, classId } = character;
    const look = { classId, robe: equipment.ao?.tier ?? 0, weapon: equipment.vu_khi?.tier ?? 0 };
    this.scene.effects.prepareClass(classId);
    this.actor.dress(look, true);
    this.actor.update(
      x,
      y,
      motion.face,
      {
        dead: game.deadTimer > 0 || (!!tribulation?.endTimer && !tribulation.won),
        dashing: motion.dashTimer > 0,
        hurt: game.hurtTimer > 0.06 && game.deadTimer <= 0,
        flying: motion.flying,
        onGround: motion.onGround,
        vx: motion.vx,
        vy: motion.vy,
        calm: game.combatTimer <= 0 && !this.scene.app.ui.isBlocking,
        seated: isSittingInPeace(game),
        alert: game.combatTimer > 0 || this.seesBoss(x, y),
        weak: character.hp < game.stats.hp * WEAK_SHARE,
      },
      dt,
    );
  }
  /** Trùm đang giấu mình thì không tính, kẻo nhìn dáng người là biết. */
  private seesBoss(x: number, y: number) {
    const game = this.scene.gameState;
    return game.mobs.some(
      mob =>
        mob.def.boss &&
        game.isMobActive(mob) &&
        !isInDisguise(mob) &&
        Math.hypot(mob.body.x - x, mob.body.y - y) < BOSS_ALERT_DISTANCE,
    );
  }
  /** Nhấp nháy khi vừa đứng dậy, đỏ khi trúng đòn, xám tím khi bị làm chậm, mờ khi ẩn thân, gần như mất khi thuấn di. */
  private tintActor() {
    const game = this.scene.gameState;
    const { motion, tribulation } = game;
    const { sprite } = this.actor;
    const isDashing = motion.dashTimer > 0;
    const isBlinking =
      game.invulnerableTimer > 0 && game.hurtTimer <= 0 && !isDashing && game.deadTimer <= 0 && !tribulation?.endTimer;
    if (isBlinking) {
      sprite.setAlpha(Math.sin(this.scene.clock * 40) > 0 ? 0.55 : 1);
    } else {
      sprite.setAlpha(this.actor.isVanished(isDashing) ? 0.08 : isHidden(game) ? HIDDEN_ALPHA : 1);
    }
    const { FILL, MULTIPLY } = Phaser.TintModes;
    const { bodyTint } = this.currentAura?.look ?? {};
    if (game.hurtTimer > 0.21) {
      sprite.setTint(0xffe0e0).setTintMode(FILL);
    } else if (game.hurtTimer > 0.08) {
      sprite.setTint(0xffa8a8).setTintMode(MULTIPLY);
    } else if (game.slowTimer > 0) {
      sprite.setTint(0xd0c0e4).setTintMode(MULTIPLY);
    } else if (isHidden(game)) {
      sprite.setTint(0xc0a8ff).setTintMode(MULTIPLY);
    } else if (bodyTint) {
      sprite.setTint(bodyTint).setTintMode(MULTIPLY);
    } else {
      sprite.setTint(this.scene.landscape.bodyTint).setTintMode(MULTIPLY);
    }
  }
  /** Vệt sáng khi bay, khói bóng khi ẩn thân, bụi khi chạy, linh khí tụ về khi tọa thiền. Trả về số giây tới lần kế tiếp. */
  private leaveTrail(x: number, y: number, bodyY: number): number {
    const { effects, spells } = this.scene;
    const { motion } = this.scene.gameState;
    if (motion.flying) {
      effects.sprite('glow', x - motion.face * 20, bodyY + 4, {
        tint: SKY,
        additive: true,
        scale: 0.2,
        endScale: 0.2,
        vx: -motion.face * 30,
        duration: 0.6,
        depth: 28,
        alpha: 0.55,
      });
      return 0.03;
    }
    if (isHidden(this.scene.gameState)) {
      effects.sprite('dot', x + (Math.random() - 0.5) * 18, y - Math.random() * 22, {
        tint: 0x6a48b8,
        vx: -motion.face * 14,
        vy: -18,
        duration: 0.6,
        scale: 0.7,
        alpha: 0.7,
        depth: 28,
      });
      return 0.06;
    }
    if (this.actor.clip === 'run' && motion.onGround) {
      CLASS_FOOTSTEPS[this.scene.gameState.character.classId](spells, x, y, motion.face);
      return 0.17;
    }
    if (this.actor.isSeated) {
      const angle = randomAngle();
      effects.sprite('spark', x + Math.cos(angle) * 34, y - 16 + Math.sin(angle) * 26, {
        tint: MEDITATION_COLOR,
        additive: true,
        vx: -Math.cos(angle) * 30,
        vy: -Math.sin(angle) * 22,
        duration: 1.1,
        fade: 'in',
      });
      return 0.16;
    }
    return 0.05;
  }
  private updateMeditation(x: number, y: number, wasSeated: boolean) {
    const { clock, spells } = this.scene;
    const { isSeated } = this.actor;
    if (isSeated && !wasSeated) {
      spells.wave(x, y, 34, MEDITATION_COLOR, 0.7);
    }
    this.meditationRune
      .setVisible(isSeated)
      .setPosition(x, y)
      .setTint(0x8fe8c0)
      .setScale(0.5)
      .setAlpha(0.5 + Math.sin(clock * 2) * 0.15)
      .setFrame(loopFrame(clock, 0.11, 16), false, false);
  }
  /** Hóa thân che lên hộ thân; ẩn thân thì phái không khai hình nào nên không vẽ gì. */
  private get currentAura(): { look: Aura; timeLeft: number } | null {
    const { formTimer, shieldTimer } = this.scene.gameState;
    const { form, guard } = this.classEffects;
    if (form && formTimer > 0) return { look: form, timeLeft: formTimer };
    return guard && shieldTimer > 0 ? { look: guard, timeLeft: shieldTimer } : null;
  }
  /** Đang hộ thân mà trúng đòn: thứ đang che trước mặt tóe hoa lửa. */
  sparkAura() {
    if (!this.currentAura) return;
    const guard = this.orbiters.find(({ visible, depth }) => visible && depth > 30);
    if (!guard) return;
    const { effects } = this.scene;
    effects.play('hit', guard.x, guard.y, { tint: 0xfff0c0, scale: 0.7, depth: 42 });
    effects.burst('spark', guard.x, guard.y, 12, 190, { tint: 0xffd880, additive: true, gravity: 320, duration: 0.45 });
  }
  private wearAura(look: Aura) {
    this.aura = look;
    this.orbitSpread = 0;
    this.shieldBubble.setTint(look.bubble ?? 0xffffff);
    for (const orbiter of this.orbiters) {
      orbiter.setTexture(this.scene.effects.textureOf(look.orbiter), 0);
    }
  }
  private updateAura(x: number, y: number, dt: number) {
    const { clock } = this.scene;
    const current = this.currentAura;
    if (current && current.look !== this.aura) {
      this.wearAura(current.look);
    }
    this.orbitSpread = current ? Math.min(1, this.orbitSpread + dt * 1.6) : Math.max(0, this.orbitSpread - dt * 4);
    this.shieldBubble
      .setVisible(!!current?.look.bubble)
      .setPosition(x, y - 17)
      .setFrame(loopFrame(clock, 0.075, 16), false, false)
      .setAlpha(Math.min(1, current?.timeLeft ?? 0) * this.orbitSpread * (0.7 + Math.sin(clock * 5) * 0.12));
    this.drawStatue(current?.look.statue, x, y, current?.timeLeft ?? 0);
    this.orbiters.forEach((orbiter, i) => {
      orbiter.setVisible(this.orbitSpread > 0.02);
      if (orbiter.visible) {
        const share = (this.orbitSpread - i * ORBITER_STAGGER) / (1 - (ORBITER_COUNT - 1) * ORBITER_STAGGER);
        this.placeOrbiter(orbiter, smooth(share), clock * 3.4 + i * 1.047, { x, y }, dt);
      }
    });
  }
  /** Tượng dâng lên từ đất, rạn thêm theo số đòn đã chịu, sắp hết giờ thì rung bần bật. */
  private drawStatue(effect: EffectId | undefined, x: number, y: number, timeLeft: number) {
    this.statue.setVisible(!!effect);
    if (!effect) return;
    const { effects, gameState, clock } = this.scene;
    const { originX, originY, frameCount } = effectAnimation(effect);
    const endured = Math.min(1, (gameState.absorbedDamage / gameState.stats.hp) * 2);
    const tremble = timeLeft < STATUE_TREMBLES ? Math.sin(clock * 90) * 1.4 : 0;
    const rise = smooth(this.orbitSpread);
    this.statue
      .setTexture(effects.textureOf(effect), Math.min(frameCount - 1, Math.floor(endured * frameCount)))
      .setOrigin(originX, originY)
      .setPosition(x + tremble, y + 4 + (1 - rise) * 24)
      .setAlpha(rise * (0.72 + Math.sin(clock * 3) * 0.06));
  }
  /** Bay quanh người theo hình bầu dục, nửa vòng trước che người, nửa vòng sau bị người che. */
  private placeOrbiter(orbiter: SceneImage, spread: number, angle: number, { x, y }: Point, dt: number) {
    const radius = 30 + (1 - spread) * 46;
    const isInFront = Math.sin(angle) > 0;
    orbiter
      .setPosition(x + Math.cos(angle) * radius, y - 18 + Math.sin(angle) * radius * 0.3 - (1 - spread) * 30)
      .setDepth(isInFront ? 33 : 27)
      .setAlpha(spread * (isInFront ? 1 : 0.65))
      .setScale(isInFront ? 1 : 0.85)
      .setRotation(Math.cos(angle) * 0.3);
    if (isInFront && Math.random() < 6 * dt) {
      const tint = this.aura?.spark ?? SKY;
      this.scene.effects.sprite('spark', orbiter.x, orbiter.y + 10, { tint, additive: true, vy: 16, duration: 0.35 });
    }
  }
}
