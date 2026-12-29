import { isReadyForTribulation, TRIBULATIONS } from '@ctl/shared';
import { miscIcon } from '../../art/icons/misc-icon';
import { chip, h } from '../dom';
import { Panel } from './panel';

/** Dặn dò trước khi bước lên đài độ kiếp. */
export class AltarPanel extends Panel {
  render() {
    const { hpPotions, mpPotions, realm } = this.character;
    const tribulation = TRIBULATIONS[realm];
    if (!tribulation) return [h('p', {}, 'Trời không còn gì để hỏi ở cảnh giới này.')];
    return [
      h(
        'div.column.grow',
        {},
        h('p', {}, `${tribulation.omen} Bước lên là không thể quay lại cho tới khi trời hỏi xong.`),
        h('ul', {}, ...tribulation.waves.map(({ advice }) => h('li', {}, advice))),
        h(
          'p.muted',
          {},
          'Sét tính theo phần trăm sinh lực nên trang bị không thay được đôi chân. Thất bại chỉ mất 10% exp, không tụt cảnh giới.',
        ),
        h('div.chips', {}, chip(miscIcon('hp'), String(hpPotions)), chip(miscIcon('mp'), String(mpPotions))),
        this.renderStartButton(),
      ),
    ];
  }

  private renderStartButton() {
    const { tribulationCooldown } = this.character;
    const isReady = isReadyForTribulation(this.character);
    const isCoolingDown = tribulationCooldown > 0;
    let label = isReady ? 'Độ kiếp' : 'Linh khí chưa viên mãn';
    if (isCoolingDown) {
      label = `Chờ ${Math.ceil(tribulationCooldown)} giây`;
    }
    return h(
      'button.btn.gold.big',
      {
        disabled: !isReady || isCoolingDown,
        onclick: () => {
          this.ui.closePanel();
          this.ui.runAndReport('tribulation', []);
        },
      },
      label,
    );
  }
}
