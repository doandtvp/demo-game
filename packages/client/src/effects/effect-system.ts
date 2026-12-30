/** Hiệu ứng và hạt bay trong cảnh chơi. */
import type { ClassId } from '@ctl/shared';
import * as Phaser from 'phaser';
import type { EffectAnimation } from '../art/effects/effect-animation';
import { classEffects, CORE_EFFECTS, effectAnimation, LATE_EFFECTS } from '../art/effects/effect-library';
import type { EffectId } from '../art/effects/effect-library';
import type { ParticleName } from '../art/environment/particle-sprites';
import { PRIORITY } from '../scene/bakery';
import type { Bakery } from '../scene/bakery';
import { ensureAtlasTexture } from '../scene/scene-kit';
import type { SceneImage } from '../scene/scene-kit';
import { effectTexture, particleTexture } from '../scene/texture-keys';
import { storeBaked } from '../scene/texture-orders';

export interface EffectOptions {
  tint?: number;
  additive?: boolean;
  depth?: number;
  scale?: number;
  scaleX?: number;
  scaleY?: number;
  endScale?: number;
  alpha?: number;
  rotation?: number;
  spin?: number;
  vx?: number;
  vy?: number;
  gravity?: number;
  drag?: number;
  originX?: number;
  originY?: number;
  /** Thời gian sống; hoạt ảnh nhiều khung mặc định dùng thời lượng của nó. */
  duration?: number;
  delay?: number;
  fromFrame?: number;
  toFrame?: number;
  /** out: mờ dần, late: chỉ mờ ở cuối, none: giữ nguyên, in: hiện dần rồi mờ. */
  fade?: 'out' | 'late' | 'none' | 'in';
  /** Bám theo một điểm chuyển động. */
  follow?: () => { x: number; y: number };
  /** Bị hút về một điểm sau khi tung ra. */
  homeTo?: () => { x: number; y: number };
  /** Bay vòng bầu dục quanh chỗ đặt. shrink là lúc hết giờ vòng còn bấy nhiêu phần. */
  orbit?: Orbit;
  onDone?: () => void;
}
export interface Orbit {
  radiusX: number;
  radiusY: number;
  /** Góc lúc đầu, và góc quét mỗi giây. */
  angle: number;
  speed: number;
  shrink?: number;
}
export interface BurstOptions extends EffectOptions {
  lift?: number;
  spread?: number;
  direction?: number;
}
/** Đông hơn mức này thì mỗi chùm hạt chỉ còn một phần ba. */
const MAX_COMFORTABLE_PARTICLES = 420;

interface Particle {
  image: SceneImage;
  age: number;
  duration: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  scaleX: number;
  scaleY: number;
  endScale: number;
  alpha: number;
  rotation: number;
  spin: number;
  fade: EffectOptions['fade'];
  animation: EffectAnimation | null;
  fromFrame: number;
  toFrame: number;
  follow?: EffectOptions['follow'];
  homeTo?: EffectOptions['homeTo'];
  orbit?: Orbit;
  onDone?: () => void;
  floorY: number;
}

/** Trạng thái ban đầu của một hạt, điền mặc định cho những gì người gọi không ghi. */
function createParticle(
  image: SceneImage,
  anim: EffectAnimation | null,
  x: number,
  y: number,
  options: EffectOptions,
): Particle {
  const scale = options.scale ?? 1;
  return {
    image,
    age: -(options.delay ?? 0),
    duration: options.duration ?? anim?.duration ?? 0.4,
    x,
    y,
    vx: options.vx ?? 0,
    vy: options.vy ?? 0,
    gravity: options.gravity ?? 0,
    drag: options.drag ?? 0,
    scaleX: scale * (options.scaleX ?? 1),
    scaleY: scale * (options.scaleY ?? 1),
    endScale: options.endScale ?? 1,
    alpha: options.alpha ?? 1,
    rotation: options.rotation ?? 0,
    spin: options.spin ?? 0,
    fade: options.fade ?? (anim && !anim.loop ? 'none' : 'out'),
    animation: anim,
    fromFrame: options.fromFrame ?? 0,
    toFrame: options.toFrame ?? anim?.frameCount ?? 1,
    follow: options.follow,
    homeTo: options.homeTo,
    orbit: options.orbit,
    onDone: options.onDone,
    floorY: Infinity,
  };
}

