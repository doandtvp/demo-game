import { junkItems, rareJunkItems, resetCost } from '@ctl/shared';
import type { CommandName, Commands } from '@ctl/shared';
import { miscIcon } from '../../art/icons/misc-icon';
import type { SoundName } from '../../audio/sound-effects';
import { formatNumber, h, img } from '../dom';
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
  /** Nút đang chờ bấm lần thứ hai. Bấm sang việc khác hay mở lại bảng thì thôi. */
  private askingAbout = '';

  constructor(protected ui: Ui) {}

  open() {
    this.askingAbout = '';
    this.onOpen();
  }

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
      this.askingAbout = '';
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
        this.askingAbout = '';
        this.app.audio.play(sound);
        then?.(result);
        this.ui.renderPanel();
      });
  }

  /** Nút làm việc không lấy lại được: bấm lần đầu chỉ hỏi, bấm lần nữa mới làm. */
  protected renderAskingButton(question: string, content: Child[], onConfirm: () => void, disabled = false) {
    if (this.askingAbout === question) {
      return h('button.btn.danger', { disabled, onclick: onConfirm }, 'Chắc chưa? Bấm lại');
    }
    const ask = this.onClick(() => {
      this.askingAbout = question;
    });
    return h('button.btn', { disabled, onclick: ask }, ...content);
  }

  /** Dọn đồ thừa. Hết đồ thường mà còn đồ Huyền kém hơn đồ đang mặc thì hỏi dọn nốt. */
  protected renderDismantleJunkButton() {
    const rareCount = junkItems(this.character).length ? 0 : rareJunkItems(this.character).length;
    const dismantle = this.onCommand('junk', [rareCount > 0], 'click', ({ count, stones }) => {
      const message = count ? `Phân giải ${count} món, nhận ${stones} tinh thạch` : 'Không có đồ thừa';
      this.ui.toast(message, '', miscIcon('stone'));
    });
    if (rareCount) return this.renderAskingButton('junk', [`Phân giải ${rareCount} đồ Huyền`], dismantle);
    return h('button.btn', { onclick: dismantle }, 'Phân giải đồ thừa');
  }

  /** Tẩy điểm lấy vàng. Chưa cộng điểm nào thì không có gì để tẩy. */
  protected renderResetButton(kind: 'attributes' | 'skills', pointsSpent: number) {
    if (!pointsSpent) return null;
    const cost = resetCost(this.character);
    return this.renderAskingButton(
      kind,
      ['Tẩy điểm', img(miscIcon('gold')), formatNumber(cost)],
      this.onCommand('resetPoints', [kind], 'ok'),
      this.character.gold < cost,
    );
  }
}
