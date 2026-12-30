import {
  MAPS,
  nearestInteractable,
  npcInfo,
  portalLockReason,
  propState,
  SMITHS,
  talkTo,
  TILE,
  visibleNpcs,
} from '@ctl/shared';
import type { MapDef, NpcId, Prop, PropKind } from '@ctl/shared';
import { greetsVisitors, NPC_FRAME, NPC_GREETING, npcArtKey, npcStill } from '../art/characters/npcs/npc-atlas';
import type { PropSpriteName } from '../art/environment/prop-sprites';
import { GOLD } from '../effects/colors';
import { PRIORITY } from './bakery';
import { createLabel, ensureAtlasTexture, randomAngle, tileCenterX } from './scene-kit';
import type { SceneImage, SceneLabel } from './scene-kit';
import { effectTexture, particleTexture, propTexture } from './texture-keys';
import { TextureOrders } from './texture-orders';
import type { WorldScene } from './world-scene';

/** Những thứ đứng yên trên bản đồ: cổng, vật tương tác và nhân vật trong truyện. */
type Portal = MapDef['portals'][number];
interface PortalView {
  sprite: SceneImage;
  label: SceneLabel;
  portal: Portal;
  time: number;
}
interface PropView {
  prop: Prop;
  sprite: SceneImage;
  glow: SceneImage;
  label: SceneLabel;
}
interface NpcView {
  id: NpcId;
  /** Đã có hình cử động chưa, chưa thì đang đứng yên một khung. */
  isAnimated: boolean;
  sprite: SceneImage;
  mark: SceneImage;
  label: SceneLabel;
  x: number;
  y: number;
  phase: number;
  /** Có đoạn chào khách không, và đã chào được bao nhiêu giây. */
  canGreet: boolean;
  greeting: number;
}
const PORTAL_FRAMES = 20;
const PORTAL_SECONDS = 1.8;
/** Vật có lửa để soi: đang sáng thì quầng sáng to và chập chờn. */
const LAMP_GLOW_SCALES: Partial<Record<PropKind, number>> = { lamp: 2.4, lure_lamp: 3, beacon: 5 };
/** Vật tự nó tỏa sáng, chẳng cần ai động vào. */
const SHINING_SCALES: Partial<Record<PropKind, number>> = {
  vent: 2,
  giant_clam: 3,
  sky_shard: 3.2,
  glowing_child: 1.8,
};
/** Độ cao của ngọn lửa hay lòng đèn so với chân vật. */
const GLOW_HEIGHTS: Partial<Record<PropKind, number>> = {
  lure_lamp: 31,
  beacon: 37,
  furnace: 11,
  vent: 34,
  giant_clam: 32,
  sky_shard: 54,
};
/** Vật cao quá đầu người thì tên phải treo cao hơn. */
const LABEL_HEIGHTS: Partial<Record<PropKind, number>> = {
  lure_lamp: 50,
  beacon: 70,
  giant_clam: 84,
  sky_shard: 110,
};
const FLAME_BAR_WIDTH = 48;
/** Khách tới gần chừng này thì người trong truyện dừng tay chào. */
const GREETING_REACH = 44;
export class MapObjects {
  private portals: PortalView[] = [];
  private props: PropView[] = [];
  private npcs: NpcView[] = [];
  /** Danh sách nhân vật đang dựng, để biết khi nào phải dựng lại. */
  private npcSignature = '';
  private orders: TextureOrders;
  constructor(private scene: WorldScene) {
    this.orders = new TextureOrders(scene, scene.bakery);
  }

