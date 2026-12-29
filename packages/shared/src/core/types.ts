export type ClassId = 'kiem' | 'phap' | 'the' | 'cung' | 'cam' | 'anh';
export type SectId = 'thien_kiem' | 'van_phap' | 'hong_hoang';
export type ElementId = 'kim' | 'moc' | 'thuy' | 'hoa' | 'tho';
export type MapId =
  | 'thanh_van'
  | 'linh_dien'
  | 'truc_lam'
  | 'hac_phong'
  | 'do_kiep'
  | 'van_hai'
  | 'tien_mon'
  | 'huyet_lam'
  | 'co_chien'
  | 'bi_canh'
  | 'vong_hai'
  | 'toai_tinh'
  | 'hai_kiep'
  | 'da_minh'
  | 'xuyen_bao'
  | 'giu_den_bien'
  | 'ngu_tinh'
  | 'tram_thien'
  | 'ky_uc'
  | 'than_lau';
/** Những bản đồ riêng đánh theo phòng, xem content/dungeons.ts. */
export type DungeonId = Extract<MapId, 'bi_canh' | 'xuyen_bao' | 'giu_den_bien' | 'ngu_tinh' | 'ky_uc' | 'than_lau'>;
export type NpcId =
  | 'moc_lao'
  | 'to_linh'
  | 'dai_nguu'
  | 'truc_ong'
  | 'lang_van'
  | 'su_ton'
  | 'lam_tich'
  | 'hoa_lao'
  | 'to_moc'
  | 'hai_ba'
  | 'lo_tam'
  | 'ca_loc'
  | 'tham_suong'
  | 'giu_den'
  | 'thanh_chu';
export type MobId =
  | 'linh_thu'
  | 'son_tru'
  | 'truc_yeu'
  | 'thanh_xa'
  | 'hac_bien'
  | 'hac_lang'
  | 'lang_vuong'
  | 'van_hac'
  | 'thach_linh'
  | 'tam_ma'
  | 'moc_nhan'
  | 'hong_ho'
  | 'huyet_chu'
  | 'khoi_loi'
  | 'am_binh'
  | 'quy_dang'
  | 'huyet_tu'
  | 'huyet_phap'
  | 'giao_long'
  | 'toai_giap_giai'
  | 'kiem_ngu'
  | 'ngao_dao'
  | 'da_quang_diep'
  | 'thuy_thu_mong_du'
  | 'diep_hau'
  | 'ngu_tinh'
  | 'tim_ca'
  | 'bach_ke'
  | 'san_ho_ve'
  | 'giao_nhan_nhac_su'
  | 'giao_nhan_hau'
  | 'tam_ma_guong'
  | 'ta_su'
  | 'vat_ao'
  | 'bong_lang_vuong'
  | 'bong_giao_long'
  | 'bong_ho_phap';
export type MobState = 'idle' | 'chase' | 'wind' | 'act' | 'rest' | 'dead';
/** 0 thường, 1 tinh anh, 2 thủ lĩnh. */
export type Rank = 0 | 1 | 2;
export type SlotId = 'vu_khi' | 'mu' | 'ao' | 'quan' | 'giay' | 'nhan' | 'ngoc' | 'phap_bao';
export const SLOTS: SlotId[] = ['vu_khi', 'mu', 'ao', 'quan', 'giay', 'nhan', 'ngoc', 'phap_bao'];
export type AttributeId = 'can' | 'linh' | 'the' | 'than';
export type StatId = 'atk' | 'hp' | 'mp' | 'def' | 'crit' | 'acc' | 'eva';
/** Cộng vào chỉ số: [số thẳng, phần trăm]. */
export type StatBonus = Partial<Record<StatId, [flat: number, pct: number]>>;
export type PropKind =
  | 'herb'
  | 'bell'
  | 'lamp'
  | 'stele'
  | 'chest'
  | 'altar'
  | 'board'
  | 'ring'
  | 'jade'
  | 'cocoon'
  | 'logbook'
  | 'coral'
  | 'lure_lamp'
  | 'furnace'
  | 'beacon'
  | 'shell'
  | 'vent'
  | 'giant_clam'
  | 'sky_shard'
  | 'glowing_child';

