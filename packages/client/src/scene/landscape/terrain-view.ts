/** Mặt đất trên màn hình: chỉ giữ những mảnh quanh khung nhìn, sắp tới đâu vẽ tới đó, đi xa thì bỏ. */
import type { MapDef } from '@ctl/shared';
import { CHUNK_SIZE, createChunkJob } from '../../art/landscape/terrain';
import { MAP_LANDSCAPES } from '../../art/landscape/map-landscapes';
import { PRIORITY } from '../bakery';
import type { TextureOrders } from '../texture-orders';
import { dropTexture, ensureTexture } from '../scene-kit';
import type { SceneImage } from '../scene-kit';
import type { WorldScene } from '../world-scene';

const DEPTH = 4;
/** Vẽ trước khi mảnh đất lọt vào khung nhìn bấy nhiêu, và bỏ khi đã ra khỏi khung nhìn xa hơn thế. */
const PREPARE_MARGIN = CHUNK_SIZE * 0.8;
const DISCARD_MARGIN = CHUNK_SIZE * 1.6;
/** Bản nháp chỉ một phần tư nét, vẽ hết vài mili giây. */
const DRAFT_DENSITY = 0.5;

interface Chunk {
  x: number;
  y: number;
  key: string;
  isDone: boolean;
  image: SceneImage | null;
}

export class TerrainView {
  private chunks = new Map<string, Chunk>();
  private map: MapDef | null = null;
  constructor(
    private scene: WorldScene,
    private orders: TextureOrders,
  ) {}

  build(map: MapDef) {
    this.map = map;
  }
  destroy() {
    for (const chunk of this.chunks.values()) {
      this.discard(chunk);
    }
    this.chunks.clear();
    this.map = null;
  }
  private discard({ image, key }: Chunk) {
    image?.destroy();
    dropTexture(this.scene, key);
    dropTexture(this.scene, `${key}_draft`);
  }

  update() {
    if (!this.map) return;
    this.prepareAround();
    for (const chunk of this.chunks.values()) {
      // đã lọt vào mắt mà xưởng chưa vẽ xong thì lót tạm bản nháp thô, kẻo hở đất
      if (!chunk.image && !chunk.isDone && this.isWithin(chunk, 0)) {
        this.showDraft(chunk);
      }
    }
  }
  private showDraft(chunk: Chunk) {
    const job = createChunkJob(this.map!, MAP_LANDSCAPES[this.map!.id]!.terrain, chunk.x, chunk.y, DRAFT_DENSITY);
    job.step(Infinity);
    const { canvas } = job;
    if (canvas) {
      this.place(
        chunk,
        ensureTexture(this.scene, `${chunk.key}_draft`, () => canvas, DRAFT_DENSITY),
      );
    } else {
      chunk.isDone = true;
    }
  }
  private place(chunk: Chunk, key: string) {
    chunk.image?.destroy();
    chunk.image = this.scene.add
      .image(chunk.x * CHUNK_SIZE, chunk.y * CHUNK_SIZE, key)
      .setOrigin(0)
      .setDepth(DEPTH);
  }
  private request(chunk: Chunk) {
    const { x, y, key } = chunk;
    const priority = this.isWithin(chunk, 0) ? PRIORITY.scenery : PRIORITY.nearby;
    this.orders.request(key, { kind: 'chunk', map: this.map!.id, x, y }, priority, () => {
      chunk.isDone = true;
      // đã đi xa và bỏ mảnh này trong lúc chờ thì trả luôn hình lại kho
      if (this.chunks.get(key) !== chunk) {
        dropTexture(this.scene, key);
        return;
      }
      if (this.scene.textures.exists(key)) {
        this.place(chunk, key);
        dropTexture(this.scene, `${key}_draft`);
      }
    });
  }
  private prepareAround() {
    const { viewLeft, viewTop, viewWidth, viewHeight } = this.scene;
    const map = this.map!;
    const firstX = Math.max(0, Math.floor((viewLeft - PREPARE_MARGIN) / CHUNK_SIZE));
    const lastX = Math.floor((viewLeft + viewWidth + PREPARE_MARGIN) / CHUNK_SIZE);
    const firstY = Math.max(0, Math.floor((viewTop - PREPARE_MARGIN / 2) / CHUNK_SIZE));
    const lastY = Math.floor((viewTop + viewHeight + PREPARE_MARGIN / 2) / CHUNK_SIZE);
    for (let y = firstY; y <= lastY; y++) {
      for (let x = firstX; x <= lastX; x++) {
        const key = `land_${map.id}_${x}_${y}`;
        if (!this.chunks.has(key)) {
          const chunk = { x, y, key, isDone: false, image: null };
          this.chunks.set(key, chunk);
          this.request(chunk);
        }
      }
    }
    for (const [key, chunk] of this.chunks) {
      if (!this.isWithin(chunk, DISCARD_MARGIN)) {
        this.discard(chunk);
        this.chunks.delete(key);
      }
    }
  }
  private isWithin({ x, y }: Chunk, margin: number) {
    const { viewLeft, viewTop, viewWidth, viewHeight } = this.scene;
    const left = x * CHUNK_SIZE;
    const top = y * CHUNK_SIZE;
    return (
      left < viewLeft + viewWidth + margin &&
      left + CHUNK_SIZE > viewLeft - margin &&
      top < viewTop + viewHeight + margin &&
      top + CHUNK_SIZE > viewTop - margin
    );
  }
}
