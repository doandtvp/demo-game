/** Cảnh vẽ theo cách mới của một bản đồ: ghép phông nền, mặt đất, đồ vật và cỏ. */
import type { MapDef, MapId } from '@ctl/shared';
import { SKY_KEY } from '../../art/bakery/orders';
import type { Landscape } from '../../art/landscape/landscape';
import { MAP_LANDSCAPES } from '../../art/landscape/map-landscapes';
import { PRIORITY } from '../bakery';
import { isSceneryKey, sceneryKey } from '../texture-keys';
import { TextureOrders } from '../texture-orders';
import type { WorldScene } from '../world-scene';
import { BackdropStrips } from './backdrop-strips';
import { CritterViews } from './critter-views';
import { GrassField } from './grass-field';
import { SceneObjects } from './scene-objects';
import { TerrainView } from './terrain-view';

export class LandscapeView {
  private orders: TextureOrders;
  private prefetched: MapId | null = null;
  private backdrop: BackdropStrips;
  private terrain: TerrainView;
  private objects: SceneObjects;
  private grass: GrassField;
  private critters: CritterViews;
  private current: Landscape | null = null;
  constructor(private scene: WorldScene) {
    this.orders = new TextureOrders(scene, scene.bakery);
    this.backdrop = new BackdropStrips(scene, this.orders);
    this.terrain = new TerrainView(scene, this.orders);
    this.objects = new SceneObjects(scene, this.orders);
    this.grass = new GrassField(scene, this.orders);
    this.critters = new CritterViews(scene, this.orders);
  }

  /** Đặt vẽ sẵn cảnh của vùng sắp tới, để lúc bước sang không phải chờ. */
  prefetch(map: MapId) {
    const landscape = MAP_LANDSCAPES[map];
    if (!landscape || this.prefetched === map) return;
    this.prefetched = map;
    const { sceneryTextures } = this.scene;
    const { skyMarks, strips, objects } = landscape;
    for (const name of [SKY_KEY, ...[...skyMarks, ...strips, ...objects].map(({ key }) => key)]) {
      const key = sceneryTextures.reserve(map, sceneryKey(map, name));
      this.orders.request(key, { kind: 'scenery', map, key: name }, PRIORITY.later, () => {});
    }
  }

  build(map: MapDef, landscape: Landscape) {
    this.destroy();
    this.current = landscape;
    this.backdrop.build(map, landscape);
    this.terrain.build(map);
    this.objects.build(map, landscape);
    if (landscape.terrain.grass) {
      this.grass.build(map);
    }
    this.critters.build(landscape.critters ?? []);
  }
  destroy() {
    this.current = null;
    // cảnh đặt trước cho vùng sắp tới thì cứ vẽ tiếp, mảnh đất của vùng cũ thì bỏ
    this.orders.cancelAll(isSceneryKey);
    for (const part of [this.backdrop, this.terrain, this.objects, this.grass, this.critters]) {
      part.destroy();
    }
  }
  /** Màu nắng nhuốm lên người và quái; cảnh cũ thì giữ nguyên màu. */
  get bodyTint() {
    return this.current?.bodyTint ?? 0xffffff;
  }

  pressGrass(x: number, y: number, reach: number, direction: number) {
    this.grass.press(x, y, reach, direction);
  }

  /** Hình trước mắt đã vẽ xong hết chưa; cảnh cũ thì lúc nào cũng xong. */
  get isReady() {
    return !this.current || !this.orders.isMissingScenery;
  }
  update(dt: number, gust: number) {
    if (!this.current) return;
    this.backdrop.update();
    this.terrain.update();
    this.objects.update(dt, gust);
    this.grass.update(dt, gust);
    this.critters.update(dt);
  }
}
