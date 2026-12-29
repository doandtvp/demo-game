import { isDungeonId, MAPS, nearestInteractable, npcInfo } from '@ctl/shared';
import type { ClassId, Game, Portal, Prop } from '@ctl/shared';
import { isTouch } from '../../input/controls';
import { h } from '../dom';
import type { Ui } from '../ui';
import { holdToPress } from './action-slot';
import { setText } from './live-dom';

const PROP_ACTIONS: Record<Prop['kind'], string> = {
  herb: 'Hái Linh Thảo',
  chest: 'Mở rương',
  stele: 'Đọc bia',
  lamp: 'Thắp linh đăng',
  board: 'Xem lệnh treo thưởng',
  altar: 'Bước lên đài',
  jade: 'Nhặt mảnh ngọc',
  cocoon: 'Phá kén tơ',
  bell: '',
  ring: '',
  logbook: 'Đọc nhật ký tàu',
  coral: 'Hái thuốc biển',
  lure_lamp: 'Thắp đèn mồi',
  furnace: 'Lấy sắt nung',
  beacon: 'Thắp lại đèn',
  shell: 'Nhặt lệ ngọc',
  vent: '',
  giant_clam: '',
  sky_shard: 'Áp tay vào mảnh trời',
  glowing_child: '',
};

function portalAction({ name, to }: Portal) {
  if (!name) return `Đi tới ${MAPS[to].name}`;
  return isDungeonId(to) ? `Vào ${name}` : name;
}

function interactionLabel(target: NonNullable<ReturnType<typeof nearestInteractable>>, classId: ClassId) {
  switch (target.kind) {
    case 'npc':
      return `Nói chuyện với ${npcInfo(target.npc, classId).name}`;
    case 'portal':
      return portalAction(target.portal);
    case 'prop':
      return PROP_ACTIONS[target.prop.kind];
  }
}

/** Nút tương tác, hiện khi đứng cạnh người, cổng hoặc vật. */
export class InteractButton {
  readonly element: HTMLElement;
  constructor(ui: Ui) {
    this.element = holdToPress(ui, 'interact', h('button.interact-btn', { 'data-key': isTouch ? undefined : 'E' }));
  }
  update(game: Game) {
    const isAvailable = game.deadTimer <= 0 && !game.tribulation;
    const target = isAvailable ? nearestInteractable(game) : null;
    this.element.classList.toggle('on', !!target);
    if (target) {
      setText(this.element, interactionLabel(target, game.character.classId));
    }
  }
}
