import { ACT_CODES, guardsByHiding } from '@ctl/shared';
import type { NetGame, RemotePlayer } from '@ctl/shared';
import { lerp } from '../art/drawing/math';
import { CLASS_EFFECTS } from '../effects/class-effects';
import { sparkleBoost } from '../effects/music-effects';
import { Actor } from './actor';
import { createLabel, createShadow, loopFrame, placeShadow } from './scene-kit';
import type { SceneImage, SceneLabel } from './scene-kit';
import { effectTexture, particleTexture } from './texture-keys';
import type { WorldScene } from './world-scene';

/** Hình của những người chơi khác trong cùng khu. */
interface RemotePlayerView {
  actor: Actor;
  label: SceneLabel;
  sword: SceneImage;
  bubble: SceneImage;
  shadow: SceneImage;
}
/** Đông hơn mức này thì chỉ hiện tên người ở gần và đồng đội cho đỡ rối. */
const CROWD_SIZE = 12;
/** Đông hơn mức này thì hiệu ứng chiêu của người khác rút gọn thành một vòng sóng. */
const FULL_EFFECTS_SIZE = 14;
const HIDDEN_ALPHA = 0.24;
const PARTY_COLOR = '#8dffa8';
const STRANGER_COLOR = '#dfe8ff';

/** Máu còn dưới ngần này phần trăm thì đứng gập người ôm vết thương. */
const WEAK_PERCENT = 25;

export class RemotePlayers {
  private views = new Map<number, RemotePlayerView>();
  constructor(private scene: WorldScene) {}

  clear() {
    for (const view of this.views.values()) {
      this.destroy(view);
    }
    this.views.clear();
  }
  private destroy(view: RemotePlayerView) {
    view.actor.destroy();
    view.label.destroy();
    view.sword.destroy();
    view.bubble.destroy();
    view.shadow.destroy();
  }
  private create(player: RemotePlayer): RemotePlayerView {
    const { scene } = this;
    const view = {
      actor: new Actor(scene, scene.wardrobe, player.classId, 27),
      label: createLabel(scene, player.name, 7, STRANGER_COLOR).setDepth(44),
      sword: scene.add.image(0, 0, particleTexture('flightSword')).setDepth(26).setVisible(false),
      bubble: scene.add.image(0, 0, effectTexture('spiritShield'), 0).setDepth(28).setVisible(false),
      shadow: createShadow(scene),
    };
    this.views.set(player.id, view);
    return view;
  }

  update(game: NetGame, dt: number) {
    for (const player of game.remotePlayers.values()) {
      this.draw(game, player, this.views.get(player.id) ?? this.create(player), dt);
    }
    for (const [id, view] of this.views) {
      if (!game.remotePlayers.has(id)) {
        this.destroy(view);
        this.views.delete(id);
      }
    }
  }
  private draw(game: NetGame, player: RemotePlayer, view: RemotePlayerView, dt: number) {
    const { actor, sword, bubble, shadow } = view;
    const { clock, app } = this.scene;
    const x = lerp(player.prevX, player.x, app.alpha);
    const y = lerp(player.prevY, player.y, app.alpha);
    const bodyY = y + (player.flying ? Math.sin(clock * 3 + player.id) * 1.8 : 0);
    const { classId, dead, dashing, flying, onGround, shielded, transformed, vx, vy } = player;
    const isConcealed = shielded && guardsByHiding(classId);
    const { form, guard } = CLASS_EFFECTS[classId];
    const aura = transformed ? form : shielded ? guard : undefined;
    this.scene.effects.prepareClass(classId);
    actor.dress({ classId, robe: player.robeTier, weapon: player.weaponTier });
    for (const act of player.acts) {
      this.playAct(player, view, act);
    }
    player.acts.length = 0;
    const weak = player.hp < WEAK_PERCENT;
    actor.update(x, bodyY, player.face, { dead, dashing, hurt: false, flying, onGround, vx, vy, calm: true, weak }, dt);
    actor.sprite.setAlpha(dead ? 0.7 : actor.isVanished(dashing) ? 0.08 : isConcealed ? HIDDEN_ALPHA : 1);
    actor.sprite.setTint(aura?.bodyTint ?? this.scene.landscape.bodyTint);
    placeShadow(shadow, game.map.tiles, x, y, 24);
    if (isConcealed) {
      shadow.setVisible(false);
    }
    sword
      .setVisible(flying)
      .setPosition(x, bodyY + 3)
      .setScale(player.face, 1);
    bubble
      .setVisible(!!aura?.bubble)
      .setTint(aura?.bubble ?? 0xffffff)
      .setPosition(x, y - 17)
      .setAlpha(0.6)
      .setFrame(loopFrame(clock, 0.075, 16), false, false);
    if (player.boosted) {
      sparkleBoost(this.scene.spells, x, bodyY, dt);
    }
    this.drawNameAndHp(game, player, view.label, x, y);
  }
  private drawNameAndHp(game: NetGame, player: RemotePlayer, label: SceneLabel, x: number, y: number) {
    const { playerX, playerY, overlay } = this.scene;
    const isPartyMember = !!player.partyId && player.partyId === game.partyId;
    const isNear = Math.abs(x - playerX) + Math.abs(y - playerY) < 130;
    label
      .setPosition(x, y - 41)
      .setVisible(isPartyMember || isNear || game.remotePlayers.size <= CROWD_SIZE)
      .setColor(isPartyMember ? PARTY_COLOR : STRANGER_COLOR);
    if (isPartyMember || player.hp < 100) {
      overlay
        .fillStyle(0x17131f, 0.9)
        .fillRect(x - 11, y - 41, 22, 4)
        .fillStyle(isPartyMember ? 0x5fe07f : 0x9ab8e0)
        .fillRect(x - 10, y - 40, 20 * Math.max(0, player.hp / 100), 2);
    }
  }
  private playAct(player: RemotePlayer, { actor }: RemotePlayerView, { code, value }: RemotePlayer['acts'][number]) {
    const { effects, spells } = this.scene;
    const { x, y, face, classId, onGround } = player;
    const hasFullEffects = this.views.size < FULL_EFFECTS_SIZE;
    switch (code) {
      case ACT_CODES.swing:
        actor.swing(value);
        if (hasFullEffects) {
          CLASS_EFFECTS[classId].swing(spells, {
            combo: value,
            origin: player,
            follow: () => player,
            face,
            isMine: false,
            onGround,
          });
        }
        break;
      case ACT_CODES.cast:
        actor.cast(value);
        if (hasFullEffects) {
          spells.cast(classId, value, () => player, face, 0.6);
        } else {
          spells.wave(x, y, 30, CLASS_EFFECTS[classId].color);
        }
        break;
      case ACT_CODES.airjump:
        actor.flip();
        effects.play('shockwave', x, y, { tint: 0xcfefff, scale: 0.4, duration: 0.34, depth: 26 });
        break;
    }
  }
}
