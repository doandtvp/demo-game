import { bountyOffers, findSpawnOf, leaderLevel, MAPS, mobName, MOBS } from '@ctl/shared';
import type { Character } from '@ctl/shared';
import { formatNumber, h } from '../dom';
import { Panel } from './panel';

/** Mã để bỏ lệnh đang nhận, thay cho thứ tự lệnh. */
const DROP_BOUNTY = -1;

/** Bảng treo thưởng: nhận hoặc bỏ lệnh săn quái. */
export class BountyPanel extends Panel {
  render() {
    const { bounty, bountiesDone } = this.character;
    return [
      h(
        'div.column.grow',
        {},
        bounty
          ? this.renderCurrent(bounty)
          : h('div', {}, ...bountyOffers(this.character, bountiesDone).map(this.renderOffer)),
        h('small.muted', {}, `Đã hoàn thành ${bountiesDone} lệnh.`),
      ),
    ];
  }

  private renderCurrent({ mob, leader, killed, count }: NonNullable<Character['bounty']>) {
    return h(
      'div.bounty-row',
      {},
      h('div', {}, h('b', {}, mobName(mob, leader ? 2 : 0)), h('small', {}, `Đã hạ ${killed}/${count}`)),
      h('button.btn', { onclick: this.onCommand('bounty', [DROP_BOUNTY]) }, 'Bỏ lệnh'),
    );
  }

  private renderOffer = (offer: ReturnType<typeof bountyOffers>[number], index: number) => {
    const { mob, leader, count, exp, gold, stones } = offer;
    const { name, level } = MOBS[mob];
    const place = MAPS[findSpawnOf(mob, !!leader)[0].map].name;
    return h(
      'div.bounty-row' + (leader ? '.leader' : ''),
      {},
      h(
        'div',
        {},
        h('b', {}, leader ? `Săn ${mobName(mob, 2)}` : `Hạ ${count} ${name}`),
        h('small', {}, leader ? `Thủ lĩnh, cấp ${leaderLevel(mob)}, ${place}` : `Cấp ${level}, ${place}`),
        h('small.good', {}, `+${formatNumber(exp)} exp, +${gold} linh tệ, +${stones} tinh thạch`),
      ),
      h('button.btn' + (index ? '' : '.gold'), { onclick: () => this.accept(index) }, 'Nhận lệnh'),
    );
  };

  private accept(index: number) {
    this.app.runCommand('bounty', [index], () => {
      this.app.audio.play('accept');
      if (this.ui.activePanel === 'board') {
        this.ui.closePanel();
      }
    });
  }
}