  build(map: MapDef) {
    for (const { sprite, glow, label } of this.props) {
      sprite.destroy();
      glow.destroy();
      label.destroy();
    }
    for (const { sprite, label } of this.portals) {
      sprite.destroy();
      label.destroy();
    }
    this.npcSignature = '';
    this.portals = map.portals.map(portal => this.createPortal(portal));
    this.props = map.props.map(prop => this.createProp(prop));
  }
  private createPortal(portal: Portal): PortalView {
    const x = tileCenterX(portal.x);
    const y = portal.y * TILE;
    return {
      portal,
      time: Math.random() * 2,
      sprite: this.scene.add.image(x, y - 25, effectTexture('portal'), 0).setDepth(5),
      label: createLabel(this.scene, portal.name ?? MAPS[portal.to].name, 7, '#cfeaff')
        .setPosition(x, y - 58)
        .setDepth(44),
    };
  }
  private createProp(prop: Prop): PropView {
    const { add } = this.scene;
    const x = tileCenterX(prop.x);
    const y = prop.y * TILE;
    const isHanging = prop.kind === 'bell' || prop.kind === 'ring';
    return {
      prop,
      sprite: add
        .image(x, isHanging ? y - 16 : y + 1, propTexture('stele'))
        .setOrigin(0.5, isHanging ? 0.5 : 1)
        .setDepth(prop.kind === 'ring' ? 32 : 10),
      glow: add
        .image(x, y - (GLOW_HEIGHTS[prop.kind] ?? 14), particleTexture('glowGold'))
        .setDepth(9)
        .setBlendMode('ADD'),
      label: createLabel(this.scene, prop.name, 7, '#ffe9b8')
        .setPosition(x, y - (LABEL_HEIGHTS[prop.kind] ?? 42))
        .setDepth(44),
    };
  }

  /** Nhân vật đến và đi theo mạch truyện nên phải so lại mỗi khung hình. */
  syncNpcs() {
    const { character, map } = this.scene.gameState;
    const npcs = visibleNpcs(character, map);
    const signature = map.id + npcs.map(npc => npc.id + npc.x).join();
    if (signature === this.npcSignature) return;
    this.npcSignature = signature;
    this.orders.cancelAll();
    for (const { sprite, mark, label } of this.npcs) {
      sprite.destroy();
      mark.destroy();
      label.destroy();
    }
    this.npcs = npcs.map((npc, i): NpcView => {
      const x = tileCenterX(npc.x);
      const y = npc.y * TILE;
      const artKey = npcArtKey(npc.id, character.classId);
      const texture = ensureAtlasTexture(this.scene, `npc_${artKey}_still`, npcStill(artKey));
      return {
        id: npc.id,
        isAnimated: false,
        x,
        y,
        phase: i * 1.3,
        canGreet: greetsVisitors(artKey),
        greeting: 0,
        sprite: this.scene.add
          .image(x, y, texture, 0)
          .setOrigin(NPC_FRAME.anchorX / NPC_FRAME.w, NPC_FRAME.anchorY / NPC_FRAME.h)
          .setDepth(12),
        mark: this.scene.add.image(x, y - 54, particleTexture('questMark')).setDepth(46),
        label: createLabel(this.scene, npcInfo(npc.id, character.classId).name, 7.5, '#bff5c8')
          .setPosition(x, y - 43)
          .setDepth(44),
      };
    });
    npcs.forEach((npc, i) => {
      const view = this.npcs[i];
      const artKey = npcArtKey(npc.id, character.classId);
      const key = 'npc_' + artKey;
      this.orders.request(key, { kind: 'npc', id: artKey }, PRIORITY.nearby, () => {
        view.sprite.setTexture(key, 0);
        view.isAnimated = true;
      });
    });
  }
  npcAt(x: number, y: number) {
    return this.npcs.find(npc => Math.abs(npc.x - x) < 16 && y < npc.y + 6 && y > npc.y - 54);
  }

