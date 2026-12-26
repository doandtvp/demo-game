import type { NetGame } from '@ctl/shared';
import type { Point } from '../art/drawing/math';
import { createLabel } from './scene-kit';
import type { SceneLabel } from './scene-kit';
import type { WorldScene } from './world-scene';

/** Mã người nói khi chính mình nói. */
const MYSELF = 0;
const MAX_LENGTH = 42;

/** Lời trò chuyện hiện trên đầu người nói. */
export class SpeechBubbles {
  private bubbles = new Map<number, { label: SceneLabel; timeLeft: number }>();
  constructor(private scene: WorldScene) {}

  show(characterId: number, text: string) {
    this.bubbles.get(characterId)?.label.destroy();
    const letters = [...text];
    const shortText = letters.length > MAX_LENGTH ? letters.slice(0, MAX_LENGTH - 2).join('') + '…' : text;
    const label = createLabel(this.scene, shortText, 7.5, '#17302c', '#f2f7ea').setDepth(72);
    this.bubbles.set(characterId, { label, timeLeft: Math.min(7, 3 + letters.length * 0.06) });
  }
  clear() {
    for (const { label } of this.bubbles.values()) {
      label.destroy();
    }
    this.bubbles.clear();
  }
  update(game: NetGame, dt: number) {
    for (const [characterId, bubble] of this.bubbles) {
      const speaker = this.positionOf(game, characterId);
      bubble.timeLeft -= dt;
      if (bubble.timeLeft <= 0 || !speaker) {
        bubble.label.destroy();
        this.bubbles.delete(characterId);
        continue;
      }
      bubble.label
        .setPosition(speaker.x, speaker.y - (characterId === MYSELF ? 46 : 54))
        .setAlpha(Math.min(1, bubble.timeLeft * 2));
    }
  }
  private positionOf(game: NetGame, characterId: number): Point | undefined {
    if (characterId === MYSELF) return { x: this.scene.playerX, y: this.scene.playerY };
    return [...game.remotePlayers.values()].find(other => other.characterId === characterId);
  }
}
