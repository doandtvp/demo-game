import { TILE } from '@ctl/shared';
import type { MapDef } from '@ctl/shared';
import { isSeaside, PALETTES } from '../art/environment/palettes';
import { parseHexColor } from '../effects/colors';
import { isGloomy } from './backdrop';
import { loopFrame, wrap } from './scene-kit';
import type { SceneImage } from './scene-kit';
import { effectTexture, particleTexture } from './texture-keys';
import type { WorldScene } from './world-scene';

/** Không khí của từng vùng: cánh hoa, lá rơi, tro bụi, chim, bướm, đom đóm, tia nắng và bóng tối. */
type Theme = MapDef['theme'];
const PARTICLE_COUNT = 34;
const PARTICLE_SPRITES: Record<Theme, 'petal' | 'leaf' | 'dot'> = {
  village: 'petal',
  field: 'dot',
  bamboo: 'leaf',
  cave: 'dot',
  storm: 'dot',
  clouds: 'petal',
  sect: 'petal',
  maple: 'leaf',
  ruin: 'dot',
  crystal: 'dot',
  harbor: 'dot',
  sea: 'dot',
};
const FIREFLY_TINTS: Partial<Record<Theme, number>> = {
  bamboo: 0xd8ff7a,
  cave: 0x8ab0ff,
  crystal: 0x7ff0e4,
  ruin: 0xff7a5a,
  sea: 0x9ff4ff,
};
const BUTTERFLY_TINTS = [0xffd46a, 0x9fdcff, 0xffb0cc];
const SUNLIT_THEMES: Theme[] = ['bamboo', 'clouds', 'maple'];
const DARKNESS: Partial<Record<Theme, number>> = { cave: 1, crystal: 0.5, ruin: 0.4 };

interface Critter {
  image: SceneImage;
  x: number;
  y: number;
  phase: number;
  speed: number;
}

export class Ambience {
  private particles: { image: SceneImage; vx: number; vy: number; phase: number }[] = [];
  private birds: Critter[] = [];
  private butterflies: Critter[] = [];
  private fireflies: Critter[] = [];
  private lightRays: SceneImage[] = [];
  private readonly darkness: SceneImage;
  constructor(private scene: WorldScene) {
    this.darkness = scene.add.image(0, 0, particleTexture('vignette')).setDepth(50).setVisible(false);
  }

