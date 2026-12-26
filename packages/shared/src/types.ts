export type ClassId = 'kiem' | 'phap';
export type Element = 'kim' | 'moc' | 'thuy' | 'hoa' | 'tho';
export type MapId = 'thanh_van' | 'linh_dien' | 'truc_lam' | 'hac_phong' | 'do_kiep' | 'van_hai' | 'tien_mon' | 'huyet_lam' | 'co_chien' | 'bi_canh';
export type NpcId = 'moc_lao' | 'to_linh' | 'dai_nguu' | 'truc_ong' | 'lang_van' | 'su_ton' | 'lam_tich' | 'hoa_lao' | 'to_moc';
export type MobId = 'linh_thu' | 'son_tru' | 'truc_yeu' | 'thanh_xa' | 'hac_bien' | 'hac_lang' | 'lang_vuong' | 'van_hac' | 'thach_linh' | 'tam_ma' | 'moc_nhan'
  | 'hong_ho' | 'huyet_chu' | 'khoi_loi' | 'am_binh' | 'quy_dang' | 'huyet_tu' | 'huyet_phap' | 'giao_long';
/** 0 thường, 1 tinh anh, 2 thủ lĩnh. */
export type Rank = 0 | 1 | 2;
export type Slot = 'vu_khi' | 'mu' | 'ao' | 'quan' | 'giay' | 'nhan' | 'ngoc' | 'phap_bao';
export const SLOTS: Slot[] = ['vu_khi', 'mu', 'ao', 'quan', 'giay', 'nhan', 'ngoc', 'phap_bao'];
export type PotKey = 'can' | 'linh' | 'the' | 'than';
export type StatKey = 'atk' | 'hp' | 'mp' | 'def' | 'crit' | 'acc' | 'eva';
export type PropKind = 'herb' | 'bell' | 'lamp' | 'stele' | 'chest' | 'altar' | 'board' | 'ring' | 'jade' | 'cocoon';

export interface Item {
  uid: number; slot: Slot; tier: number; quality: number; plus: number;
  subs: [StatKey, number][]; /** Số lần hỏng dồn lại ở từng cấp, khóa là cấp đang đứng lúc ép. Tụt cấp thì vẫn còn, ép qua được mới xóa. */ luck?: Record<number, number>; spent: number; cls?: ClassId;
}

export type Objective =
  | { type: 'talk'; npc: NpcId; text: string; /** Lời thoại khi bước này không phải là lúc trả nhiệm vụ. */ lines?: Line[] }
  | { type: 'kill'; mob: MobId; n: number; text: string }
  | { type: 'lead'; mob: MobId; n: number; text: string }
  | { type: 'dungeon'; text: string }
  | { type: 'collect'; mob: MobId; n: number; chance: number; item: string; text: string }
  | { type: 'use'; props: string[]; n: number; text: string }
  | { type: 'equip'; n: number; text: string }
  | { type: 'enhance'; slot: Slot; plus: number; text: string }
  | { type: 'allocate'; n: number; text: string }
  | { type: 'learn'; skill: number; text: string }
  | { type: 'perfect'; text: string }
  | { type: 'tribulation'; text: string }
  | { type: 'fly'; text: string };

export interface Line { who: NpcId | 'me'; text: string }
export interface Reward {
  /** Tỉ lệ exp so với lượng cần để lên cấp ở cấp của nhiệm vụ. */
  exp: number; gold: number; stones?: number; hpPot?: number; mpPot?: number;
  items?: { slot: Slot; tier: number; quality: number }[]; unlock?: 'doubleJump' | 'fly';
}
export interface Quest {
  id: string; chapter: number; title: string; level: number; giver: NpcId; turnIn: NpcId;
  journal: string; steps: Objective[]; start: Line[]; end: Line[]; reward: Reward;
}

export interface Bounty { /** Lệnh săn thủ lĩnh. */ lead?: true; mob: MobId; n: number; done: number; exp: number; gold: number; stones: number }

export interface Character {
  v: 1; name: string; cls: ClassId; root: Element;
  level: number; exp: number; hp: number; mp: number;
  pot: Record<PotKey, number>; free: number; skillPts: number; /** Cấp từng chiêu, theo thứ tự trong CLASSES. */ skills: number[];
  gold: number; stones: number; hpPot: number; mpPot: number;
  equip: Partial<Record<Slot, Item>>; bag: Item[]; nextUid: number;
  quest: { i: number; state: 'offer' | 'active' | 'ready'; step: number; count: number; used: string[] };
  doubleJump: boolean; canFly: boolean; realm: 0 | 1;
  secrets: string[]; seen: MapId[]; bounty: Bounty | null; bounties: number; tribWait: number;
  /** Lượt dùng trong ngày; day là số ngày tính theo giờ Việt Nam. */ daily: { day: number; dungeon: number }; clears: number; leads: number;
  map: MapId; x: number; y: number; playTime: number; kills: number; deaths: number;
}
