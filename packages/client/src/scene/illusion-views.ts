/**
 * Đồ vật trong ảo cảnh của Tả Sứ. Đồ giả và chính hắn vẽ y như nhau, chỉ khác đúng một điều để người chơi tìm ra:
 * đồ giả có bóng dưới chân, hắn thì không. Đừng thêm dấu hiệu nào khác ở đây.
 */
import { isHiding, TILE } from '@ctl/shared';
import type { MapTheme, Mob } from '@ctl/shared';
import type { PropSpriteName } from '../art/environment/prop-sprites';
import type { SceneImage } from './scene-kit';
import { particleTexture, propTexture } from './texture-keys';
import type { WorldScene } from './world-scene';

const PROPS_IN_SCENERY: Partial<Record<MapTheme, [PropSpriteName, PropSpriteName]>> = {
  cave: ['illusion_stalagmite', 'illusion_bones'],
  crystal: ['illusion_tombstone', 'illusion_censer'],
  ruin: ['illusion_pillar', 'illusion_lantern'],
};
const DEFAULT_PROPS: [PropSpriteName, PropSpriteName] = ['illusion_stalagmite', 'illusion_lantern'];
/** Món nào cũng đứng giữa một vệt sáng như nhau, để bóng đen hiện rõ cả trên nền tối. */
const LIGHT_TINT = 0xc8b0ff;
const SHADOW_ALPHA = 0.9;
/** Cứ cách nhau chừng này thì đổi sang kiểu kia, để hai kiểu xen kẽ. */
const SAME_KIND_WIDTH = 10 * TILE;
/** Vật giả bị đánh trúng thì rung lên chừng này rồi mới vỡ, đúng bằng lúc mảnh văng ra. */
const CRACK_MS = 600;

export const isInDisguise = (mob: Mob) => mob.def.illusion === 'decoy' || isHiding(mob);

interface IllusionView {
  sprite: SceneImage;
  light: SceneImage;
  /** Riêng Tả Sứ không có. */
  shadow: SceneImage | null;
}

export class IllusionViews {
  private views = new Map<number, IllusionView>();
  constructor(private scene: WorldScene) {}

  clear() {
    for (const view of this.views.values()) {
      destroy(view);
    }
    this.views.clear();
  }
  update() {
    const game = this.scene.gameState;
    const liveIds = new Set<number>();
    for (const mob of game.mobs) {
      if (!isInDisguise(mob) || !game.isMobActive(mob)) continue;
      liveIds.add(mob.id);
      const { sprite, light, shadow } = this.views.get(mob.id) ?? this.create(mob);
      const { x, y } = mob.body;
      sprite.setPosition(x, y + 1);
      light.setPosition(x, y + 2);
      shadow?.setPosition(x, y + 2);
    }
    for (const [id, view] of this.views) {
      if (!liveIds.has(id)) {
        destroy(view);
        this.views.delete(id);
      }
    }
  }
  private create(mob: Mob): IllusionView {
    const { add, gameState } = this.scene;
    const props = PROPS_IN_SCENERY[gameState.dungeonView?.scenery ?? gameState.map.theme] ?? DEFAULT_PROPS;
    // chọn kiểu theo chỗ đứng, không theo con nào là thật
    const kind = props[Math.floor(mob.body.x / SAME_KIND_WIDTH) % props.length];
    const view: IllusionView = {
      sprite: add.image(0, 0, propTexture(kind)).setOrigin(0.5, 1).setDepth(19),
      light: add
        .image(0, 0, particleTexture('glow'))
        .setDisplaySize(96, 22)
        .setTint(LIGHT_TINT)
        .setBlendMode('ADD')
        .setDepth(9.1),
      shadow: isHiding(mob)
        ? null
        : add
            .image(0, 0, particleTexture('shadow'))
            .setDisplaySize(50, 9)
            .setTint(0x000000)
            .setAlpha(SHADOW_ALPHA)
            .setDepth(9.2),
    };
    this.views.set(mob.id, view);
    return view;
  }
  /** Đánh nhầm đồ giả: nó rung bần bật rồi vỡ. */
  crack(mobId: number) {
    const view = this.views.get(mobId);
    if (!view) return;
    this.views.delete(mobId);
    view.light.destroy();
    view.shadow?.destroy();
    this.scene.tweens.add({
      targets: view.sprite,
      x: view.sprite.x + 2,
      yoyo: true,
      repeat: -1,
      duration: 40,
    });
    this.scene.time.delayedCall(CRACK_MS, () => view.sprite.destroy());
  }
}

function destroy({ sprite, light, shadow }: IllusionView) {
  sprite.destroy();
  light.destroy();
  shadow?.destroy();
}