  build(map: MapDef) {
    this.destroy();
    const { theme } = map;
    const tint = parseHexColor(PALETTES[theme].particle);
    this.addParticles(theme, tint);
    if (!isGloomy(theme)) {
      this.addBirds();
    }
    if (!isGloomy(theme) && !isSeaside(theme)) {
      this.addButterflies(map);
    }
    const fireflyTint = FIREFLY_TINTS[theme];
    if (fireflyTint) {
      this.addFireflies(map, fireflyTint);
    }
    if (SUNLIT_THEMES.includes(theme)) {
      for (let i = 0; i < 5; i++) {
        const ray = this.scene.add.image(0, 0, particleTexture('sunRay')).setDepth(6).setBlendMode('ADD').setTint(tint);
        this.lightRays.push(ray.setOrigin(0.5, 0));
      }
    }
    this.darkness.setVisible(theme in DARKNESS).setAlpha(DARKNESS[theme] ?? 1);
  }
  private destroy() {
    const critters = [...this.birds, ...this.butterflies, ...this.fireflies];
    for (const image of [...[...this.particles, ...critters].map(item => item.image), ...this.lightRays]) {
      image.destroy();
    }
    this.particles = [];
    this.birds = [];
    this.butterflies = [];
    this.fireflies = [];
    this.lightRays = [];
  }
  private addParticles(theme: Theme, tint: number) {
    const { scene } = this;
    const sprite = PARTICLE_SPRITES[theme];
    // nơi âm u thì bụi bay lên, ngoài trời thì hoa lá rơi xuống
    const isRising = isGloomy(theme);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const image = scene.add
        .image(Math.random() * scene.viewWidth, Math.random() * scene.viewHeight, particleTexture(sprite))
        .setTint(tint)
        .setAlpha(0.3 + Math.random() * 0.5)
        .setDepth(i % 3 ? 7 : 42)
        .setScale(sprite === 'dot' ? 0.34 + Math.random() * 0.4 : 1);
      this.particles.push({
        image,
        vx: isRising ? 4 : 10 + Math.random() * 16,
        vy: isRising ? -6 - Math.random() * 10 : 8 + Math.random() * 14,
        phase: Math.random() * 6,
      });
    }
  }
  /** Hai đôi chim bay ở hai độ cao. */
  private addBirds() {
    for (let i = 0; i < 4; i++) {
      const pair = i >> 1;
      const place = i % 2;
      this.birds.push({
        image: this.scene.add.image(0, 0, effectTexture('bird'), 0).setScrollFactor(0).setDepth(-88),
        x: Math.random() * 900 - 200 + place * 14,
        y: 40 + pair * 30 + place * 7,
        phase: Math.random() * 6,
        speed: 13 + pair * 5,
      });
    }
  }
  private addButterflies(map: MapDef) {
    for (let i = 0; i < 5; i++) {
      this.butterflies.push({
        image: this.scene.add
          .image(0, 0, effectTexture('butterfly'), 0)
          .setDepth(33)
          .setTint(BUTTERFLY_TINTS[i % 3]),
        x: Math.random() * map.tiles.w * TILE,
        y: 0,
        phase: Math.random() * 60,
        speed: 0.6 + Math.random() * 0.5,
      });
    }
  }
  private addFireflies(map: MapDef, tint: number) {
    for (let i = 0; i < 16; i++) {
      this.fireflies.push({
        image: this.scene.add
          .image(0, 0, particleTexture('glow'))
          .setDepth(33)
          .setBlendMode('ADD')
          .setTint(tint)
          .setScale(0.14),
        x: Math.random() * map.tiles.w * TILE,
        y: (0.35 + Math.random() * 0.6) * map.tiles.h * TILE,
        phase: Math.random() * 60,
        speed: 0.4 + Math.random() * 0.5,
      });
    }
  }

  update(dt: number, gust: number) {
    this.moveParticles(dt, gust);
    this.moveBirds();
    this.moveButterflies(dt);
    this.moveFireflies();
    this.moveLightRays();
    if (this.darkness.visible) {
      const { playerX, playerY, viewWidth } = this.scene;
      this.darkness.setPosition(playerX, playerY - 14).setDisplaySize(viewWidth * 2.1, viewWidth * 2.1);
    }
  }
  /** Hạt nào ra khỏi khung hình thì quay lại ở mép đối diện. */
  private moveParticles(dt: number, gust: number) {
    const { clock, viewLeft, viewTop, viewWidth, viewHeight } = this.scene;
    for (const { image, vx, vy, phase } of this.particles) {
      image.x += (vx * gust + Math.sin(clock * 1.5 + phase) * 9) * dt;
      image.y += vy * dt;
      if (image.texture.key !== particleTexture('dot')) {
        image.rotation = Math.sin(clock * 2 + phase) * 0.9;
      }
      if (image.x > viewLeft + viewWidth + 8) {
        image.x -= viewWidth + 14;
      }
      if (image.x < viewLeft - 8) {
        image.x += viewWidth + 14;
      }
      if (image.y > viewTop + viewHeight + 8) {
        image.y -= viewHeight + 14;
      }
      if (image.y < viewTop - 8) {
        image.y += viewHeight + 14;
      }
    }
  }
  private moveBirds() {
    const { clock, viewLeft, viewWidth, screenLeft, screenTop } = this.scene;
    for (const { image, x, y, phase, speed } of this.birds) {
      const offset = wrap(x + clock * speed - viewLeft * 0.06, viewWidth + 500);
      // thỉnh thoảng dang cánh lượn thay vì vỗ
      const isGliding = Math.sin(clock * 0.8 + phase) > 0.45;
      image
        .setPosition(screenLeft + offset - 100, screenTop + y + Math.sin(clock * 0.6 + phase) * 5)
        .setFrame(isGliding ? 2 : loopFrame(clock + phase, 0.09, 8), false, false);
    }
  }
  /** Bướm quanh quẩn gần người chơi, bay xa quá thì xuất hiện lại ở gần. */
  private moveButterflies(dt: number) {
    const { clock, playerX, playerY, viewWidth } = this.scene;
    for (const butterfly of this.butterflies) {
      const angle = clock * butterfly.speed + butterfly.phase;
      if (!butterfly.y || Math.abs(butterfly.x - playerX) > viewWidth) {
        butterfly.x = playerX + (Math.random() - 0.5) * viewWidth * 1.6;
        butterfly.y = playerY - 30;
      }
      butterfly.y += (playerY - 34 - butterfly.y) * dt * 0.1;
      butterfly.image
        .setPosition(
          butterfly.x + Math.sin(angle) * 46 + Math.sin(angle * 2.7) * 12,
          butterfly.y + Math.sin(angle * 1.9) * 16 + Math.sin(angle * 7) * 2.4,
        )
        .setFrame(Math.floor(clock / 0.06 + butterfly.phase) % 6, false, false);
    }
  }
  private moveFireflies() {
    for (const { image, x, y, phase, speed } of this.fireflies) {
      const angle = this.scene.clock * speed + phase;
      image
        .setPosition(x + Math.sin(angle) * 26, y + Math.cos(angle * 1.3) * 16)
        .setAlpha(Math.max(0, Math.sin(angle * 2.3)) * 0.9);
    }
  }
  private moveLightRays() {
    const { clock, viewLeft, viewTop, viewWidth, viewHeight } = this.scene;
    this.lightRays.forEach((ray, i) => {
      const offset = wrap(i * 137 - viewLeft * 0.5, viewWidth + 160);
      ray
        .setPosition(viewLeft + offset - 80, viewTop - 8)
        .setScale(1 + (i % 3) * 0.5, viewHeight / 200)
        .setRotation(0.32)
        .setAlpha(0.1 + 0.07 * Math.sin(clock * 0.5 + i * 1.7));
    });
  }
}
