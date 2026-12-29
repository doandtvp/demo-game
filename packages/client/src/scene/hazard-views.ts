import type { Hazard } from '@ctl/shared';
import { effectAnimation } from '../art/effects/effect-library';
import { TAIL_RAISE_FRAMES } from '../art/effects/sea-effects';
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
  powder: 0x8cf8b0,
  spout: 0x7fd4ff,
  tail: 0x8ff0d8,
  acid: 0xd0f060,
  tear: 0xa8ecff,
};
/** Nước hay dịch vị dâng thì vẽ cả mặt sóng, không vẽ vòng trận. */
const RISING_LIQUIDS: Partial<Record<Hazard['kind'], { body: number; light: number; foam: number }>> = {
  flood: { body: 0x2a8cb8, light: 0x7fdcf0, foam: 0xeafcff },
  acid: { body: 0x7e9c1c, light: 0xcdec58, foam: 0xf8ffc8 },
};
/** Trước khi ập tới, nước rịn lên chừng này phần chiều cao. */
const SEEP = 0.22;
const RECEDE_SECONDS = 0.3;
const RUNE_DEPTH = 17;
const BEAM_DEPTH = 16;
const WAVE_COLUMN = 8;
/** Chiều cao cột sáng báo trước đòn từ trên xuống hoặc từ dưới lên. */
const BEAM_HEIGHTS: Partial<Record<Hazard['kind'], number>> = {
  bolt: 240,
  sword: 240,
  blood: 150,
  fire: 240,
  spout: 220,
  tear: 130,
};

interface HazardView {
  rune: SceneImage;
  beam: SceneImage | null;
  /** Đuôi Ngư Tinh đang giơ lên. */
  tail: SceneImage | null;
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
  private destroy({ rune, beam, tail }: HazardView) {
    rune.destroy();
    beam?.destroy();
    tail?.destroy();
  }
  update(dt: number) {
    const { hazards } = this.scene.gameState;
    for (const hazard of hazards) {
      if (RISING_LIQUIDS[hazard.kind]) {
        this.drawRisingLiquid(hazard);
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
  private drawRisingLiquid({ kind, x, y, w, h, timer, duration, linger }: Hazard) {
    const { clock, overlay } = this.scene;
    const { body, light, foam } = RISING_LIQUIDS[kind]!;
    const receding = Math.max(0, 1 - Math.max(0, -timer - linger) / RECEDE_SECONDS);
    const level = timer > 0 ? SEEP * (1 - timer / duration) ** 2 : Math.min(1, SEEP - timer * 6) * receding;
    const left = Math.round(x - w / 2);
    for (let column = 0; column < w; column += WAVE_COLUMN) {
      const swell = Math.sin(column * 0.05 + clock * 5) + Math.sin(column * 0.021 - clock * 3.1);
      const height = Math.max(1, Math.round(h * level + swell * 2 * (0.4 + level)));
      const top = y - height;
      overlay
        .fillStyle(body, 0.62)
        .fillRect(left + column, top, WAVE_COLUMN, height)
        .fillStyle(light, 0.5)
        .fillRect(left + column, top + 2, WAVE_COLUMN, 2)
        .fillStyle(foam, 0.9)
        .fillRect(left + column, top, WAVE_COLUMN, 2);
    }
  }
  private create({ id, kind, x, y, w }: Hazard): HazardView {
    const { add } = this.scene;
    const color = HAZARD_COLORS[kind];
    const beamHeight = BEAM_HEIGHTS[kind];
    const rune = add.image(x, y, effectTexture('runeCircle'), 0).setTint(color);
    const beam = beamHeight
      ? add
          .image(x, y, particleTexture('beam'))
          .setOrigin(0.5, 1)
          .setTint(color)
          .setBlendMode('ADD')
          .setDisplaySize(w, beamHeight)
      : null;
    const tail =
      kind === 'tail'
        ? add
            .image(x, y + 2, this.scene.effects.textureOf('fishTail'), 0)
            .setOrigin(0.5, effectAnimation('fishTail').originY)
            .setDepth(BEAM_DEPTH)
        : null;
    const view = { rune, beam, tail };
    this.views.set(id, view);
    return view;
  }
  private draw(hazard: Hazard, { rune, beam, tail }: HazardView, dt: number) {
    const { x, y, w, kind, done } = hazard;
    const { clock, overlay, darkness } = this.scene;
    const color = HAZARD_COLORS[kind];
    rune.setDepth(darkness.warningDepth(RUNE_DEPTH));
    beam?.setDepth(darkness.warningDepth(BEAM_DEPTH));
    const progress = 1 - Math.max(0, hazard.timer) / hazard.duration;
    rune
      .setDisplaySize(w * (1.5 - progress * 0.45), Math.max(12, w * 0.3))
      .setFrame(loopFrame(clock, 0.03, 16), false, false)
      .setAlpha(done ? 0 : 0.45 + progress * 0.55 + Math.sin(clock * 30) * 0.12 * progress);
    beam?.setAlpha(done ? 0 : 0.08 + progress * 0.3);
    const tailFrame = Math.min(TAIL_RAISE_FRAMES - 1, Math.floor(progress * TAIL_RAISE_FRAMES));
    tail?.setVisible(!done && hazard.timer > 0).setFrame(tailFrame, false, false);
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
  /** Máu hoặc đất đá bắn lên lấm tấm trước khi đòn trồi lên; phấn thì rắc từ trên xuống. */
  private leakDebris({ x, y, w, h, kind, timer }: Hazard, progress: number, dt: number) {
    const { effects } = this.scene;
    if (kind === 'powder' && timer > 0.2 && Math.random() < dt * 34) {
      effects.sprite('spark', x + (Math.random() - 0.5) * w, y - h - 10 + Math.random() * 20, {
        tint: Math.random() < 0.5 ? 0xb8ffc8 : 0xf4ffd8,
        additive: true,
        vx: (Math.random() - 0.5) * 14,
        vy: h * 1.3,
        duration: 0.7,
        fade: 'in',
      });
    }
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
