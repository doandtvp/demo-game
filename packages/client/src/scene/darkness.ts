/**
 * Bóng tối quanh người chơi. Hang động thì lúc nào cũng tối, đảo Dạ Minh chỉ tối trong rừng sâu và hang,
 * hải đăng tắt thì trời sập tối. Tối tới đâu cũng phải thấy được dấu báo đòn và đạn đang bay.
 */
import { TILE } from '@ctl/shared';
import type { Game, MapDef, Prop, PropKind } from '@ctl/shared';
import { clamp01 } from '../art/drawing/math';
import { tileCenterX } from './scene-kit';
import type { SceneImage } from './scene-kit';
import { particleTexture } from './texture-keys';
import type { WorldScene } from './world-scene';

/** Tới 1 là tối như hang động; quá 1 thì xa vài bước chân đã không thấy gì. */
const THEME_LEVELS: Partial<Record<MapDef['theme'], number>> = { cave: 1, crystal: 0.5, ruin: 0.4 };
const DARK_ZONE_LEVEL = 1.6;
const BLACKOUT_LEVEL = 2;
/** Đèn phải giữ mà gần tắt thì trời tối dần tới mức này. */
const DYING_LAMP_LEVEL = 1.5;
/** Mỗi giây tối thêm hay sáng ra được bấy nhiêu. */
const CHANGE_SPEED = 1.8;

const VEIL_DEPTH = 50;
/** Trên quái và người, dưới tên và thanh máu. */
const NIGHT_DEPTH = 43;
const LIGHT_DEPTH = 43.2;
const WARNING_DEPTH = 43.5;

/** Tầm sáng của mỗi loại đèn, tính theo ảnh quầng sáng, và độ cao ngọn lửa. */
const LIGHTS: Partial<Record<PropKind, { scale: number; height: number }>> = {
  lure_lamp: { scale: 3.4, height: 31 },
  furnace: { scale: 2.6, height: 11 },
  beacon: { scale: 7, height: 37 },
};
interface Light {
  prop: Prop;
  image: SceneImage;
}

export class Darkness {
  private level = 0;
  private readonly veil: SceneImage;
  private readonly night: SceneImage;
  private lights: Light[] = [];
  private mapId = '';
  constructor(private scene: WorldScene) {
    this.veil = scene.add.image(0, 0, particleTexture('vignette')).setDepth(VEIL_DEPTH);
    this.night = scene.add.image(0, 0, particleTexture('night')).setDepth(NIGHT_DEPTH);
  }

  build({ props }: MapDef) {
    for (const { image } of this.lights) {
      image.destroy();
    }
    this.lights = props.flatMap(prop => {
      const light = LIGHTS[prop.kind];
      if (!light) return [];
      const image = this.scene.add
        .image(tileCenterX(prop.x), prop.y * TILE - light.height, particleTexture('glowGold'))
        .setDepth(LIGHT_DEPTH)
        .setBlendMode('ADD');
      return [{ prop, image }];
    });
  }
  /** Độ sâu để vẽ dấu báo đòn hay đạn: trời tối đen thì phải nổi lên trên màn đêm. */
  warningDepth(usualDepth: number) {
    return this.level > 1 ? WARNING_DEPTH : usualDepth;
  }

  update(dt: number) {
    const { gameState, playerX, playerY, viewWidth, viewHeight } = this.scene;
    const target = darknessAt(gameState);
    const step = this.mapId === gameState.map.id ? dt * CHANGE_SPEED : Infinity;
    this.mapId = gameState.map.id;
    this.level += Math.max(-step, Math.min(step, target - this.level));
    const nightAlpha = clamp01(this.level - 1);
    this.veil
      .setVisible(this.level > 0)
      .setAlpha(clamp01(this.level))
      .setPosition(playerX, playerY - 14)
      .setDisplaySize(viewWidth * 2.1, viewWidth * 2.1);
    const nightSize = Math.max(viewWidth * 2.1, viewHeight * 2.6);
    this.night
      .setVisible(nightAlpha > 0)
      .setAlpha(nightAlpha)
      .setPosition(playerX, playerY - 14)
      .setDisplaySize(nightSize, nightSize);
    this.updateLights(nightAlpha);
  }
  /** Đèn đang sáng thì khoét được một vùng sáng giữa màn đêm. */
  private updateLights(nightAlpha: number) {
    const { gameState, clock } = this.scene;
    for (const { prop, image } of this.lights) {
      const device = gameState.world.devices.find(candidate => candidate.prop === prop);
      const isBurning = prop.kind === 'furnace' || (device?.litTimer ?? 0) > 0;
      const flicker = 1 + Math.sin(clock * 13 + prop.x) * 0.04;
      image
        .setVisible(isBurning && nightAlpha > 0)
        .setAlpha(nightAlpha * 0.55)
        .setScale(LIGHTS[prop.kind]!.scale * flicker);
    }
  }
}

function darknessAt({ map, motion, world, dungeonView }: Game): number {
  const column = motion.x / TILE;
  const row = motion.y / TILE;
  const isInDarkZone = map.dark?.some(
    ({ x0, y0, x1, y1 }) => column >= x0 && column <= x1 + 1 && row >= y0 && row <= y1 + 1,
  );
  if (isInDarkZone) return DARK_ZONE_LEVEL;
  if (world.devices.some(({ kind, litTimer }) => kind === 'beacon' && litTimer <= 0)) return BLACKOUT_LEVEL;
  if (dungeonView?.flame !== undefined) return (1 - dungeonView.flame) * DYING_LAMP_LEVEL;
  return THEME_LEVELS[map.theme] ?? 0;
}
