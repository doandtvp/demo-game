import type { ClassId } from '@ctl/shared';
import { heroClipAtlas } from '../art/characters/hero/hero-atlas';
import { heroClipTiming } from '../art/characters/hero/hero-clips';
import type { ClipName } from '../art/characters/hero/hero-clips';
import type { HeroLook } from '../art/characters/hero/hero-look';
import { drawAtlasFrame } from '../art/drawing/atlas';
import type { Atlas } from '../art/drawing/atlas';
import { ART_DENSITY } from '../art/drawing/painter';
import { h, reducedMotion } from './dom';

/** Phần khung hình của nhân vật được cắt ra để hiện trên giao diện, tính bằng đơn vị game. */
const CROP = { x: 22, y: 26, w: 60, h: 58 };
const MAX_CACHED_ATLASES = 40;
/** Hình rời màn hình lâu hơn mức này thì thôi không vẽ nữa. */
const DETACHED_SECONDS = 1;

/** Một đoạn hoạt ảnh kèm số giây diễn, 0 là đúng một lượt. */
type ClipStep = [clip: ClipName, seconds: number];
/** Màn chào của mỗi phái: đứng, đánh ba nhịp, tung chiêu. */
export const SHOWCASE_CLIPS: ClipStep[] = [
  ['idle', 2.6],
  ['atk0', 0],
  ['atk1', 0],
  ['atk2', 0],
  ['idle', 1.3],
  ['cast2', 0],
];

const atlases = new Map<string, Atlas>();
function clipAtlas(look: HeroLook, clip: ClipName) {
  const key = `${look.classId}${look.robe}${look.weapon}${clip}`;
  let atlas = atlases.get(key);
  if (!atlas) {
    if (atlases.size > MAX_CACHED_ATLASES) {
      atlases.delete(atlases.keys().next().value!);
    }
    atlases.set(key, (atlas = heroClipAtlas(look, clip)));
  }
  return atlas;
}

class AnimatedHero {
  readonly canvas = h<HTMLCanvasElement>('canvas.animated-hero', {
    width: CROP.w * ART_DENSITY,
    height: CROP.h * ART_DENSITY,
    'aria-hidden': 'true',
  });
  private context = this.canvas.getContext('2d')!;
  private stepIndex = 0;
  private time: number;
  private drawnFrame = '';
  private detachedTime = 0;

  constructor(
    private look: HeroLook,
    private steps: ClipStep[],
  ) {
    // đứng yên thì lệch nhịp nhau cho khỏi thở đều tăm tắp, diễn cả màn thì bắt đầu từ đầu
    this.time = Math.random() * (steps.length > 1 ? 0 : 1);
    this.draw();
  }

  /** Trả về false khi hình đã bị gỡ khỏi trang đủ lâu. */
  update(dt: number) {
    if (!this.canvas.isConnected) {
      this.detachedTime += dt;
      return this.detachedTime <= DETACHED_SECONDS;
    }
    this.detachedTime = 0;
    this.time += dt;
    if (this.steps.length > 1) {
      this.advanceStep();
    }
    this.draw();
    return true;
  }

  private advanceStep() {
    const [clip, seconds] = this.steps[this.stepIndex];
    if (this.time >= (seconds || heroClipTiming(this.look.classId, clip).duration)) {
      this.time = 0;
      this.stepIndex = (this.stepIndex + 1) % this.steps.length;
    }
  }

  private draw() {
    const [clip] = this.steps[this.stepIndex];
    const atlas = clipAtlas(this.look, clip);
    const { loop, duration } = heroClipTiming(this.look.classId, clip);
    const progress = (loop ? this.time % duration : this.time) / duration;
    const frame = Math.min(atlas.frameCount - 1, Math.floor(progress * atlas.frameCount));
    const key = `${this.stepIndex}:${frame}`;
    if (key === this.drawnFrame) return;
    this.drawnFrame = key;
    this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    drawAtlasFrame(this.context, atlas, frame, -CROP.x * ART_DENSITY, -CROP.y * ART_DENSITY);
  }
}

// mọi hình dùng chung một vòng lặp, không còn hình nào thì vòng lặp tự nghỉ
const heroes = new Set<AnimatedHero>();
let frameRequest = 0;
let lastFrameAt = 0;

function updateAll(now: number) {
  // nhịp đầu tiên có thể mang giờ sớm hơn lúc xin vẽ, để lọt là thời gian âm
  const dt = Math.max(0, Math.min(0.1, (now - lastFrameAt) / 1000));
  lastFrameAt = now;
  for (const hero of heroes) {
    if (!hero.update(dt)) {
      heroes.delete(hero);
    }
  }
  frameRequest = heroes.size ? requestAnimationFrame(updateAll) : 0;
}

/** Nhân vật cử động ngay trên giao diện: diễn lần lượt các đoạn, chỉ một đoạn thì lặp mãi. */
export function animatedHero(classId: ClassId, robe: number, weapon: number, steps: ClipStep[] = [['idle', 0]]) {
  const hero = new AnimatedHero({ classId, robe, weapon }, steps);
  if (!reducedMotion) {
    heroes.add(hero);
    if (!frameRequest) {
      lastFrameAt = performance.now();
      frameRequest = requestAnimationFrame(updateAll);
    }
  }
  return hero.canvas;
}
