import { randomBytes } from 'node:crypto';
import { MAX_PARTY_SIZE } from '@ctl/shared';
import type { PartyInfo, PartyMember, ServerMessages } from '@ctl/shared';
import type { Session } from './session';

const INVITE_LIFETIME_MS = 60_000;
/** Mất mạng lâu hơn ngần này thì rời tổ đội. */
const OFFLINE_TIMEOUT_MS = 3 * 60_000;

interface Member {
  view: PartyMember;
  /** 0 là đang trong game. */
  offlineSince: number;
}
interface Party {
  id: string;
  leader: number;
  members: Map<number, Member>;
  lastSentJson: string;
}

const partyInfo = (party: Party): PartyInfo => ({
  id: party.id,
  leader: party.leader,
  members: [...party.members.values()].map(member => member.view),
});
const inviteKey = (inviterId: number, guestId: number) => `${inviterId}>${guestId}`;

/** Tổ đội và lời mời. Mỗi người chỉ ở trong một tổ đội. */
export class Parties {
  private partyByMember = new Map<number, Party>();
  /** Lời mời → lúc hết hạn. */
  private invites = new Map<string, number>();
  constructor(private sessions: ReadonlyMap<number, Session>) {}

  // ---------- Tra cứu ----------
  idOf(characterId: number): string {
    return this.partyByMember.get(characterId)?.id ?? '';
  }
  infoOf(characterId: number): PartyInfo | null {
    const party = this.partyByMember.get(characterId);
    return party ? partyInfo(party) : null;
  }
  memberIdsOf(characterId: number): number[] {
    return [...(this.partyByMember.get(characterId)?.members.keys() ?? [])];
  }
  tell<K extends keyof ServerMessages>(characterId: number, type: K, message: ServerMessages[K]) {
    const session = this.sessions.get(characterId);
    session?.room?.tell(session, type, message);
  }

  // ---------- Vào và rời game ----------
  setOnline(characterId: number, isOnline: boolean) {
    const member = this.partyByMember.get(characterId)?.members.get(characterId);
    if (member) {
      member.offlineSince = isOnline ? 0 : Date.now();
    }
  }
  /** Chạy mỗi giây: bỏ lời mời quá hạn, bỏ người mất mạng quá lâu, gửi tình trạng mới của đồng đội. */
  tick(now: number) {
    for (const [key, expiresAt] of this.invites) {
      if (expiresAt < now) {
        this.invites.delete(key);
      }
    }
    for (const party of new Set(this.partyByMember.values())) {
      for (const [id, member] of party.members) {
        if (member.offlineSince && now - member.offlineSince > OFFLINE_TIMEOUT_MS) {
          this.leave(id);
        }
      }
      this.sync(party);
    }
  }

