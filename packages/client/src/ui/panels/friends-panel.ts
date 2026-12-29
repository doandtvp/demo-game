import { CLASSES, MAX_PARTY_SIZE, ZONE_CAPACITY } from '@ctl/shared';
import type { ClassId, PartyMember, RemotePlayer, ZoneSummary } from '@ctl/shared';
import type { Link } from '../../network/link';
import { h, img } from '../dom';
import type { Child } from '../dom';
import { heroPortrait } from '../hero-portrait';
import { describePlace } from '../social/party-list';
import { Panel } from './panel';

const MAX_LISTED_NEIGHBORS = 12;
const MAX_LISTED_ONLINE = 20;

interface Person {
  name: string;
  classId: ClassId;
  level: number;
}

/** Đạo hữu: tổ đội, người ở gần, người đang chơi ở nơi khác và danh sách khu. */
export class FriendsPanel extends Panel {
  private renderedNeighbors = '';

  private get social() {
    return this.ui.social;
  }
  private get isLeader() {
    const { party } = this.social;
    return !party || party.leader === this.app.link?.characterId;
  }

  render(): Child[] {
    const { link } = this.app;
    if (!link) return [];
    return [
      h('div.column.grow', {}, ...this.renderParty(link), ...this.renderNeighbors(), ...this.renderOnline(link)),
      h('div.column.side-column', {}, ...this.renderZones(link)),
    ];
  }

  /** Vẽ lại khi có người tới, đi hoặc đổi tổ đội. */
  refreshNeighbors() {
    const key = this.social
      .nearbyPlayers()
      .map(player => player.id + player.partyId)
      .join();
    if (key !== this.renderedNeighbors) {
      this.renderedNeighbors = key;
      this.ui.renderPanel();
    }
  }

  private renderParty({ characterId }: Link) {
    const { party } = this.social;
    const leave = () => void this.social.partyAction('leave');
    return [
      h(
        'div.row.spread',
        {},
        h('h3', {}, party ? `Tổ đội ${party.members.length}/${MAX_PARTY_SIZE}` : 'Tổ đội'),
        party && h('button.btn', { onclick: leave }, 'Rời đội'),
      ),
      ...(party
        ? party.members.map(member => this.renderMember(member, member.id === party.leader, member.id === characterId))
        : [h('p.muted', {}, 'Chưa có đội. Mỗi đồng đội thêm 15% exp.')]),
    ];
  }

  private renderMember(member: PartyMember, isMemberLeader: boolean, isMe: boolean) {
    const place = describePlace(member);
    const status = place ? place + (isMemberLeader ? '. Đội trưởng' : '') : 'Đang ngoại tuyến';
    const kick = () => void this.social.partyAction('kick', member.id);
    return h(
      'div.person-row',
      {},
      ...renderPerson(member, status, 0, 0),
      this.isLeader && !isMe && h('button.btn', { onclick: kick }, 'Mời ra'),
    );
  }

  private renderNeighbors() {
    const { party } = this.social;
    const neighbors = this.social.nearbyPlayers().filter(player => !party || player.partyId !== party.id);
    const nobody = party ? 'Quanh đây không có ai ngoài đội.' : 'Quanh đây không có ai.';
    return [
      h('h3', {}, 'Người ở gần'),
      ...(neighbors.length
        ? neighbors.slice(0, MAX_LISTED_NEIGHBORS).map(player => this.renderNeighbor(player))
        : [h('p.muted', {}, nobody)]),
    ];
  }

  private renderNeighbor(player: RemotePlayer) {
    return h(
      'div.person-row',
      {},
      ...renderPerson(player, player.partyId ? 'Đã có đội' : 'Chưa có đội', player.robeTier, player.weaponTier),
      this.renderInvite(player.characterId, !!player.partyId),
    );
  }

  private renderInvite(characterId: number, hasParty: boolean) {
    const partySize = this.social.party?.members.length ?? 1;
    const canInvite = !hasParty && this.isLeader && partySize < MAX_PARTY_SIZE;
    const invite = () => void this.social.partyAction('invite', characterId);
    return canInvite && h('button.btn.gold', { onclick: invite }, 'Mời vào đội');
  }

  /** Người đang chơi mà không đứng gần, cũng không cùng đội: hai mục trên đã có họ thì thôi. */
  private renderOnline({ game }: Link) {
    const listed = new Set(this.social.party?.members.map(member => member.id));
    for (const { characterId } of game?.remotePlayers.values() ?? []) {
      listed.add(characterId);
    }
    const others = this.social.online.filter(player => !listed.has(player.id));
    if (!others.length) return [];
    return [
      h('h3', {}, `Đang chơi ở nơi khác (${others.length})`),
      ...others.slice(0, MAX_LISTED_ONLINE).map(player => {
        const status = [describePlace(player), player.hasParty && 'đã có đội'].filter(Boolean).join(', ');
        return h(
          'div.person-row',
          {},
          ...renderPerson(player, status, 0, 0),
          this.renderInvite(player.id, player.hasParty),
        );
      }),
    ];
  }

  private renderZones({ zoneNumber: currentZone }: Link) {
    const zones = [...this.social.zones];
    if (!zones.some(zone => zone.zoneNumber === currentZone)) {
      zones.push({ zoneNumber: currentZone, players: this.social.nearbyPlayers().length + 1 });
    }
    zones.sort((a, b) => a.zoneNumber - b.zoneNumber);
    const newZone = firstFreeNumber(zones.map(zone => zone.zoneNumber));
    return [
      h('h3', {}, this.game.map.name),
      ...zones.map(zone => this.renderZone(zone, zone.zoneNumber === currentZone)),
      h('button.btn', { onclick: () => void this.social.switchZone(newZone) }, `Mở khu ${newZone}`),
    ];
  }

  private renderZone({ zoneNumber, players }: ZoneSummary, isHere: boolean) {
    const isFull = players >= ZONE_CAPACITY;
    const move = () => void this.social.switchZone(zoneNumber);
    return h(
      'div.zone-row' + (isHere ? '.current' : ''),
      {},
      h('b', {}, `Khu ${zoneNumber}`),
      h('small', {}, `${players}/${ZONE_CAPACITY}`),
      isHere ? h('span', {}, 'Đang ở đây') : h('button.btn', { disabled: isFull, onclick: move }, 'Chuyển'),
    );
  }
}

const renderPerson = ({ name, classId, level }: Person, status: string, robe: number, weapon: number) => [
  img(heroPortrait(classId, robe, weapon)),
  h('div', {}, h('b', {}, name), h('small', {}, `${CLASSES[classId].name}, cấp ${level}. ${status}`)),
];

function firstFreeNumber(taken: number[]) {
  let candidate = 1;
  while (taken.includes(candidate)) {
    candidate++;
  }
  return candidate;
}
