import type { Game } from '@ctl/shared';
import { isTouch } from '../../input/controls';
import { h } from '../dom';
import type { Ui } from '../ui';
import { ActionBar } from './action-bar';
import { DefeatScreen, LowHealthGlow } from './defeat-screen';
import { BossBar, DungeonBar, TribulationTitle } from './encounter-bars';
import { FarmChip } from './farm-chip';
import { Hints } from './hints';
import { InteractButton } from './interact-button';
import { createJoystick } from './joystick';
import { MainMenu } from './main-menu';
import { Minimap } from './minimap';
import { PlayerCard } from './player-card';
import { BountyLine, QuestTracker } from './quest-tracker';

/** Một phần của HUD, được gọi cập nhật mỗi khung hình. */
interface HudPart {
  readonly element: HTMLElement;
  update(game: Game): void;
}

/** Mọi thứ nổi trên cảnh trong lúc chơi. Dựng lại mỗi lần vào game. */
export class Hud {
  readonly element = h('div.hud');
  defeatScreen = new DefeatScreen();
  private parts: HudPart[] = [];
  private farmChip: FarmChip | null = null;
  private hints = new Hints();

  constructor(private ui: Ui) {
    // nút trên HUD không giữ tiêu điểm, kẻo phím cách bấm lại nút
    this.element.addEventListener('click', () => (document.activeElement as HTMLElement | null)?.blur());
  }

  build() {
    const { ui } = this;
    const { app, social } = ui;
    const part = <T extends HudPart>(created: T) => {
      this.parts.push(created);
      return created.element;
    };
    this.parts = [];
    this.farmChip = new FarmChip(ui);
    const playerCard = new PlayerCard(() => ui.togglePanel('stats'));
    this.parts.push(playerCard);
    const minimap = part(new Minimap(app, () => ui.togglePanel('map')));
    // thứ tự dưới đây cũng là thứ tự mà CSS dựa vào để dời các thanh tránh nhau
    this.element.replaceChildren(
      playerCard.element,
      playerCard.expLine,
      h('div.hud-right', {}, minimap, part(new QuestTracker(app)), part(new BountyLine())),
      part(new DungeonBar()),
      part(new BossBar()),
      part(new TribulationTitle()),
      part(new InteractButton(ui)),
      this.hints.element,
      part(new MainMenu(ui)),
      part(new ActionBar(ui, this.farmChip.button)),
      ...(isTouch ? [createJoystick(app.controls.stick)] : []),
      part(new LowHealthGlow()),
      this.farmChip.element,
      part(this.defeatScreen),
      ...(app.link ? social.hudElements : []),
    );
    this.element.classList.toggle('online', !!app.link);
  }

  update(game: Game) {
    this.farmChip?.update();
    for (const part of this.parts) {
      part.update(game);
    }
    this.element.classList.toggle('has-two-skill-rows', ActionBar.hasTwoRows(game.character));
    this.hints.update(game, this.ui.isBlocking);
  }

  /** Mờ bớt các nút khi có bảng hoặc hội thoại che phía trước. */
  setBehindModal(isBehind: boolean) {
    this.element.classList.toggle('behind-modal', isBehind);
  }
}