export interface Item {
  uid: number;
  slot: SlotId;
  tier: number;
  quality: number;
  enhanceLevel: number;
  bonusStats: [StatId, number][];
  /** Số lần hỏng dồn lại ở từng cấp, khóa là cấp đang đứng lúc ép. Tụt cấp thì vẫn còn, ép qua được mới xóa. */
  luck?: Record<number, number>;
  stonesSpent: number;
  classId?: ClassId;
  /** Đã khóa: không bán, không phân giải được cho tới khi mở khóa. */
  locked?: true;
}

export type Objective =
  | {
      type: 'talk';
      npc: NpcId;
      text: string;
      /** Lời thoại khi bước này không phải là lúc trả nhiệm vụ. */
      lines?: DialogueLine[];
    }
  | { type: 'kill'; mob: MobId; count: number; text: string }
  | { type: 'leader'; mob: MobId; count: number; text: string }
  | { type: 'dungeon'; map: DungeonId; text: string }
  | { type: 'collect'; mob: MobId; count: number; chance: number; item: string; text: string }
  | { type: 'use'; props: string[]; count: number; text: string }
  | { type: 'equip'; count: number; text: string }
  | { type: 'enhance'; slot: SlotId; level: number; text: string }
  | { type: 'allocate'; count: number; text: string }
  | { type: 'learn'; skill: number; text: string }
  /** Đầy exp ở cấp cuối của một cảnh giới. */
  | { type: 'perfect'; realm: number; text: string }
  /** Độ kiếp để rời một cảnh giới. */
  | { type: 'tribulation'; realm: number; text: string }
  | { type: 'fly'; text: string };

export interface DialogueLine {
  speaker: NpcId | 'me';
  text: string;
}
export interface Reward {
  /** Tỉ lệ exp so với lượng cần để lên cấp ở cấp của nhiệm vụ. */
  exp: number;
  gold: number;
  stones?: number;
  hpPotions?: number;
  mpPotions?: number;
  items?: { slot: SlotId; tier: number; quality: number }[];
  unlock?: 'doubleJump' | 'fly';
}
export interface Quest {
  id: string;
  chapter: number;
  title: string;
  level: number;
  giver: NpcId;
  turnIn: NpcId;
  journal: string;
  steps: Objective[];
  start: DialogueLine[];
  end: DialogueLine[];
  reward: Reward;
}

export interface Bounty {
  /** Lệnh săn thủ lĩnh. */
  leader?: true;
  mob: MobId;
  count: number;
  killed: number;
  exp: number;
  gold: number;
  stones: number;
}

export interface Character {
  /** Phiên bản định dạng dữ liệu đã lưu, xem save-migration.ts. */
  version: number;
  name: string;
  classId: ClassId;
  spiritRoot: ElementId;
  level: number;
  exp: number;
  hp: number;
  mp: number;
  attributes: Record<AttributeId, number>;
  attributePoints: number;
  skillPoints: number;
  /** Cấp từng chiêu, theo thứ tự trong CLASSES. */
  skills: number[];
  gold: number;
  stones: number;
  hpPotions: number;
  mpPotions: number;
  equipment: Partial<Record<SlotId, Item>>;
  bag: Item[];
  /** Kho đồ, chỉ mở được ở nơi an toàn. */
  storage: Item[];
  nextUid: number;
  quest: { index: number; state: 'offer' | 'active' | 'ready'; step: number; count: number; used: string[] };
  doubleJump: boolean;
  canFly: boolean;
  /** Vị trí trong bảng REALMS. */
  realm: number;
  foundSecrets: string[];
  visitedMaps: MapId[];
  bounty: Bounty | null;
  bountiesDone: number;
  tribulationCooldown: number;
  /** Lượt dùng trong ngày; day là số ngày tính theo giờ Việt Nam. */
  daily: {
    day: number;
    dungeonRuns: number;
    /** Số lần đã hạ từng thủ lĩnh, từng trùm trong ngày: hạ nhiều thì thưởng giảm. */
    bossKills: Partial<Record<MobId, number>>;
  };
  dungeonClears: number;
  leaderKills: number;
  map: MapId;
  x: number;
  y: number;
  playTime: number;
  kills: number;
  deaths: number;
}
