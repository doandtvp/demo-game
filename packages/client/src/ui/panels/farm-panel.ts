import { ACTIVE_SKILL_COUNT, AutoFarm, CLASSES, currentGuide, mobName } from '@ctl/shared';
import type { FarmOptions, SkillDef } from '@ctl/shared';
import { miscIcon } from '../../art/icons/misc-icon';
import { skillIcon } from '../../art/icons/skill-icon';
import { h, img } from '../dom';
import { renderFarmGains } from '../farm-report';
import { segmentedField, slider, switchRow } from './form-controls';
import { Panel } from './panel';

const MAX_POTION_THRESHOLD = 90;

type FarmSwitch = 'huntElites' | 'huntLeaders' | 'pickUpDrops' | 'wearBetterItems' | 'dismantleJunk';
const SWITCHES: { option: FarmSwitch; label: string }[] = [
  { option: 'huntElites', label: 'Đánh Tinh Anh' },
  { option: 'huntLeaders', label: 'Đánh Thủ Lĩnh' },
  { option: 'pickUpDrops', label: 'Nhặt đồ rơi' },
  { option: 'wearBetterItems', label: 'Mặc đồ tốt hơn' },
  { option: 'dismantleJunk', label: 'Phân giải đồ thừa' },
];

/** Tùy chọn treo máy và những gì đã cày được. */
export class FarmPanel extends Panel {
  private gainsRow: HTMLElement | null = null;

  private get options() {
    return this.app.farming.options;
  }

  render() {
    return [
      h(
        'div.column.grow',
        {},
        this.renderPreyChoice(),
        this.renderRangeChoice(),
        this.renderPotionThresholds(),
        this.renderSkillChoice(),
        this.renderFooter(),
      ),
      h(
        'div.column.farm-switches',
        {},
        ...SWITCHES.map(({ option, label }) =>
          switchRow(label, this.options[option], () => this.change({ [option]: !this.options[option] })),
        ),
      ),
    ];
  }

  /** Cập nhật thành quả mà không vẽ lại cả bảng, để thanh trượt đang kéo không bị giật. */
  refreshGains(farm: AutoFarm) {
    if (this.gainsRow?.isConnected) {
      this.gainsRow.replaceChildren(...renderFarmGains(farm));
    }
  }

  private change(options: Partial<FarmOptions>) {
    this.onClick(() => this.app.farming.changeOptions(options))();
  }

  private renderPreyChoice() {
    const { action, mob, leader, map } = currentGuide(this.game);
    const isPreyHere = action === 'kill' && mob && map === this.game.map.id;
    const preyName = isPreyHere ? mobName(mob, leader ? 2 : 0) : 'Quái nhiệm vụ';
    return segmentedField<FarmOptions['prey']>(
      'Săn',
      this.options.prey,
      [
        { value: 'all', label: 'Mọi yêu thú' },
        { value: 'quest', label: preyName },
      ],
      prey => this.change({ prey }),
    );
  }

  private renderRangeChoice() {
    return segmentedField(
      'Phạm vi',
      this.options.stayNearby,
      [
        { value: false, label: 'Cả vùng' },
        { value: true, label: 'Quanh đây' },
      ],
      stayNearby => this.change({ stayNearby }),
    );
  }

  private renderPotionThresholds() {
    return h(
      'div.field',
      {},
      h('span', {}, 'Uống đan'),
      h(
        'div.potion-thresholds',
        {},
        this.renderPotionThreshold('Hồi Xuân Đan', 'hp', 'hpThreshold'),
        this.renderPotionThreshold('Tụ Khí Đan', 'mp', 'mpThreshold'),
      ),
    );
  }

  private renderPotionThreshold(name: string, icon: 'hp' | 'mp', option: 'hpThreshold' | 'mpThreshold') {
    const describe = (percent: number) => (percent ? `dưới ${percent}%` : 'tắt');
    const value = this.options[option];
    const text = h('b', {}, describe(value));
    return h(
      'label.field.potion-threshold',
      { title: name },
      img(miscIcon(icon)),
      slider({
        value,
        max: MAX_POTION_THRESHOLD,
        step: 5,
        label: name,
        onInput: percent => {
          text.textContent = describe(percent);
          this.app.farming.changeOptions({ [option]: percent });
        },
      }),
      text,
    );
  }

  private renderSkillChoice() {
    const { classId, skills: levels } = this.character;
    const { skills: enabled } = this.options;
    const renderSkill = (skill: SkillDef, index: number) => {
      const isLearned = levels[index] > 0;
      const toggle = () => this.change({ skills: enabled.map((isOn, other) => (other === index ? !isOn : isOn)) });
      return h(
        'button.item-cell' + (enabled[index] && isLearned ? '.on' : '.dim'),
        {
          disabled: !isLearned,
          title: skill.name,
          'aria-label': skill.name,
          'aria-pressed': String(enabled[index]),
          onclick: toggle,
        },
        img(skillIcon(classId, index)),
      );
    };
    return h(
      'div.field',
      {},
      h('span', {}, 'Chiêu'),
      h('div.farm-skills', {}, ...CLASSES[classId].skills.slice(0, ACTIVE_SKILL_COUNT).map(renderSkill)),
    );
  }

  private renderFooter() {
    const { farming } = this.app;
    const { farm } = farming;
    const refusal = AutoFarm.refusalReason(this.game);
    this.gainsRow = farm ? h('div.chips.align-start', {}, ...renderFarmGains(farm)) : null;
    const toggle = () => {
      farming.toggle();
      if (farming.farm) {
        this.ui.closePanel();
      } else {
        this.ui.renderPanel();
      }
    };
    return h(
      'div.farm-footer',
      {},
      this.gainsRow ?? h('p.muted', {}, refusal ?? this.game.map.name),
      h(
        'button.btn.big' + (farm ? '' : '.gold'),
        { disabled: !!refusal && !farm, onclick: toggle },
        farm ? 'Dừng' : 'Bắt đầu',
      ),
    );
  }
}