/** Hiệu ứng và hạt: mọi hình đều lấy từ kho và trả lại kho, không tạo mới trong lúc đánh. */
export class EffectSystem {
  private active: Particle[] = [];
  private freeImages = new Map<number, SceneImage[]>();
  private freeParticles: Particle[] = [];
  private preparedClasses = new Set<ClassId>();
  /** Hệ số số lượng hạt, giảm khi máy yếu. */
  amount = 1;
  /** Độ cao mặt đất gần nhất bên dưới một điểm, để hạt nảy lên thay vì chui xuống đất. */
  floorBelow: (x: number, y: number) => number = () => Infinity;
  constructor(
    private scene: Phaser.Scene,
    private bakery: Bakery,
  ) {
    for (const effect of CORE_EFFECTS) {
      this.textureOf(effect);
    }
    this.order(LATE_EFFECTS);
  }
  private order(effects: EffectId[]) {
    for (const id of effects) {
      this.bakery.order({ kind: 'effect', id }, PRIORITY.later, baked => {
        // chờ lâu quá thì đã vẽ tạm tại chỗ rồi
        if (!this.scene.textures.exists(effectTexture(id))) {
          storeBaked(this.scene, effectTexture(id), baked);
        }
      });
    }
  }
  /** Có người phái này trong khu thì mới nạp hình chiêu của phái ấy. */
  prepareClass(classId: ClassId) {
    if (this.preparedClasses.has(classId)) return;
    this.preparedClasses.add(classId);
    this.order(classEffects(classId));
  }
  /** Khóa ảnh của một hoạt ảnh. Xưởng vẽ chưa kịp giao thì vẽ ngay tại chỗ. */
  textureOf(effect: EffectId) {
    const key = effectTexture(effect);
    if (!this.scene.textures.exists(key)) {
      const { atlas } = effectAnimation(effect);
      ensureAtlasTexture(this.scene, key, atlas);
    }
    return key;
  }
  /** Số hạt đang bay. */
  get count() {
    return this.active.length;
  }
  private takeImage(depth: number): SceneImage {
    const image = this.freeImages.get(depth)?.pop();
    if (image) return image.setVisible(true);
    return this.scene.add.image(0, 0, particleTexture('dot')).setDepth(depth);
  }
  private recycle(particle: Particle) {
    const { image } = particle;
    image.setVisible(false);
    const images = this.freeImages.get(image.depth);
    if (images) {
      images.push(image);
    } else {
      this.freeImages.set(image.depth, [image]);
    }
    particle.onDone?.();
    particle.follow = particle.homeTo = particle.orbit = particle.onDone = undefined;
    particle.animation = null;
    this.freeParticles.push(particle);
  }
  private spawn(
    texture: string,
    frame: number | undefined,
    anim: EffectAnimation | null,
    x: number,
    y: number,
    options: EffectOptions,
  ): SceneImage {
    const image = this.takeImage((options.depth ?? 40) + (options.additive ? 0.5 : 0));
    image
      .setTexture(texture, frame)
      .setOrigin(options.originX ?? anim?.originX ?? 0.5, options.originY ?? anim?.originY ?? 0.5)
      .setBlendMode(options.additive ? 'ADD' : 'NORMAL')
      .setTintMode(Phaser.TintModes.MULTIPLY);
    if (options.tint !== undefined) {
      image.setTint(options.tint);
    } else {
      image.clearTint();
    }
    const particle = Object.assign(this.freeParticles.pop() ?? {}, createParticle(image, anim, x, y, options));
    this.active.push(particle);
    drawParticle(particle);
    return image;
  }
  /** Hình tĩnh một khung. */
  sprite(name: ParticleName, x: number, y: number, options: EffectOptions = {}) {
    return this.spawn(particleTexture(name), undefined, null, x, y, options);
  }
  /** Hoạt ảnh nhiều khung. Luôn vẽ đè bình thường: cộng sáng làm mất màu trên nền trời sáng. */
  play(effect: EffectId, x: number, y: number, options: EffectOptions = {}) {
    return this.spawn(
      this.textureOf(effect),
      options.fromFrame ?? 0,
      effectAnimation(effect),
      x,
      y,
      options.additive ? { ...options, additive: false } : options,
    );
  }
  /** Chùm hạt bắn ra quanh một hướng. */
  burst(name: ParticleName, x: number, y: number, count: number, speed: number, options: BurstOptions = {}) {
    const { spread = Math.PI * 2, direction = 0, gravity = 200, lift = speed * 0.3, drag = 1.4 } = options;
    const { duration = 0.45 } = options;
    const floorY = gravity > 0 ? this.floorBelow(x, y) : Infinity;
    const crowding = this.active.length > MAX_COMFORTABLE_PARTICLES ? 1 / 3 : 1;
    const actualCount = Math.ceil(Math.ceil(count * this.amount) * crowding);
    for (let i = 0; i < actualCount; i++) {
      const angle = direction + (Math.random() - 0.5) * spread;
      const velocity = speed * (0.35 + Math.random() * 0.65);
      this.sprite(name, x, y, {
        ...options,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - lift,
        gravity,
        drag,
        duration: duration * (0.65 + Math.random() * 0.7),
      });
      this.active[this.active.length - 1].floorY = floorY;
    }
  }