  update(dt: number) {
    const nearest = nearestInteractable(this.scene.gameState);
    const nearestPropId = nearest?.kind === 'prop' ? nearest.prop.id : '';
    for (const view of this.props) {
      this.updateProp(view, view.prop.id === nearestPropId, dt);
    }
    for (const view of this.portals) {
      this.updatePortal(view, dt);
    }
    for (const view of this.npcs) {
      this.updateNpc(view, dt);
    }
  }
  private updateProp({ prop, sprite, glow, label }: PropView, isNearest: boolean, dt: number) {
    const { clock, effects } = this.scene;
    const state = propState(this.scene.gameState, prop);
    const isHidden = (prop.kind === 'ring' && state === 'off') || (prop.kind === 'jade' && state !== 'on');
    sprite.setTexture(propTexture(propSprite(prop, state))).setVisible(!isHidden);
    animateProp(sprite, prop, state, clock);

    const lampGlowScale = LAMP_GLOW_SCALES[prop.kind];
    // linh đăng chưa thắp vẫn tỏa sáng để gọi người tới
    const isBurning = !!lampGlowScale && (state === 'done' || (state === 'on' && prop.kind === 'lamp'));
    const shiningScale = SHINING_SCALES[prop.kind];
    const isLit = (state === 'on' && prop.kind !== 'board') || isBurning || !!shiningScale;
    const pulse = Math.sin(clock * 3);
    const flicker = isBurning ? Math.sin(clock * 17 + prop.x) * 0.05 : 0;
    glow
      .setVisible(isLit)
      .setAlpha(prop.kind === 'herb' ? 0.24 + pulse * 0.1 : 0.45 + pulse * 0.2 + flicker)
      .setScale(isBurning ? lampGlowScale : (shiningScale ?? (prop.kind === 'ring' ? 1.1 : 0.9)));
    if (isLit && !isBurning && Math.random() < dt * 2.4) {
      effects.sprite('spark', sprite.x + (Math.random() - 0.5) * 20, prop.y * TILE - 6 - Math.random() * 10, {
        tint: GOLD,
        additive: true,
        vy: -18,
        duration: 0.9,
        fade: 'in',
      });
    }
    label.setVisible(isNearest && prop.kind !== 'herb');
    const { dungeonView } = this.scene.gameState;
    if (prop.kind === 'beacon' && dungeonView?.flame !== undefined) {
      this.drawFlameBar(sprite.x, prop.y * TILE - LABEL_HEIGHTS.beacon!, dungeonView.flame);
    }
  }
  /** Ngọn đèn phải giữ còn bao nhiêu lửa, treo ngay trên đèn. */
  private drawFlameBar(x: number, y: number, flame: number) {
    this.scene.overlay
      .fillStyle(0x17131f, 0.95)
      .fillRect(x - FLAME_BAR_WIDTH / 2 - 1, y - 1, FLAME_BAR_WIDTH + 2, 6)
      .fillStyle(flame < 0.35 ? 0xff5040 : 0xffa838)
      .fillRect(x - FLAME_BAR_WIDTH / 2, y, FLAME_BAR_WIDTH * flame, 4)
      .fillStyle(0xffffff, 0.4)
      .fillRect(x - FLAME_BAR_WIDTH / 2, y, FLAME_BAR_WIDTH * flame, 1);
  }
  /** Cổng còn khóa thì xám và quay chậm; lại gần thì quay nhanh và hiện tên. */
  private updatePortal(view: PortalView, dt: number) {
    const { sprite, label, portal } = view;
    const { gameState, clock, viewWidth } = this.scene;
    const isLocked = !!portalLockReason(gameState, portal);
    const distance = Math.abs(gameState.motion.x - sprite.x);
    view.time += dt * (isLocked ? 0.3 : distance < 60 ? 1.8 : 1);
    sprite
      .setFrame(Math.floor((view.time / PORTAL_SECONDS) * PORTAL_FRAMES) % PORTAL_FRAMES, false, false)
      .setTint(isLocked ? 0x8a6a78 : 0xffffff)
      .setAlpha(isLocked ? 0.4 : 0.95)
      .setScale(1 + Math.sin(clock * 2) * 0.03, 1 + Math.cos(clock * 2) * 0.03);
    label.setAlpha(Math.max(0, Math.min(1, (150 - distance) / 40))).setColor(isLocked ? '#c09aa4' : '#cfeaff');
    if (!isLocked && distance < viewWidth && Math.random() < dt * 7) {
      const angle = randomAngle();
      this.scene.effects.sprite('spark', sprite.x + Math.cos(angle) * 26, sprite.y + Math.sin(angle) * 34, {
        tint: 0x9fe4ff,
        additive: true,
        vx: -Math.cos(angle) * 30,
        vy: -Math.sin(angle) * 38,
        duration: 0.7,
        fade: 'in',
        depth: 6,
      });
    }
  }
  /** Khung hình lúc này: đang làm việc của mình, hay dừng tay chào người vừa tới. */
  private npcFrame(view: NpcView, dt: number): number {
    if (!view.isAnimated) return 0;
    const { clock, gameState } = this.scene;
    const { frameCount, duration, turnFrames } = NPC_GREETING;
    const { motion } = gameState;
    const hasVisitor =
      view.canGreet && Math.abs(motion.x - view.x) < GREETING_REACH && Math.abs(motion.y - view.y) < 40;
    const secondsPerFrame = duration / frameCount;
    const turnSeconds = turnFrames * secondsPerFrame;
    if (hasVisitor) {
      view.greeting += dt;
      if (view.greeting > duration) {
        view.greeting -= duration - turnSeconds;
      }
    } else if (view.greeting > 0) {
      // khách đi thì quay về theo đúng đường cũ, rồi làm việc lại từ đầu vòng
      view.greeting = Math.min(turnSeconds, view.greeting) - dt;
      view.phase = -clock;
    }
    if (view.greeting > 0) {
      return NPC_FRAME.frameCount + Math.min(frameCount - 1, Math.floor(view.greeting / secondsPerFrame));
    }
    const cycle = ((clock + view.phase) / NPC_FRAME.duration) % 1;
    return Math.floor(cycle * NPC_FRAME.frameCount);
  }
  private updateNpc(view: NpcView, dt: number) {
    const { id, sprite, mark, x, y } = view;
    const { gameState, clock } = this.scene;
    const action = talkTo(gameState.character, id).action;
    // thợ rèn luôn quay mặt về lò, không ngoảnh theo người chơi
    const facing = !SMITHS.includes(id) && gameState.motion.x < x ? -1 : 1;
    sprite.setFrame(this.npcFrame(view, dt), false, false).setScale(facing, 1);
    // dấu nhiệm vụ nảy trên đầu, chạm đáy thì bẹt ra một chút
    const squash = Math.max(0, -Math.sin(clock * 6.8));
    mark
      .setVisible(!!action)
      .setTexture(action === 'accept' ? particleTexture('questMark') : particleTexture('questDone'))
      .setY(y - 66 - Math.abs(Math.sin(clock * 3.4)) * 4)
      .setScale(1 + squash * 0.08, 1 - squash * 0.1);
  }
}

