/** Hình của chính người chơi, kèm phi kiếm, hộ thể, vòng tọa thiền và bụi dưới chân. */
import * as Phaser from 'phaser';
import { SKY } from '../effects/colors';
import { Actor } from './actor';
import { createShadow, leaveGhost, loopFrame, placeShadow, randomAngle } from './scene-kit';
import type { SceneImage } from './scene-kit';
import { effectTexture, particleTexture } from './texture-keys';
import type { WorldScene } from './world-scene';

const ORBIT_SWORD_COUNT = 6;
const MEDITATION_COLOR = 0xa8f0d0;
const AFTERIMAGE_TINT = 0x8ae0ff;

export class PlayerView {
  readonly actor: Actor;
  private readonly shadow: SceneImage;
  private readonly flyingSword: SceneImage;
  private readonly shieldBubble: SceneImage;
  private readonly meditationRune: SceneImage;
  private readonly orbitSwords: SceneImage[] = [];
  /** Kiếm hộ thể đã tỏa ra tới đâu, từ 0 tới 1. */
  private orbitSpread = 0;
  private trailTimer = 0;
  constructor(private scene: WorldScene) {
    const { add } = scene;
    this.actor = new Actor(scene, scene.wardrobe, 'kiem', 30);
    this.shadow = createShadow(scene);
    this.flyingSword = add.image(0, 0, particleTexture('flightSword')).setDepth(29).setVisible(false);
    this.shieldBubble = add.image(0, 0, effectTexture('spiritShield'), 0).setDepth(32).setVisible(false);
    this.meditationRune = add.image(0, 0, effectTexture('runeCircle'), 0).setDepth(9.5).setVisible(false);
    for (let i = 0; i < ORBIT_SWORD_COUNT; i++) {
      this.orbitSwords.push(add.image(0, 0, effectTexture('orbitingSword'), 0).setDepth(31).setVisible(false));
    }
  }

  /** Vừa dựng hộ thể: cho kiếm tỏa ra lại từ đầu. */
  restartOrbit() {
    this.orbitSpread = 0;
  }
  leaveAfterimage() {
    if (!this.actor.texture) return;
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
    placeShadow(this.shadow, map.tiles, x, y, 26);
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
    this.updateShield(x, y, dt);
  }
  private updateActor(x: number, y: number, dt: number) {
    const game = this.scene.gameState;
    const { motion, character, tribulation } = game;
    const { equipment, classId } = character;
    const look = { classId, robe: equipment.ao?.tier ?? 0, weapon: equipment.vu_khi?.tier ?? 0 };
    this.actor.dress(look, !this.actor.texture);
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
      },
      dt,
    );
  }
  /** Nhấp nháy khi vừa đứng dậy, đỏ khi trúng đòn, xám tím khi bị làm chậm, gần như tàng hình khi thuấn di. */
  private tintActor() {
    const game = this.scene.gameState;
    const { motion, tribulation } = game;
    const { sprite, clip } = this.actor;
    const isDashing = motion.dashTimer > 0;
    const isBlinking =
      game.invulnerableTimer > 0 && game.hurtTimer <= 0 && !isDashing && game.deadTimer <= 0 && !tribulation?.endTimer;
    if (isBlinking) {
      sprite.setAlpha(Math.sin(this.scene.clock * 40) > 0 ? 0.55 : 1);
    } else {
      const isTeleporting = game.character.classId === 'phap' && clip === 'cast4' && isDashing;
      sprite.setAlpha(isTeleporting ? 0.08 : 1);
    }
    const { FILL, MULTIPLY } = Phaser.TintModes;
    if (game.hurtTimer > 0.21) {
      sprite.setTint(0xffe0e0).setTintMode(FILL);
    } else if (game.hurtTimer > 0.08) {
      sprite.setTint(0xffa8a8).setTintMode(MULTIPLY);
    } else if (game.slowTimer > 0) {
      sprite.setTint(0xd0c0e4).setTintMode(MULTIPLY);
    } else {
      sprite.clearTint().setTintMode(MULTIPLY);
    }
  }
  /** Vệt sáng khi bay, bụi khi chạy, linh khí tụ về khi tọa thiền. Trả về số giây tới lần kế tiếp. */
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
    if (this.actor.clip === 'run' && motion.onGround) {
      spells.dust(x - motion.face * 6, y, -motion.face, 0.62);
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
  private updateShield(x: number, y: number, dt: number) {
    const { clock } = this.scene;
    const { shieldTimer } = this.scene.gameState;
    const isShielded = shieldTimer > 0;
    this.orbitSpread = isShielded ? Math.min(1, this.orbitSpread + dt * 2.4) : Math.max(0, this.orbitSpread - dt * 4);
    this.shieldBubble
      .setVisible(isShielded)
      .setPosition(x, y - 17)
      .setFrame(loopFrame(clock, 0.075, 16), false, false)
      .setAlpha(Math.min(1, shieldTimer) * this.orbitSpread * (0.7 + Math.sin(clock * 5) * 0.12));
    this.orbitSwords.forEach((sword, i) => {
      sword.setVisible(this.orbitSpread > 0.02);
      if (sword.visible) {
        this.placeOrbitSword(sword, clock * 3.4 + i * 1.047, x, y, dt);
      }
    });
  }
  /** Kiếm bay quanh người theo hình bầu dục, nửa vòng trước che người, nửa vòng sau bị người che. */
  private placeOrbitSword(sword: SceneImage, angle: number, x: number, y: number, dt: number) {
    const spread = this.orbitSpread;
    const radius = 27 + (1 - spread) * 46;
    const isInFront = Math.sin(angle) > 0;
    sword
      .setPosition(x + Math.cos(angle) * radius, y - 16 + Math.sin(angle) * radius * 0.3 - (1 - spread) * 30)
      .setDepth(isInFront ? 33 : 27)
      .setAlpha(spread * (isInFront ? 1 : 0.65))
      .setScale(isInFront ? 1 : 0.85)
      .setRotation(Math.cos(angle) * 0.3);
    if (isInFront && Math.random() < 6 * dt) {
      this.scene.effects.sprite('spark', sword.x, sword.y + 10, { tint: SKY, additive: true, vy: 16, duration: 0.35 });
    }
  }
}