  update(dt: number) {
    let kept = 0;
    // không dùng for…of: hạt vừa tắt có thể sinh hạt mới ngay trong lúc duyệt
    for (let i = 0; i < this.active.length; i++) {
      const particle = this.active[i];
      particle.age += dt;
      if (particle.age > 0 && particle.age < particle.duration) {
        moveParticle(particle, dt);
      }
      if (particle.age >= particle.duration) {
        this.recycle(particle);
        continue;
      }
      drawParticle(particle);
      this.active[kept++] = particle;
    }
    this.active.length = kept;
  }
  clear() {
    for (const particle of this.active) {
      particle.onDone = undefined;
      this.recycle(particle);
    }
    this.active.length = 0;
  }
}

/** Hạt bị hút về đích sau ngần này giây, càng lâu càng nhanh. */
const HOMING_DELAY = 0.32;
const HOMING_REACH = 9;

function moveParticle(particle: Particle, dt: number) {
  if (particle.homeTo && particle.age > HOMING_DELAY) {
    const target = particle.homeTo();
    const dx = target.x - particle.x;
    const dy = target.y - particle.y;
    const distance = Math.hypot(dx, dy) || 1;
    if (distance < HOMING_REACH) {
      particle.age = particle.duration;
      return;
    }
    const speed = 120 + (particle.age - HOMING_DELAY) * 900;
    const steering = Math.min(1, dt * 12);
    particle.vx += ((dx / distance) * speed - particle.vx) * steering;
    particle.vy += ((dy / distance) * speed - particle.vy) * steering;
  } else {
    particle.vy += particle.gravity * dt;
    const damping = Math.max(0, 1 - particle.drag * dt);
    particle.vx *= damping;
    particle.vy *= damping;
  }
  particle.x += particle.vx * dt;
  particle.y += particle.vy * dt;
  if (particle.y > particle.floorY && particle.vy > 0) {
    particle.y = particle.floorY;
    particle.vy *= -0.45;
    particle.vx *= 0.6;
  }
  particle.rotation += particle.spin * dt;
}

/** Độ đậm theo tiến độ sống của hạt. */
function fadeAlpha(fade: EffectOptions['fade'], progress: number): number {
  switch (fade) {
    case 'none':
      return 1;
    case 'late':
      return progress > 0.7 ? (1 - progress) / 0.3 : 1;
    case 'in':
      return Math.min(1, progress * 5) * (progress > 0.65 ? (1 - progress) / 0.35 : 1);
    default:
      return 1 - progress * progress;
  }
}

const NO_OFFSET = { x: 0, y: 0 };
/** Dùng lại một chỗ chứa cho mọi hạt, khỏi cấp phát mỗi khung hình. */
const orbitSpot = { x: 0, y: 0 };
function orbitOffset({ radiusX, radiusY, angle, speed, shrink = 1 }: Orbit, age: number, progress: number) {
  const reach = 1 + (shrink - 1) * progress * progress;
  orbitSpot.x = Math.cos(angle + speed * age) * radiusX * reach;
  orbitSpot.y = Math.sin(angle + speed * age) * radiusY * reach;
  return orbitSpot;
}

function drawParticle(particle: Particle) {
  const { image, age, duration, animation } = particle;
  if (image.visible !== age >= 0) {
    image.setVisible(age >= 0);
  }
  if (age < 0) return;
  const progress = Math.min(1, age / duration);
  const anchor = particle.follow?.() ?? { x: 0, y: 0 };
  const scale = 1 + (particle.endScale - 1) * progress;
  const swing = particle.orbit ? orbitOffset(particle.orbit, age, progress) : NO_OFFSET;
  image
    .setPosition(anchor.x + particle.x + swing.x, anchor.y + particle.y + swing.y)
    .setScale(particle.scaleX * scale, particle.scaleY * scale)
    .setRotation(particle.rotation)
    .setAlpha(particle.alpha * fadeAlpha(particle.fade, progress));
  if (animation) {
    const frameCount = particle.toFrame - particle.fromFrame;
    const frame = animation.loop
      ? Math.floor((age / animation.duration) * frameCount) % frameCount
      : Math.min(frameCount - 1, Math.floor(progress * frameCount));
    image.setFrame(particle.fromFrame + frame, false, false);
  }
}
