import type { CommandName, Commands } from '@ctl/shared';
import { miscIcon } from '../../art/icons/misc-icon';
import type { SoundName } from '../../audio/sound-effects';
import { h } from '../dom';
import type { Child } from '../dom';
import type { Ui } from '../ui';

export type PanelId =
  | 'bag'
  | 'stats'
  | 'skills'
  | 'quests'
  | 'map'
  | 'forge'
  | 'shop'
  | 'board'
  | 'altar'
  | 'settings'
  | 'friends'
  | 'farm';

/** Khuôn chung của mọi bảng: trả về nội dung, phần khung và nút đóng do PanelFrame lo. */
export abstract class Panel {
  constructor(protected ui: Ui) {}

  abstract render(): Child[];
  /** Gọi mỗi lần bảng được mở, không gọi khi chỉ vẽ lại. */
  onOpen() {}

  protected get app() {
    return this.ui.app;
  }
  protected get game() {
    return this.app.game!;
  }
  protected get character() {
    return this.game.character;
  }

  /** Hàm xử lý bấm nút: làm việc, kêu một tiếng rồi vẽ lại bảng. */
  protected onClick(action: () => void) {
    return () => {
      action();
      this.app.audio.play('click');
      this.ui.renderPanel();
    };
  }

  /** Hàm xử lý bấm nút: gửi lệnh cho lõi game, có kết quả thì vẽ lại bảng. */
  protected onCommand<K extends CommandName>(
    name: K,
    args: Commands[K][0],
    sound: SoundName = 'click',
    then?: (result: Commands[K][1]) => void,
  ) {
    return () =>
      this.app.runCommand(name, args, result => {
        this.app.audio.play(sound);
        then?.(result);
        this.ui.renderPanel();
      });
  }

  protected renderDismantleJunkButton() {
    const onclick = this.onCommand('junk', [], 'click', ({ count, stones }) => {
      const message = count ? `Phân giải ${count} món, nhận ${stones} tinh thạch` : 'Không có đồ thừa';
      this.ui.toast(message, '', miscIcon('stone'));
    });
    return h('button.btn', { onclick }, 'Phân giải đồ thừa');
  }
}
