/** Cảnh vẽ theo cách mới của một bản đồ: ghép phông nền, mặt đất, đồ vật và cỏ. */
import type { MapDef } from '@ctl/shared';
import type { Landscape } from '../../art/landscape/landscape';
import { TextureOrders } from '../texture-orders';
import type { WorldScene } from '../world-scene';
import { BackdropStrips } from './backdrop-strips';
import { GrassField } from './grass-field';
import { SceneObjects } from './scene-objects';
import { TerrainView } from './terrain-view';

export class LandscapeView {
  private orders: TextureOrders;
  private backdrop: BackdropStrips;
  private terrain: TerrainView;
  private objects: SceneObjects;
  private grass: GrassField;
  private current: Landscape | null = null;
  constructor(scene: WorldScene) {
    this.orders = new TextureOrders(scene, scene.bakery);
    this.backdrop = new BackdropStrips(scene, this.orders);
    this.terrain = new TerrainView(scene, this.orders);
    this.objects = new SceneObjects(scene, this.orders);
    this.grass = new GrassField(scene, this.orders);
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
  }
  destroy() {
    this.current = null;
    this.orders.cancelAll();
    for (const part of [this.backdrop, this.terrain, this.objects, this.grass]) {
      part.destroy();
    }
  }
  /** Màu nắng nhuốm lên người và quái; cảnh cũ thì giữ nguyên màu. */
  get bodyTint() {
    return this.current?.bodyTint ?? 0xffffff;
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
  }
}
