import { isTouch } from '../../input/controls';
import { h } from '../dom';
import { statLine } from '../item-view';
import { segmentedField, slider } from './form-controls';
import { Panel } from './panel';

const KEY_GUIDE: [keys: string, action: string][] = [
  ['A D', 'Di chuyển'],
  ['W hoặc Space', 'Nhảy, khi bay là lên'],
  ['S', 'Tụt bậc (S + nhảy), khi bay là xuống'],
  ['J (giữ)', 'Đánh'],
  ['U I O, 7 8 9', 'Kỹ năng (hoặc 1 tới 6)'],
  ['L hoặc Shift', 'Thân Pháp, lướt né đòn'],
  ['Q R', 'Đan dược'],
  ['E', 'Tương tác'],
  ['F', 'Ngự kiếm'],
  ['G', 'Tự chạy theo nhiệm vụ'],
  ['T', 'Bật tắt treo máy'],
  ['Tab', 'Đổi mục tiêu'],
];
const ONLINE_KEY_GUIDE: typeof KEY_GUIDE = [
  ['Enter', 'Trò chuyện'],
  ['P', 'Đạo hữu'],
];

/** Cài đặt: âm lượng, hiệu ứng, bảng phím và rời game. */
export class SettingsPanel extends Panel {
  render() {
    const { app } = this;
    const { audio } = app;
    return [
      h(
        'div.column.grow',
        {},
        this.renderVolume('Nhạc nền', audio.musicVolume, volume => audio.setVolume(volume, audio.effectsVolume)),
        this.renderVolume('Tiếng động', audio.effectsVolume, volume => audio.setVolume(audio.musicVolume, volume)),
        segmentedField(
          'Hiệu ứng',
          app.lowEffects,
          [
            { value: false, label: 'Đầy đủ' },
            { value: true, label: 'Nhẹ máy' },
          ],
          low => this.onClick(() => app.setLowEffects(low))(),
        ),
        ...(isTouch ? [] : this.renderKeyGuide()),
        app.link ? this.renderQuit() : this.renderDeleteCharacter(),
      ),
    ];
  }

  private renderVolume(label: string, volume: number, onChange: (volume: number) => void) {
    return h(
      'label.field',
      {},
      h('span', {}, label),
      slider({
        value: Math.round(volume * 100),
        max: 100,
        onInput: percent => {
          onChange(percent / 100);
          this.app.saveSettings();
        },
      }),
    );
  }

  private renderKeyGuide() {
    const rows = this.app.link ? [...KEY_GUIDE, ...ONLINE_KEY_GUIDE] : KEY_GUIDE;
    return [
      h('h3', {}, 'Phím điều khiển'),
      h('div.key-list', {}, ...rows.map(([keys, action]) => statLine(action, keys))),
    ];
  }

  private renderQuit() {
    return h(
      'div.row.spread',
      {},
      h('small.muted', {}, 'Thoát giữa trận, nhân vật còn đứng lại 20 giây.'),
      h('button.btn', { onclick: () => void this.app.quit() }, 'Rời game'),
    );
  }

  private renderDeleteCharacter() {
    const askAndDelete = () => confirm('Xóa nhân vật và chơi lại từ đầu?') && this.app.deleteCharacter();
    return h('div.row.spread', {}, h('span'), h('button.btn.danger', { onclick: askAndDelete }, 'Xóa nhân vật'));
  }
}
