/** Phông nền phía sau bản đồ: trời, mặt trời, mây, núi xa và sương, trôi chậm hơn tiền cảnh. */
import * as Phaser from 'phaser';
import { TILE } from '@ctl/shared';
import type { MapDef } from '@ctl/shared';
import { drawHills } from '../art/environment/hills';
import { isSeaside, PALETTES } from '../art/environment/palettes';
import { drawBloodMoon, drawCloud, drawMist, drawSky, drawSun } from '../art/environment/sky';
import { ensureTexture, wrap } from './scene-kit';
import type { SceneImage } from './scene-kit';
import type { WorldScene } from './world-scene';

type Theme = MapDef['theme'];
interface ParallaxLayer {
  image: Phaser.GameObjects.TileSprite;
  scrollX: number;
  scrollY: number;
  driftSpeed: number;
  offsetY: number;
}
const HILL_LAYERS = 3;
const HILL_OFFSETS = [-26, -8, 14];
/** Nhìn ra biển thì kéo đường chân trời lên khỏi mặt nước của bản đồ. */
const SEASIDE_OFFSETS = [-56, -30, 14];
const MIST_LAYERS = 2;
const CLOUD_COUNT = 6;
const CLOUD_SHAPES = 3;

/** Nơi kín, dưới nước hoặc đêm khuya: không có mây và chim. */
const GLOOMY_THEMES: Theme[] = ['cave', 'storm', 'crystal', 'ruin', 'abyss', 'memory'];
export const isGloomy = (theme: Theme) => GLOOMY_THEMES.includes(theme);

export class Backdrop {
  private sky: SceneImage | null = null;
  private sun: SceneImage | null = null;
  private clouds: { image: SceneImage; x: number; y: number; speed: number }[] = [];
  private layers: ParallaxLayer[] = [];
  constructor(private scene: WorldScene) {}

  build(map: MapDef) {
    this.destroy();
    this.addSky(map.theme);
    if (!isGloomy(map.theme) && map.theme !== 'bamboo') {
      this.addClouds();
    }
    this.addHills(map.theme);
    this.addMist(map.theme);
  }
  private destroy() {
    this.sky?.destroy();
    this.sun?.destroy();
    for (const { image } of [...this.layers, ...this.clouds]) {
      image.destroy();
    }
    this.layers = [];
    this.clouds = [];
  }
  private ensureScenery(key: string, draw: () => HTMLCanvasElement) {
    return ensureTexture(this.scene, this.scene.sceneryTextures.markUsed(key), draw);
  }
  private addSky(theme: Theme) {
    const { scene } = this;
    const sunColor = PALETTES[theme].sun;
    const skyKey = this.ensureScenery('sky_' + theme, () => drawSky(theme));
    this.sky = scene.add.image(0, 0, skyKey).setScrollFactor(0).setDepth(-100);
    scene.textures.get(skyKey).setFilter(Phaser.Textures.FilterMode.LINEAR);
    const sunKey =
      theme === 'ruin'
        ? this.ensureScenery('sun_blood', drawBloodMoon)
        : this.ensureScenery('sun_' + (sunColor ?? 'none'), () => drawSun(sunColor ?? '#000000'));
    this.sun = scene.add.image(0, 0, sunKey).setScrollFactor(0).setDepth(-99).setVisible(!!sunColor);
  }
  private addClouds() {
    const { scene } = this;
    for (let i = 0; i < CLOUD_COUNT; i++) {
      const shape = i % CLOUD_SHAPES;
      const key = ensureTexture(scene, 'cloud' + shape, () => drawCloud(shape + 1));
      const image = scene.add
        .image(0, 0, key)
        .setScrollFactor(0)
        .setDepth(-95)
        .setAlpha(0.35 + shape * 0.16)
        .setScale(0.8 + (i % 2) * 0.5);
      this.clouds.push({ image, x: Math.random() * 700, y: 12 + i * 17, speed: 2.5 + shape * 2 });
    }
  }
  private addHills(theme: Theme) {
    for (let i = 0; i < HILL_LAYERS; i++) {
      this.layers.push({
        image: this.addStrip(`hill_${theme}_${i}`, () => drawHills(theme, i), 220, -90 + i * 2),
        scrollX: 0.08 + i * 0.11,
        scrollY: 0.03 + i * 0.05,
        driftSpeed: 0,
        offsetY: (isSeaside(theme) ? SEASIDE_OFFSETS : HILL_OFFSETS)[i],
      });
    }
  }
  private addMist(theme: Theme) {
    for (let i = 0; i < MIST_LAYERS; i++) {
      this.layers.push({
        image: this.addStrip('mist_' + theme, () => drawMist(theme), 90, -87 + i * 3),
        scrollX: 0.14 + i * 0.18,
        scrollY: 0.05,
        driftSpeed: 5 + i * 6,
        offsetY: theme === 'clouds' ? 6 - i * 40 : -10 + i * 12,
      });
    }
  }
  private addStrip(key: string, draw: () => HTMLCanvasElement, height: number, depth: number) {
    return this.scene.add
      .tileSprite(0, 0, 100, height, this.ensureScenery(key, draw))
      .setOrigin(0.5, 1)
      .setScrollFactor(0)
      .setDepth(depth);
  }

  /** Căn lại theo cỡ màn hình. */
  layout() {
    const { scale, viewWidth, viewHeight } = this.scene;
    const centerX = scale.width / 2;
    const centerY = scale.height / 2;
    this.sky?.setPosition(centerX, centerY).setDisplaySize(viewWidth + 12, viewHeight + 12);
    this.sun?.setPosition(centerX + viewWidth * 0.24, centerY - viewHeight * 0.26);
    for (const { image, offsetY } of this.layers) {
      image.setPosition(centerX, centerY + viewHeight / 2 + offsetY).setSize(viewWidth + 12, image.height);
    }
  }
  update() {
    const { scale, viewWidth, viewHeight, viewLeft, viewTop, screenLeft, screenTop, clock } = this.scene;
    const mapHeight = this.scene.gameState.map.tiles.h * TILE;
    const distanceToBottom = mapHeight - viewHeight - viewTop;
    for (const layer of this.layers) {
      layer.image.tilePositionX = viewLeft * layer.scrollX + clock * layer.driftSpeed;
      const sink = Math.max(-20, Math.min(90, distanceToBottom * layer.scrollY));
      layer.image.y = scale.height / 2 + viewHeight / 2 + layer.offsetY + sink;
    }
    for (const cloud of this.clouds) {
      const offset = wrap(cloud.x + clock * cloud.speed - viewLeft * 0.04, viewWidth + 260);
      cloud.image.setPosition(screenLeft + offset - 130, screenTop + cloud.y);
    }
  }
}
