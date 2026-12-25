import * as C from './character';
import { potKeys } from './formulas';
import { CLASSES, NPCS } from './content/defs';
import { MAPS } from './content/maps';
import type { Game } from './game';
import { TILE } from './physics';
import { bountyOffers, npcsOf } from './quests';
import type { MapId, NpcId, PotKey, Slot } from './types';
import { SLOTS } from './types';

export type EnhanceResult = { ok: boolean; dropped: boolean } | string;
/** Mọi thao tác trên bảng giao diện. Chơi một mình gọi thẳng, chơi mạng thì gửi lên máy chủ. */
export interface Commands {
  talk: [[npc: NpcId], { action: 'accept' | 'turnin' | 'talk' | null }];
  bounty: [[index: number], boolean]; allocate: [[k: PotKey, n: number], boolean]; autoAllocate: [[], boolean]; learn: [[i: number], boolean];
  equip: [[uid: number], boolean]; unequip: [[slot: Slot], boolean]; equipBest: [[], number]; enhance: [[uid: number], EnhanceResult];
  dismantle: [[uid: number], number]; junk: [[], { n: number; stones: number }]; sell: [[uid: number], number]; buy: [[k: 'hpPot' | 'mpPot', n: number], boolean];
  travel: [[map: MapId], string | null]; tribulation: [[], string | null]; dungeon: [[], string | null];
}
export type CmdName = keyof Commands;
export class BadCommand extends Error {}

const int = (v: unknown, lo: number, hi: number): number => { if (!Number.isInteger(v) || (v as number) < lo || (v as number) > hi) throw new BadCommand('số không hợp lệ'); return v as number; };
const one = <T extends string>(v: unknown, l: readonly T[]): T => { if (!l.includes(v as T)) throw new BadCommand('giá trị không hợp lệ'); return v as T; };
const ID = 1e9;

/** Máy chủ dùng chính hàm này nên phải coi mọi tham số là không đáng tin. */
export function runCommand(g: Game, name: string, a: readonly unknown[]): unknown {
  const c = g.c, online = !!g.host;
  const beside = (x: number, y: number) => Math.abs(g.me.x - x * TILE - 8) < 90 && Math.abs(g.me.y - y * TILE) < 60;
  const atNpc = (...ids: NpcId[]) => { if (online && !npcsOf(c, g.map).some(n => ids.includes(n.id) && beside(n.x, n.y))) throw new BadCommand('ở quá xa'); };
  const atProp = (kind: string) => { if (online && !g.map.props.some(p => p.kind === kind && beside(p.x, p.y))) throw new BadCommand('ở quá xa'); };
  if (g.gone) throw new BadCommand('đang chuyển khu');
  if (g.deadT > 0) throw new BadCommand('đang trọng thương');
  switch (name as CmdName) {
    case 'talk': { const npc = one(a[0], Object.keys(NPCS) as NpcId[]); atNpc(npc); return { action: g.confirmTalk(npc).talk.action }; }
    case 'bounty': {
      atProp('board'); const i = int(a[0], -1, 3);
      if (i < 0) { c.bounty = null; return true; }
      const o = bountyOffers(c, c.bounties)[i]; if (!o || c.bounty) return false;
      g.acceptBounty(o); return true;
    }
    case 'allocate': return g.allocate(one(a[0], potKeys as PotKey[]), int(a[1], 1, 999));
    case 'autoAllocate': { const f = c.free, main = CLASSES[c.cls].main; if (!f) return false; g.allocate(main, Math.round(f * 0.5)); g.allocate('the', Math.round(f * 0.35)); g.allocate('than', c.free); return true; }
    case 'learn': return g.learn(int(a[0], 0, 7));
    case 'equip': return g.equip(int(a[0], 1, ID));
    case 'unequip': return g.unequip(one(a[0], SLOTS));
    case 'equipBest': return g.equipBest();
    case 'enhance': atNpc('dai_nguu', 'hoa_lao'); return g.enhance(int(a[0], 1, ID));
    case 'dismantle': return C.dismantle(c, int(a[0], 1, ID));
    case 'junk': return C.dismantleJunk(c);
    case 'sell': return C.sell(c, int(a[0], 1, ID));
    case 'buy': atNpc('to_linh'); return C.buyPotion(c, one(a[0], ['hpPot', 'mpPot'] as const), int(a[1], 1, 30));
    case 'travel': return g.travel(one(a[0], Object.keys(MAPS) as MapId[]));
    case 'tribulation': atProp('altar'); return g.startTrib();
    case 'dungeon': atNpc('lam_tich'); return g.openDungeon();
    default: throw new BadCommand('lệnh lạ');
  }
}
