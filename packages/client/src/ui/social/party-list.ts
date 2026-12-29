import { MAPS } from '@ctl/shared';
import type { MapId, PartyMember } from '@ctl/shared';
import { h } from '../dom';

/** Nơi một đồng đội đang đứng, dùng ở HUD và bảng Đạo hữu. */
export function describePlace({ mapId, zoneNumber }: Pick<PartyMember, 'mapId' | 'zoneNumber'>) {
  if (!mapId) return null;
  return MAPS[mapId].name + (zoneNumber ? `, khu ${zoneNumber}` : '');
}

/** Đồng đội và máu của họ, ngay dưới chân dung người chơi. */
export class PartyList {
  readonly element = h('div.party-list');
  private renderedKey = '';
  constructor(private onClick: () => void) {}

  update(members: PartyMember[], here: { mapId: MapId; zoneNumber: number }) {
    const key = JSON.stringify([members, here.zoneNumber]);
    if (key === this.renderedKey) return;
    this.renderedKey = key;
    // CSS dời các dòng báo xuống dưới danh sách này
    document.getElementById('ui')!.style.setProperty('--party-size', String(members.length));
    this.element.replaceChildren(
      ...members.map(member =>
        this.renderMate(member, member.mapId === here.mapId && member.zoneNumber === here.zoneNumber),
      ),
    );
  }

  private renderMate(member: PartyMember, isHere: boolean) {
    const { name, level, hpPercent } = member;
    return h(
      'button.party-mate' + (isHere ? '' : '.elsewhere'),
      { onclick: this.onClick },
      h('b', {}, name),
      h('small', {}, `cấp ${level}`),
      h('i', {}, h('u', { style: `transform:scaleX(${hpPercent / 100})` })),
      isHere ? null : h('small.mate-place', {}, describePlace(member) ?? 'Ngoại tuyến'),
    );
  }
}
