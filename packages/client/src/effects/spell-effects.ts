/** Phần trình diễn của chiêu thức và đòn trùm. Không đụng tới luật chơi. */
import type { ClassId, EventOf, Hazard } from '@ctl/shared';
import type { Point } from '../art/drawing/math';
import { playCast } from './cast-effects';
import type { EffectSystem } from './effect-system';
import { WORLD_EFFECTS } from './world-effects';

/** Những gì phần chiêu thức cần từ cảnh chơi. */
export interface SpellStage {
  effects: EffectSystem;
  playerPosition: () => Point;
  shake(strength: number): void;
  flash(strength: number, color: number): void;
  /** Hích máy quay một cái theo hướng đòn, tính bằng đơn vị game. */
  kick(x: number, y: number): void;
  /** Cảnh vật tối lại một nhịp, người và quái vẫn sáng; `color` để cảnh ngả màu của chiêu. */
  dim(strength: number, seconds: number, color?: number): void;
  /** Cỏ quanh đó rạp về hướng `direction`; 0 là rạp ra hai bên. */
  pressGrass(x: number, y: number, reach: number, direction: number): void;
  /** Hẹn giờ theo mili giây, tự hủy khi đã sang khu khác. */
  after(ms: number, action: () => void): void;
  findHazard(kind: Hazard['kind'], x: number): Hazard | undefined;
}

export class SpellEffects {
  constructor(readonly stage: SpellStage) {}

  /** Chiêu của một người bất kỳ. `at` trả về chỗ người đó đang đứng, alpha là độ đậm của hình. */
  cast(classId: ClassId, skill: number, at: () => Point, face: number, alpha = 1) {
    playCast(this, { classId, skill, at, face, alpha });
  }
  playEffect({ effect, x, y, radius = 30, from }: EventOf<'effect'>) {
    WORLD_EFFECTS[effect](this, x, y, radius, from);
  }

  // ---------- Những mảnh dùng chung ----------
  /** Vòng sóng lan ra tới bán kính cho trước. */
  wave(x: number, y: number, radius: number, tint: number, duration = 0.4) {
    this.stage.effects.play('shockwave', x, y, { tint, scale: radius / 57, duration, depth: 26 });
  }
  glow(x: number, y: number, scale: number, tint: number, duration = 0.25, alpha = 1) {
    this.stage.effects.sprite('glow', x, y, {
      tint,
      additive: true,
      scale,
      endScale: 1.5,
      duration,
      alpha: alpha * 0.42,
      depth: 25,
    });
  }
  /** Một cụm bụi trôi về hướng `direction` (0 là đứng yên). */
  dust(x: number, y: number, direction = 0, scale = 1) {
    this.stage.effects.play('dust', x, y, {
      vx: direction * 26,
      scale,
      depth: 27,
      scaleX: direction < 0 ? -1 : 1,
    });
  }
  /** Bụi đá hất sang hai bên. */
  spray(x: number, y: number, count: number, speed: number) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < count; i++) {
        this.stage.effects.play('dust', x + side * (8 + i * 11), y, {
          vx: side * (speed + i * 24),
          scale: 1 + i * 0.22,
          delay: i * 0.03,
          depth: 27,
          duration: 0.55,
        });
      }
    }
  }
}
