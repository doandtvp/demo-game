/** Gà, mèo trong thôn: tha thẩn quanh chỗ của mình, có người chạy sát qua thì hoảng. Chỉ là hình, luật chơi không biết tới. */
import { critterSheet } from '../../art/landscape/critters';
import type { CritterSheet } from '../../art/landscape/critters';
import type { Critter } from '../../art/landscape/landscape';
import { PRIORITY } from '../bakery';
import type { SceneImage } from '../scene-kit';
import type { TextureOrders } from '../texture-orders';
import type { WorldScene } from '../world-scene';

/** Sau lưng người trong truyện, trước nhà cửa. */
const DEPTH = 11;
/** Người chạy tới gần chừng này thì con vật bỏ chạy. */
const SCARE_REACH = { x: 26, y: 24 };
const RUNNING_SPEED = 60;
const SPEEDS = { walk: 14, flee: 92 };
const FLEE_SECONDS = 0.9;

interface CritterView {
  critter: Critter;
  sheet: CritterSheet;
  image: SceneImage;
  clip: keyof CritterSheet['clips'];
  x: number;
  face: 1 | -1;
  /** Đã diễn đoạn này bao lâu, và còn bao lâu thì đổi việc. */
  time: number;
  timeLeft: number;
}

export class CritterViews {
  private views: CritterView[] = [];
  constructor(
    private scene: WorldScene,
    private orders: TextureOrders,
  ) {}

  build(critters: Critter[]) {
    critters.forEach((critter, i) => {
      const { kind, x, y } = critter;
      const key = `critter_${kind}`;
      this.orders.request(key, { kind: 'critter', id: kind }, PRIORITY.nearby, () => {
        const image = this.scene.add
          .image(x, y + 1, key, 0)
          .setOrigin(0.5, 1)
          .setDepth(DEPTH + i * 0.001);
        const face = i % 2 ? 1 : -1;
        const sheet = critterSheet(kind);
        this.views.push({ critter, sheet, image, clip: 'rest', x, face, time: i * 0.4, timeLeft: 0.6 + i * 0.5 });
      });
    });
  }
  destroy() {
    for (const { image } of this.views) {
      image.destroy();
    }
    this.views = [];
  }

  update(dt: number) {
    for (const view of this.views) {
      this.live(view, dt);
      const { sheet, clip, time, image, x, face } = view;
      const { firstFrame, frameCount, seconds } = sheet.clips[clip];
      image
        .setFrame(firstFrame + (Math.floor((time / seconds) * frameCount) % frameCount), false, false)
        .setPosition(x, view.critter.y + 1)
        .setFlipX(face < 0);
    }
  }
  private live(view: CritterView, dt: number) {
    const { critter } = view;
    view.time += dt;
    view.timeLeft -= dt;
    if (view.clip !== 'flee' && this.isScared(view)) {
      this.start(view, 'flee', FLEE_SECONDS);
      view.face = this.scene.playerX < view.x ? 1 : -1;
      this.scene.effects.burst('petal', view.x, critter.y - 8, critter.kind === 'cat' ? 0 : 4, 50, {
        tint: critter.kind === 'chick' ? 0xffe48c : 0xd89a5c,
        gravity: 60,
        duration: 0.8,
      });
    }
    if (view.timeLeft <= 0) {
      this.chooseNext(view);
    }
    if (view.clip === 'walk' || view.clip === 'flee') {
      view.x += view.face * SPEEDS[view.clip] * dt;
      // tới mép chỗ của mình thì quay đầu
      const offset = view.x - critter.x;
      if (Math.abs(offset) > critter.range) {
        view.x = critter.x + Math.sign(offset) * critter.range;
        view.face = offset > 0 ? -1 : 1;
      }
    }
  }
  private isScared({ x, critter }: CritterView) {
    const { playerX, playerY, gameState } = this.scene;
    const isRunning = Math.abs(gameState.motion.vx) > RUNNING_SPEED;
    return isRunning && Math.abs(playerX - x) < SCARE_REACH.x && Math.abs(playerY - critter.y) < SCARE_REACH.y;
  }
  /** Mèo phần lớn là ngủ, gà thì mổ thóc luôn mồm. */
  private chooseNext(view: CritterView) {
    const chance = Math.random();
    const { kind, range } = view.critter;
    const { act } = view.sheet.clips;
    if (range > 0 && chance < (kind === 'cat' ? 0.15 : 0.42)) {
      view.face = Math.random() < 0.5 ? 1 : -1;
      this.start(view, 'walk', 0.8 + Math.random() * 1.6);
    } else if (chance < (kind === 'cat' ? 0.45 : 0.86)) {
      this.start(view, 'act', act.seconds * (1 + Math.floor(Math.random() * 2)));
    } else {
      this.start(view, 'rest', kind === 'cat' ? 6 + Math.random() * 6 : 0.5 + Math.random());
    }
  }
  private start(view: CritterView, clip: CritterView['clip'], seconds: number) {
    view.clip = clip;
    view.time = 0;
    view.timeLeft = seconds;
  }
}