type PropState = ReturnType<typeof propState>;
/** Vật đã dùng xong thì đổi sang hình này. */
const DONE_SPRITES: Partial<Record<Prop['kind'], PropSpriteName>> = {
  herb: 'herb_done',
  lamp: 'lamp_on',
  chest: 'chest_done',
  cocoon: 'cocoon_done',
  ring: 'ring_done',
  logbook: 'logbook_done',
  coral: 'coral_done',
  lure_lamp: 'lure_lamp_on',
  beacon: 'beacon_on',
};
/** Vật có hình riêng, khác những vật cùng loại. */
const OWN_SPRITES: Record<string, PropSpriteName | undefined> = {
  stele_ma: 'stele_ma',
  thuoc2: 'lamp_weed',
  thuoc3: 'star_salt',
};
function propSprite(prop: Prop, state: PropState): PropSpriteName {
  // vỏ sò có ngọc sáng mới nhặt được, nên "đang dùng được" là hình có ngọc
  if (prop.kind === 'shell' && state === 'on') return 'shell_on';
  return (state === 'done' && DONE_SPRITES[prop.kind]) || OWN_SPRITES[prop.id] || prop.kind;
}

function animateProp(sprite: SceneImage, prop: Prop, state: PropState, clock: number) {
  switch (prop.kind) {
    case 'ring':
      if (state === 'on') {
        sprite.setRotation(clock * 0.8).setScale(1 + Math.sin(clock * 3) * 0.05);
      }
      break;
    case 'jade':
      sprite.y = prop.y * TILE - 6 + Math.sin(clock * 2.4) * 3;
      break;
    case 'bell':
      sprite.setRotation(Math.sin(clock * 2 + prop.x) * (state === 'done' ? 0.25 : 0.08));
      break;
    case 'herb':
    case 'coral':
      sprite.setRotation(Math.sin(clock * 1.8 + prop.x) * 0.07);
      break;
    case 'chest':
      if (state === 'on') {
        // rương chưa mở thỉnh thoảng rung lên
        const cycle = (clock * 0.45 + prop.x * 0.1) % 1;
        sprite.setRotation(cycle > 0.82 ? Math.sin(cycle * 160) * 0.05 : 0);
      }
      break;
  }
}
