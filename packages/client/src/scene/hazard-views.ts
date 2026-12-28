import type { Hazard } from '@ctl/shared';
import { BLOOD, TEAL } from '../effects/colors';
import { loopFrame } from './scene-kit';
import type { SceneImage } from './scene-kit';
import { effectTexture, particleTexture } from './texture-keys';
import type { WorldScene } from './world-scene';

/** Vùng nguy hiểm sắp giáng xuống: vòng trận dưới đất và thanh đếm tới lúc nổ. */
const HAZARD_COLORS: Record<Hazard['kind'], number> = {
  bolt: 0xc8b0ff,
  slam: 0xff5a48,
  sword: TEAL,
  spike: 0xffa860,
  blood: BLOOD,
  blast: 0xff8a40,
  fire: 0xff9040,
  flood: 0x58c8e8,
};
/** Nước dâng thì vẽ cả mặt sóng, không vẽ vòng trận. */
const WATER = { body: 0x2a8cb8, light: 0x7fdcf0, foam: 0xeafcff };
/** Trước khi ập tới, nước rịn lên chừng này phần chiều cao. */
const SEEP = 0.22;
const RECEDE_SECONDS = 0.3;
const WAVE_COLUMN = 8;
/** Chiều cao cột sáng báo trước đòn từ trên xuống hoặc từ dưới lên. */
const BEAM_HEIGHTS: Partial<Record<Hazard['kind'], number>> = { bolt: 240, sword: 240, blood: 150, fire: 240 };

interface HazardView {
  rune: SceneImage;
  beam: SceneImage | null;
}

export class HazardViews {
  private views = new Map<number, HazardView>();
  constructor(private scene: WorldScene) {}

  clear() {
    for (const view of this.views.values()) {
      this.destroy(view);
    }
    this.views.clear();
  }
  private destroy({ rune, beam }: HazardView) {
    rune.destroy();
    beam?.destroy();
  }
  update(dt: number) {
    const { hazards } = this.scene.gameState;
    for (const hazard of hazards) {
      if (hazard.kind === 'flood') {
        this.drawFlood(hazard);
        continue;
      }
      this.draw(hazard, this.views.get(hazard.id) ?? this.create(hazard), dt);
    }
    const liveIds = new Set(hazards.map(hazard => hazard.id));
    for (const [id, view] of this.views) {
      if (!liveIds.has(id)) {
        this.destroy(view);
        this.views.delete(id);
      }
    }
  }
  /** Mặt nước rịn lên lúc báo trước, dâng hẳn lúc sóng tới rồi rút. */
  private drawFlood({ x, y, w, h, timer, duration, linger }: Hazard) {
    const { clock, overlay } = this.scene;
    const receding = Math.max(0, 1 - Math.max(0, -timer - linger) / RECEDE_SECONDS);
    const level = timer > 0 ? SEEP * (1 - timer / duration) ** 2 : Math.min(1, SEEP - timer * 6) * receding;
    const left = Math.round(x - w / 2);
    for (let column = 0; column < w; column += WAVE_COLUMN) {
      const swell = Math.sin(column * 0.05 + clock * 5) + Math.sin(column * 0.021 - clock * 3.1);
      const height = Math.max(1, Math.round(h * level + swell * 2 * (0.4 + level)));
      const top = y - height;
      overlay
        .fillStyle(WATER.body, 0.62)
        .fillRect(left + column, top, WAVE_COLUMN, height)
        .fillStyle(WATER.light, 0.5)
        .fillRect(left + column, top + 2, WAVE_COLUMN, 2)
        .fillStyle(WATER.foam, 0.9)
        .fillRect(left + column, top, WAVE_COLUMN, 2);
    }
  }
  private create({ id, kind, x, y, w }: Hazard): HazardView {
    const { add } = this.scene;
    const color = HAZARD_COLORS[kind];
    const beamHeight = BEAM_HEIGHTS[kind];
    const rune = add.image(x, y, effectTexture('runeCircle'), 0).setDepth(17).setTint(color);
    const beam = beamHeight
      ? add
          .image(x, y, particleTexture('beam'))
          .setOrigin(0.5, 1)
          .setDepth(16)
          .setTint(color)
          .setBlendMode('ADD')
          .setDisplaySize(w, beamHeight)
      : null;
    const view = { rune, beam };
    this.views.set(id, view);
    return view;
  }
  private draw(hazard: Hazard, { rune, beam }: HazardView, dt: number) {
    const { x, y, w, kind, done } = hazard;
    const { clock, overlay } = this.scene;
    const color = HAZARD_COLORS[kind];
    const progress = 1 - Math.max(0, hazard.timer) / hazard.duration;
    rune
      .setDisplaySize(w * (1.5 - progress * 0.45), Math.max(12, w * 0.3))
      .setFrame(loopFrame(clock, 0.03, 16), false, false)
      .setAlpha(done ? 0 : 0.45 + progress * 0.55 + Math.sin(clock * 30) * 0.12 * progress);
    beam?.setAlpha(done ? 0 : 0.08 + progress * 0.3);
    if (done) return;
    if (hazard.timer <= 0) {
      rune.setAlpha(0.35);
      beam?.setAlpha(0);
    }
    overlay
      .fillStyle(color, 0.85)
      .fillRect(x - (w / 2) * progress, y, w * progress, 2)
      .lineStyle(1, color, 0.8)
      .strokeRect(x - w / 2, y - 1, w, 3);
    this.leakDebris(hazard, progress, dt);
  }
  /** Máu hoặc đất đá bắn lên lấm tấm trước khi đòn trồi lên. */
  private leakDebris({ x, y, w, kind }: Hazard, progress: number, dt: number) {
    const { effects } = this.scene;
    if (kind === 'blood' && Math.random() < dt * (10 + progress * 30)) {
      effects.sprite('dot', x + (Math.random() - 0.5) * w, y - 1, {
        tint: 0xe02848,
        vy: -20 - progress * 50,
        duration: 0.5,
        scale: 0.6,
      });
    }
    if (kind === 'spike' && Math.random() < dt * (8 + progress * 24)) {
      effects.sprite('dot', x + (Math.random() - 0.5) * w, y - 1, {
        tint: 0xb8a890,
        vy: -30 - progress * 40,
        gravity: 200,
        duration: 0.4,
        scale: 0.6,
      });
    }
  }
}
