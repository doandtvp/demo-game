import { isTouch } from '../../input/controls';
import { h } from '../dom';
import { statLine } from '../item-view';
import { removalWarning, renderSaveCode } from '../save-code';
import { segmentedField, slider } from './form-controls';
import { Panel } from './panel';

const KEY_GUIDE: [keys: string, action: string][] = [
  ['A D', 'Di chuyển'],
  ['W hoặc Space', 'Nhảy, khi bay là lên'],
  ['S', 'Tụt bậc (S + nhảy), khi bay là xuống'],
  ['J (giữ)', 'Đánh'],
  ['U I O, 7 8 9', 'Kỹ năng (hoặc 1 tới 6)'],
  ['Y hoặc 0', 'Thần thông Kim Đan'],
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

const CLOCK_FORMAT = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' });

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
        this.renderCalm('Rung màn hình', 'calmShake'),
        this.renderCalm('Chớp sáng', 'calmFlash'),
        ...this.renderCloudSave(),
        ...(isTouch ? [] : this.renderKeyGuide()),
        this.renderLeave(),
      ),
    ];
  }

  private renderCalm(label: string, setting: 'calmShake' | 'calmFlash') {
    const { app } = this;
    const change = (isCalm: boolean) =>
      this.onClick(() => {
        app[setting] = isCalm;
        app.saveSettings();
      })();
    const options = [
      { value: false, label: 'Đầy đủ' },
      { value: true, label: 'Nhẹ' },
    ];
    return segmentedField(label, app[setting], options, change);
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

  private renderCloudSave() {
    const { cloud, saveSlot } = this.app;
    if (!cloud) return [];
    const status = {
      waiting: 'Vài phút một lần sẽ lưu lên mạng.',
      saved: `Đã lưu lên mạng lúc ${CLOCK_FORMAT.format(cloud.savedAt)}.`,
      failed: 'Chưa gửi lên mạng được, lát nữa tự thử lại. Máy này vẫn lưu đủ.',
      taken: 'Máy khác vừa chơi nhân vật này. Rời game rồi vào lại để chọn bản.',
    }[cloud.state];
    return [h('h3', {}, 'Mã riêng'), renderSaveCode(cloud.linkOf(saveSlot).code), h('small.muted', {}, status)];
  }

  private async askAndDelete() {
    const { app } = this;
    const { cloud, saveSlot } = app;
    if (cloud) {
      app.save();
      await cloud.upload(); // gửi nốt đoạn vừa chơi rồi mới hỏi
    }
    const { name } = app.game!.character;
    const question = cloud ? removalWarning(cloud, saveSlot, name) : 'Xóa vĩnh viễn nhân vật này?';
    if (confirm(question)) {
      app.deleteCharacter();
    }
  }

  private renderLeave() {
    const { link, cloud } = this.app;
    return h(
      'div.row.spread',
      {},
      link
        ? h('small.muted', {}, 'Thoát giữa trận, nhân vật còn đứng lại 20 giây.')
        : h(
            'button.btn.danger',
            { onclick: () => void this.askAndDelete() },
            cloud ? 'Bỏ khỏi máy này' : 'Xóa nhân vật',
          ),
      h('button.btn', { onclick: () => void this.app.quit() }, 'Rời game'),
    );
  }
}