  // ---------- Thao tác của người chơi ----------
  /** Trả về câu báo cho người bấm, chuỗi rỗng là không cần báo gì. */
  handleAction(session: Session, action: unknown, target: unknown): string {
    const targetId = Number.isInteger(target) ? (target as number) : 0;
    switch (action) {
      case 'invite':
        return this.invite(session, targetId);
      case 'accept':
        return this.acceptInvite(session, targetId);
      case 'decline':
        return this.declineInvite(session, targetId);
      case 'leave':
        this.leave(session.characterId);
        return '';
      case 'kick':
        return this.kick(session, targetId);
      default:
        return 'Yêu cầu không hợp lệ';
    }
  }
  private invite({ characterId, character }: Session, guestId: number): string {
    const guest = this.sessions.get(guestId);
    if (!guest?.room || guestId === characterId) return 'Người này không có trong game';
    const party = this.partyByMember.get(characterId);
    if (party && party.leader !== characterId) return 'Chỉ đội trưởng được mời';
    if (party && party.members.size >= MAX_PARTY_SIZE) return `Tổ đội tối đa ${MAX_PARTY_SIZE} người`;
    if (this.partyByMember.has(guestId)) return `${guest.character.name} đã có tổ đội`;
    const key = inviteKey(characterId, guestId);
    if (this.invites.has(key)) return 'Đã mời rồi, hãy chờ trả lời';
    this.invites.set(key, Date.now() + INVITE_LIFETIME_MS);
    this.tell(guestId, 'invite', { id: characterId, name: character.name, level: character.level });
    return `Đã mời ${guest.character.name}`;
  }
  private declineInvite({ characterId, character }: Session, inviterId: number): string {
    if (this.invites.delete(inviteKey(inviterId, characterId))) {
      this.tell(inviterId, 'info', `${character.name} từ chối vào tổ đội`);
    }
    return '';
  }
  private acceptInvite({ characterId, character }: Session, inviterId: number): string {
    if (!this.invites.delete(inviteKey(inviterId, characterId))) return 'Lời mời đã hết hạn';
    if (this.partyByMember.has(characterId)) return 'Bạn đang ở trong một tổ đội khác';
    if (!this.sessions.has(inviterId)) return 'Người mời đã rời game';
    let party = this.partyByMember.get(inviterId);
    if (party && party.leader !== inviterId) return 'Lời mời đã hết hạn';
    if (party && party.members.size >= MAX_PARTY_SIZE) return 'Tổ đội đã đủ người';
    if (!party) {
      party = { id: 'p' + randomBytes(6).toString('hex'), leader: inviterId, members: new Map(), lastSentJson: '' };
      this.join(party, inviterId);
    }
    this.announce(party, `${character.name} đã vào tổ đội`);
    this.join(party, characterId);
    this.sync(party, true);
    return 'Đã vào tổ đội';
  }
  private kick({ characterId }: Session, memberId: number): string {
    const party = this.partyByMember.get(characterId);
    const canKick = party?.leader === characterId && memberId !== characterId && party.members.has(memberId);
    if (!canKick) return 'Không thực hiện được';
    this.leave(memberId);
    this.tell(memberId, 'info', 'Bạn đã bị mời khỏi tổ đội');
    return '';
  }

  // ---------- Thành viên ----------
  private join(party: Party, characterId: number) {
    party.members.set(characterId, { view: this.viewOf(characterId), offlineSince: 0 });
    this.partyByMember.set(characterId, party);
    this.refreshRoom(characterId);
  }
  private leave(characterId: number) {
    const party = this.partyByMember.get(characterId);
    if (!party) return;
    const { name } = party.members.get(characterId)!.view;
    this.removeMember(party, characterId);
    if (party.members.size < 2) {
      for (const id of [...party.members.keys()]) {
        this.removeMember(party, id);
        this.tell(id, 'info', 'Tổ đội đã giải tán');
      }
      return;
    }
    if (party.leader === characterId) {
      const members = [...party.members];
      const [newLeader] = members.find(([, member]) => !member.offlineSince) ?? members[0];
      party.leader = newLeader;
    }
    this.announce(party, `${name} đã rời tổ đội`);
    this.sync(party, true);
  }
  private removeMember(party: Party, characterId: number) {
    party.members.delete(characterId);
    this.partyByMember.delete(characterId);
    this.refreshRoom(characterId);
    this.tell(characterId, 'party', null);
  }
  private refreshRoom(characterId: number) {
    const session = this.sessions.get(characterId);
    session?.room?.refreshParty(session);
  }

  // ---------- Báo cho đồng đội ----------
  private announce(party: Party, text: string) {
    for (const id of party.members.keys()) {
      this.tell(id, 'info', text);
    }
  }
  /** Gửi tình trạng của cả đội cho từng người, chỉ khi có gì đổi. */
  private sync(party: Party, isForced = false) {
    for (const [id, member] of party.members) {
      member.view = this.viewOf(id, member.view);
    }
    const info = partyInfo(party);
    const json = JSON.stringify(info);
    if (!isForced && json === party.lastSentJson) return;
    party.lastSentJson = json;
    for (const id of party.members.keys()) {
      this.tell(id, 'party', info);
    }
  }
  /** Người ngoại tuyến thì giữ thông tin cũ, chỉ bỏ nơi đang đứng. */
  private viewOf(characterId: number, previous?: PartyMember): PartyMember {
    const session = this.sessions.get(characterId);
    if (!session) return { ...previous!, mapId: null, zoneNumber: 0 };
    const { character, room } = session;
    return {
      id: characterId,
      name: character.name,
      classId: character.classId,
      level: character.level,
      mapId: character.map,
      zoneNumber: room?.zoneNumber ?? 0,
      hpPercent: room ? room.hpPercent(session) : (previous?.hpPercent ?? 100),
    };
  }
}
