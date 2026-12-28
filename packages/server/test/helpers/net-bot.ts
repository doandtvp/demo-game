import { currentStep, DUNGEONS } from '@ctl/shared';
import type { Game, GameEvent, MapId, NetGame } from '@ctl/shared';
import { StoryBot } from '../../../shared/test/helpers/story-bot';

const SKILL_PRIORITY = [5, 2, 3, 0, 4, 6, 7, 1];
/** Nhân vật phía máy chủ mà mô phỏng cho bot mua sắm thẳng, khỏi đi qua bảng cửa hàng. */
export interface ServerSideCharacter {
  game: Game;
  markChanged(): void;
}

/** Bot chơi qua mạng: thao tác bảng gửi thành lệnh, giống hệt giao diện thật. */
export class NetBot extends StoryBot {
  sendCommand: (name: string, ...args: unknown[]) => void = () => {};
  /** Chỉ có trong mô phỏng. Bot nối socket thật thì không mua sắm. */
  serverSide?: () => ServerSideCharacter;
  readonly dungeonPhases: string[] = [];
  /** Vừa gửi một lệnh, chờ máy chủ trả lời rồi mới gửi tiếp. */
  private waitTicks = 0;
  constructor(game: NetGame) {
    super(game.character.classId, 1);
    this.game = game;
  }
  get netGame() {
    return this.game as NetGame;
  }
  attachTo(game: NetGame) {
    this.game = game;
  }
  stepNetwork(tick: number) {
    this.game.tick(this.think(tick));
    this.handleEvents();
  }

  protected override handleEvents() {
    this.waitTicks = Math.max(0, this.waitTicks - 1);
    for (const event of this.game.drainEvents()) {
      this.reactTo(event);
    }
  }
  private reactTo(event: GameEvent) {
    const { character } = this.game;
    switch (event.type) {
      case 'talk': {
        const step = currentStep(character);
        if (step?.type === 'dungeon' && DUNGEONS[step.map].gatekeeper === event.npc) {
          this.sendCommand('dungeon', step.map);
          return;
        }
        this.sendCommand('talk', event.npc);
        this.sendCommand('talk', event.npc);
        this.waitTicks = 20;
        return;
      }
      case 'dungeon':
        this.dungeonPhases.push(event.phase);
        this.dungeonClears += Number(event.phase === 'clear');
        return;
      case 'reward':
        this.recordQuest(event.result.quest.id);
        return;
      case 'board':
        if (!character.bounty) {
          this.sendCommand('bounty', 0);
        }
        return;
      case 'altar':
        this.sendCommand('tribulation');
        return;
      case 'tribulation':
        this.tribulationAttempts += Number(event.phase === 'start');
        return;
    }
  }

  protected override buyPotions() {
    const server = this.serverSide?.();
    if (!server) return;
    const clientGame = this.game;
    const { character } = server.game;
    const purse = () => `${character.gold},${character.stones}`;
    const purseBefore = purse();
    this.game = server.game;
    super.buyPotions();
    this.game = clientGame;
    if (purse() !== purseBefore) {
      server.markChanged();
    }
  }
  override spendPoints() {
    const { character } = this.game;
    if (character.attributePoints) {
      this.sendCommand('autoAllocate');
    }
    if (character.skillPoints) {
      for (const skill of SKILL_PRIORITY) {
        this.sendCommand('learn', skill);
      }
    }
  }
  protected override tidyBag() {
    this.sendCommand('equipBest');
    if (this.game.character.bag.length > 6) {
      this.sendCommand('junk');
    }
  }
  protected override teleport(map: MapId) {
    if (this.waitTicks) return;
    this.waitTicks = 30;
    this.sendCommand('travel', map);
  }
  protected override enhanceItem(uid: number) {
    if (this.waitTicks) return;
    this.waitTicks = 20;
    this.sendCommand('enhance', uid);
  }
}
