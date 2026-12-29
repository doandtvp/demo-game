/** Đồ người chơi đang cầm để ném: thỏi sắt nung, viên ngọc lệ. Thanh nhỏ trên đầu cho biết còn giữ được bao lâu. */
import { CARRIED } from '@ctl/shared';
import type { CarriedKind } from '@ctl/shared';
import type { EffectId } from '../art/effects/effect-library';
import { loopFrame } from './scene-kit';
import type { SceneImage } from './scene-kit';
import type { WorldScene } from './world-scene';

const HELD_EFFECTS: Record<CarriedKind, EffectId> = { iron: 'ironShot', pearl: 'pearlShot' };
const TIMER_WIDTH = 24;
const TIMER_COLORS: Record<CarriedKind, number> = { iron: 0xffa040, pearl: 0x7fdcff };
/** Còn ít hơn chừng này giây thì thanh nhấp nháy: ném ngay kẻo mất. */
const COOLING_SECONDS = 3;

export class HeldItem {
  private image: SceneImage | null = null;
  constructor(private scene: WorldScene) {}

  update(x: number, y: number) {
    const { carrying, carryTimer, motion } = this.scene.gameState;
    this.image?.setVisible(!!carrying);
    if (!carrying) return;
    const { effects, clock, overlay, add } = this.scene;
    this.image ??= add.image(0, 0, effects.textureOf(HELD_EFFECTS[carrying]), 0).setDepth(31).setOrigin(0.7, 0.5);
    // hình vốn vẽ cho lúc bay ngang, xoay chúc xuống thì lửa bốc lên
    this.image
      .setPosition(x + motion.face * 11, y - 15)
      .setRotation(Math.PI / 2)
      .setScale(0.62)
      .setFrame(loopFrame(clock, 0.05, 8), false, false);
    const ratio = Math.max(0, carryTimer / CARRIED[carrying].seconds);
    const isCooling = carryTimer < COOLING_SECONDS && Math.sin(clock * 16) > 0;
    overlay
      .fillStyle(0x17131f, 0.9)
      .fillRect(x - TIMER_WIDTH / 2 - 1, y - 45, TIMER_WIDTH + 2, 5)
      .fillStyle(isCooling ? 0xfff0c0 : TIMER_COLORS[carrying])
      .fillRect(x - TIMER_WIDTH / 2, y - 44, TIMER_WIDTH * ratio, 3);
  }
}
