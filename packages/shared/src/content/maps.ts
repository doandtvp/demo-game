import { ONEWAY, SOLID, EMPTY, TileMap } from '../physics';
import type { ClassId, MapId, MobId, NpcId, PropKind, Rank } from '../types';

/** Tọa độ tính theo ô 16px; y là hàng đất dưới chân. */
export interface Portal { x: number; y: number; to: MapId; tx: number; ty: number; needQuest?: string; needRealm?: 1; locked?: string; /** Cửa trong bí cảnh: mở khi đã dọn xong bấy nhiêu phòng. */ room?: number; name?: string }
export interface Prop { id: string; kind: PropKind; x: number; y: number; name: string; quest?: string; secret?: { title: string; text: string; gold?: number; stones?: number; pot?: number; item?: number } }
export interface Spawn { mob: MobId; x0: number; x1: number; y: number; n: number; quest?: string; /** Chỗ của thủ lĩnh. */ lead?: true }
/** Một phòng bí cảnh: các đợt quái nối tiếp nhau. */
export interface Room { name: string; x0: number; x1: number; y: number; at: number; waves: { mob: MobId; n: number; rank?: Rank }[][] }
export interface Place { x: number; y: number; name: string }
export interface MapDef {
  id: MapId; name: string; sub: string; levels: [number, number]; theme: 'village' | 'field' | 'bamboo' | 'cave' | 'storm' | 'clouds' | 'sect' | 'maple' | 'ruin' | 'crystal';
  safe?: boolean; allowFly?: boolean; spawn: { x: number; y: number }; tiles: TileMap;
  portals: Portal[]; /** from/until: 'q18' là từ lúc nhiệm vụ mở ra, 'q18+' là từ lúc đã nhận. */
  npcs: { id: NpcId; x: number; y: number; from?: string; until?: string; cls?: ClassId }[]; props: Prop[]; mobs: Spawn[];
  houses?: { x: number; y: number; w: number; kind: number }[]; places?: Place[];
  arena?: { x0: number; x1: number; y: number }; rooms?: Room[];
}
/** Bản đồ riêng của một người hoặc một tổ đội: mở ngay trong khu, thoát ra thì về đúng chỗ này. */
export const PRIVATE: Partial<Record<MapId, { map: MapId; x: number; y: number }>> = { do_kiep: { map: 'truc_lam', x: 108, y: 8 }, bi_canh: { map: 'tien_mon', x: 64, y: 32 } };

class Builder {
  m: TileMap;
  constructor(w: number, h: number, fill = EMPTY) { this.m = { w, h, tiles: new Uint8Array(w * h).fill(fill) }; }
  rect(x0: number, y0: number, x1: number, y1: number, t: number) {
    for (let y = Math.max(0, y0); y <= Math.min(this.m.h - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(this.m.w - 1, x1); x++) this.m.tiles[y * this.m.w + x] = t;
    return this;
  }
  fill(x0: number, y0: number, x1: number, y1: number) { return this.rect(x0, y0, x1, y1, SOLID); }
  carve(x0: number, y0: number, x1: number, y1: number) { return this.rect(x0, y0, x1, y1, EMPTY); }
  plats(...p: [number, number, number][]) { for (const [x, y, n] of p) this.rect(x, y, x + n - 1, y, ONEWAY); return this; }
  isles(...p: [number, number, number][]) {
    for (const [x, y, n] of p) for (let d = 0; d < Math.min(5, n / 3); d++) this.fill(x + d * d, y + d, x + n - 1 - d * d, y + d);
    return this;
  }
}

const thanhVan = new Builder(96, 28).fill(0, 22, 95, 27)
  .plats([13, 19, 3], [16, 16, 9], [27, 13, 4], [31, 10, 5], [44, 19, 3], [47, 16, 8]).m;

const linhDien = new Builder(178, 36).fill(0, 25, 177, 35).fill(58, 23, 74, 24)
  .plats([20, 22, 5], [27, 19, 5], [36, 22, 5], [62, 20, 6], [70, 17, 6], [78, 14, 6], [85, 9, 5], [100, 22, 6], [108, 19, 6], [116, 16, 5], [124, 13, 5])
  .carve(97, 28, 113, 30).carve(98, 25, 99, 27).plats([98, 25, 2], [97, 28, 4]).m;

const trucLam = new Builder(176, 46).fill(0, 41, 175, 45)
  .plats([28, 38, 6], [36, 35, 6], [44, 32, 7], [36, 29, 6], [28, 26, 7], [37, 23, 7], [46, 20, 16],
    [66, 38, 5], [73, 35, 14], [90, 35, 12], [80, 32, 5], [87, 29, 16],
    [36, 15, 6], [100, 24, 6], [66, 15, 5], [75, 11, 6], [86, 8, 38], [21, 23, 4], [14, 21, 5], [5, 16, 5])
  .fill(134, 36, 175, 45).m;

const hacPhong = new Builder(160, 44, SOLID)
  .carve(2, 24, 40, 33).carve(36, 28, 70, 39).carve(60, 14, 110, 27).carve(62, 14, 70, 39)
  .carve(104, 20, 126, 39).carve(126, 26, 157, 39).carve(71, 36, 84, 39).carve(20, 5, 64, 15)
  .plats([37, 37, 5], [14, 31, 4], [46, 37, 4], [50, 34, 6], [63, 37, 4], [67, 34, 4], [63, 31, 4], [62, 28, 9],
    [84, 25, 5], [90, 25, 5], [95, 22, 6], [68, 23, 4], [74, 18, 5], [66, 17, 4], [30, 12, 5], [44, 12, 5], [61, 18, 3],
    [106, 31, 5], [112, 34, 5], [106, 37, 5], [104, 28, 3], [133, 36, 5], [146, 36, 5]).m;

const doKiep = new Builder(46, 26).fill(0, 21, 45, 25).fill(0, 0, 1, 20).fill(44, 0, 45, 20)
  .plats([8, 18, 6], [32, 18, 6], [20, 15, 6]).m;

const vanHai = new Builder(142, 72)
  .isles([3, 50, 20], [30, 44, 12], [50, 52, 14], [48, 33, 10], [70, 42, 17], [72, 24, 12], [95, 48, 17], [97, 32, 15], [115, 20, 22], [20, 63, 7], [8, 14, 8], [124, 42, 16])
  .plats([36, 39, 4]).m;

const tienMon = new Builder(124, 42).fill(0, 34, 123, 41)
  .fill(14, 29, 38, 33).fill(85, 29, 109, 33).fill(39, 31, 41, 33).fill(11, 31, 13, 33).fill(82, 31, 84, 33).fill(110, 31, 112, 33).fill(52, 32, 71, 33)
  .plats([15, 25, 6], [24, 21, 9], [103, 25, 6], [91, 21, 9], [56, 28, 12], [59, 24, 6], [44, 28, 5], [75, 28, 5]).m;

const huyetLam = new Builder(178, 50).fill(0, 44, 177, 49).fill(38, 41, 58, 43).fill(84, 40, 104, 43).fill(150, 41, 177, 43)
  .plats([16, 40, 6], [24, 37, 6], [32, 34, 8], [20, 30, 6], [10, 27, 6], [44, 37, 6], [52, 33, 14], [70, 40, 5], [76, 36, 7], [84, 32, 12],
    [100, 36, 6], [108, 33, 15], [112, 29, 6], [126, 40, 6], [133, 36, 8]).m;

const coChien = new Builder(192, 52).fill(0, 44, 191, 51).fill(40, 41, 60, 43).fill(74, 39, 98, 43).fill(72, 42, 73, 43).fill(99, 42, 100, 43)
  .plats([18, 40, 5], [26, 37, 6], [44, 37, 6], [50, 33, 8], [64, 38, 6], [80, 35, 6], [88, 31, 8], [77, 27, 7], [104, 40, 5], [110, 36, 9], [120, 32, 6], [111, 28, 6],
    [158, 40, 5], [176, 40, 5]).m;

const biCanh = new Builder(200, 30, SOLID)
  .carve(2, 12, 43, 24).carve(50, 9, 95, 24).carve(102, 11, 141, 24).carve(148, 7, 197, 24)
  .plats([10, 21, 5], [20, 18, 6], [31, 21, 5], [56, 21, 5], [64, 17, 6], [76, 17, 6], [85, 21, 5], [108, 21, 5], [117, 18, 9], [130, 21, 5], [154, 21, 6], [186, 21, 6]).m;

export const MAPS: Record<MapId, MapDef> = {
  thanh_van: {
    id: 'thanh_van', name: 'Thanh Vân Thôn', sub: 'Khói bếp dưới chân mây', levels: [1, 1], theme: 'village', safe: true,
    spawn: { x: 8, y: 22 }, tiles: thanhVan,
    portals: [{ x: 93, y: 22, to: 'linh_dien', tx: 4, ty: 25, needQuest: 'q3', locked: 'Mộc Lão dặn chưa được ra khỏi thôn khi chưa biết tự vệ.' }],
    npcs: [
      { id: 'moc_lao', x: 23, y: 22 }, { id: 'to_linh', x: 40, y: 22 }, { id: 'dai_nguu', x: 56, y: 22 },
      { id: 'lang_van', x: 66, y: 22, from: 'q17', until: 'q18+' }, { id: 'lang_van', x: 66, y: 22, from: 'q21+' },
    ],
    props: [
      { id: 'board_tv', kind: 'board', x: 30, y: 22, name: 'Bảng treo thưởng' },
      { id: 's_mainha', kind: 'chest', x: 33, y: 10, name: 'Rương gỗ phủ rêu', secret: { title: 'Rương trên ngọn cổ thụ', text: 'Bên trong là chiếc còi trúc và một mẩu giấy trẻ con: "Ai leo được tới đây là đại hiệp!"', gold: 120, stones: 3 } },
    ],
    mobs: [{ mob: 'moc_nhan', x0: 72, x1: 73, y: 22, n: 1 }, { mob: 'moc_nhan', x0: 78, x1: 79, y: 22, n: 1 }],
    houses: [{ x: 16, y: 22, w: 9, kind: 0 }, { x: 36, y: 22, w: 8, kind: 1 }, { x: 47, y: 22, w: 8, kind: 2 }, { x: 60, y: 22, w: 7, kind: 0 }],
  },
  linh_dien: {
    id: 'linh_dien', name: 'Linh Điền', sub: 'Ruộng thuốc ven thôn', levels: [1, 3], theme: 'field',
    spawn: { x: 4, y: 25 }, tiles: linhDien,
    portals: [
      { x: 2, y: 25, to: 'thanh_van', tx: 90, ty: 22 },
      { x: 147, y: 25, to: 'truc_lam', tx: 4, ty: 41, needQuest: 'q8', locked: 'Sương độc phủ kín lối vào rừng trúc. Hãy hoàn thành việc trong thôn trước.' },
    ],
    npcs: [],
    props: [
      { id: 'board_ld', kind: 'board', x: 9, y: 25, name: 'Bảng treo thưởng' },
      ...([[22, 22], [29, 19], [38, 22], [65, 20], [73, 17], [81, 14], [103, 22], [111, 19]] as const).map(([x, y], i) => ({ id: `herb${i}`, kind: 'herb' as const, x, y, name: 'Linh Thảo' })),
      { id: 's_vachda', kind: 'chest', x: 126, y: 13, name: 'Hòm thuốc cũ', secret: { title: 'Hòm thuốc trên vách đá', text: 'Tên khắc trên nắp hòm: "Tô Mộc". Hẳn là phụ thân của Tô Linh từng hái thuốc nơi này.', stones: 4, pot: 3 } },
      { id: 's_hamruou', kind: 'chest', x: 111, y: 31, name: 'Rương dưới hầm', secret: { title: 'Hầm bí mật dưới ruộng', text: 'Tấm ván ruộng che một căn hầm tránh loạn. Trên vách có hình vẽ con sói đen đang nuốt mặt trăng.', gold: 200, item: 1 } },
      { id: 's_dinhcay', kind: 'stele', x: 87, y: 9, name: 'Bia đá trên cao', secret: { title: 'Bia Khai Điền', text: '"Linh mạch chảy từ Vân Hải xuống, nuôi ruộng này ba trăm năm. Kẻ nào chặn nguồn, kẻ ấy chặn trời."', stones: 5, gold: 150 } },
    ],
    mobs: [
      { mob: 'linh_thu', x0: 14, x1: 34, y: 25, n: 5 }, { mob: 'linh_thu', x0: 36, x1: 56, y: 25, n: 4 },
      { mob: 'son_tru', x0: 76, x1: 95, y: 25, n: 4 }, { mob: 'son_tru', x0: 114, x1: 142, y: 25, n: 5 },
      { mob: 'son_tru', x0: 162, x1: 170, y: 25, n: 1, lead: true },
    ],
  },
  truc_lam: {
    id: 'truc_lam', name: 'U Minh Trúc Lâm', sub: 'Gió qua kẽ lá như tiếng người', levels: [4, 6], theme: 'bamboo',
    spawn: { x: 4, y: 41 }, tiles: trucLam,
    portals: [
      { x: 2, y: 41, to: 'linh_dien', tx: 144, ty: 25 },
      { x: 146, y: 36, to: 'hac_phong', tx: 5, ty: 34, needQuest: 'q13', locked: 'Cửa động bị phong ấn. Mảnh ngọc trong rừng có lẽ là chìa khóa.' },
      { x: 121, y: 8, to: 'van_hai', tx: 7, ty: 50, needRealm: 1, locked: 'Thang mây chỉ hiện ra với người đã bước vào Trúc Cơ.' },
    ],
    npcs: [{ id: 'truc_ong', x: 53, y: 20 }, { id: 'lang_van', x: 100, y: 8, from: 'q18+', until: 'q21+' }],
    props: [
      { id: 'board_tl', kind: 'board', x: 10, y: 41, name: 'Bảng treo thưởng' },
      { id: 'stele_tl', kind: 'stele', x: 62, y: 41, name: 'Bia đá cổ', quest: 'q8' },
      { id: 'bell1', kind: 'bell', x: 68, y: 15, name: 'Chuông gió', quest: 'q11' },
      { id: 'bell2', kind: 'bell', x: 38, y: 15, name: 'Chuông gió', quest: 'q11' },
      { id: 'bell3', kind: 'bell', x: 102, y: 24, name: 'Chuông gió', quest: 'q11' },
      { id: 'jade1', kind: 'jade', x: 139, y: 36, name: 'Mảnh ngọc phát sáng', quest: 'q12' },
      { id: 'altar', kind: 'altar', x: 110, y: 8, name: 'Vọng Thiên Đài' },
      { id: 's_toxanh', kind: 'chest', x: 7, y: 16, name: 'Tổ chim cổ', secret: { title: 'Tổ chim trên ngọn trúc già', text: 'Trong tổ có mấy viên linh tinh lấp lánh. Chủ tổ hẳn thích đồ sáng.', stones: 8 } },
      { id: 's_mothung', kind: 'stele', x: 98, y: 29, name: 'Mộ gió', secret: { title: 'Mộ gió vô danh', text: '"Nơi này yên nghỉ kiếm khách đã một mình chặn Lang Vương ba ngày. Không ai biết tên."', item: 2, gold: 250 } },
    ],
    mobs: [
      { mob: 'truc_yeu', x0: 14, x1: 34, y: 41, n: 4 }, { mob: 'truc_yeu', x0: 38, x1: 58, y: 41, n: 4 },
      { mob: 'truc_yeu', x0: 76, x1: 130, y: 41, n: 6 },
      { mob: 'thanh_xa', x0: 73, x1: 86, y: 35, n: 2 }, { mob: 'thanh_xa', x0: 90, x1: 101, y: 35, n: 2 }, { mob: 'thanh_xa', x0: 87, x1: 102, y: 29, n: 3 },
      { mob: 'truc_yeu', x0: 161, x1: 168, y: 36, n: 1, lead: true },
    ],
  },
  hac_phong: {
    id: 'hac_phong', name: 'Hắc Phong Động', sub: 'Nơi gió không bao giờ ngủ', levels: [7, 10], theme: 'cave',
    spawn: { x: 5, y: 34 }, tiles: hacPhong,
    portals: [{ x: 3, y: 34, to: 'truc_lam', tx: 143, ty: 36 }],
    npcs: [],
    props: [
      { id: 'board_hp', kind: 'board', x: 9, y: 34, name: 'Bảng treo thưởng' },
      { id: 'lamp1', kind: 'lamp', x: 15, y: 31, name: 'Linh đăng', quest: 'q13' },
      { id: 'lamp2', kind: 'lamp', x: 53, y: 34, name: 'Linh đăng', quest: 'q13' },
      { id: 'lamp3', kind: 'lamp', x: 98, y: 22, name: 'Linh đăng', quest: 'q13' },
      { id: 's_hocda', kind: 'chest', x: 82, y: 40, name: 'Hòm sắt gỉ', secret: { title: 'Hốc đá cuối hang', text: 'Đồ tiếp tế của một đội thợ săn. Lá thư dở dang: "Có người áo đỏ đã vào hang trước chúng ta..."', stones: 8, pot: 5 } },
      { id: 's_gacxep', kind: 'stele', x: 76, y: 18, name: 'Bích họa', secret: { title: 'Bích họa trên gác đá', text: 'Bức vẽ chín tầng trời, tầng cuối bị cào nát. Dưới chân tranh là dấu tay còn mới.', stones: 10, gold: 400 } },
    ],
    mobs: [
      { mob: 'hac_bien', x0: 12, x1: 34, y: 34, n: 4 }, { mob: 'hac_bien', x0: 44, x1: 60, y: 40, n: 4 },
      { mob: 'hac_lang', x0: 72, x1: 102, y: 28, n: 6 }, { mob: 'hac_lang', x0: 107, x1: 122, y: 40, n: 3 },
      { mob: 'hac_bien', x0: 28, x1: 48, y: 16, n: 1, lead: true },
      { mob: 'lang_vuong', x0: 141, x1: 143, y: 40, n: 1, quest: 'q16' },
    ],
    arena: { x0: 128, x1: 157, y: 40 },
  },
  do_kiep: {
    id: 'do_kiep', name: 'Độ Kiếp Đài', sub: 'Trời hỏi, ngươi đáp', levels: [10, 10], theme: 'storm',
    spawn: { x: 22, y: 21 }, tiles: doKiep, portals: [], npcs: [], props: [], mobs: [],
  },
  van_hai: {
    id: 'van_hai', name: 'Vân Hải Nhai', sub: 'Trên mây còn có mây', levels: [11, 12], theme: 'clouds', allowFly: true,
    spawn: { x: 7, y: 50 }, tiles: vanHai,
    portals: [
      { x: 5, y: 50, to: 'truc_lam', tx: 118, ty: 8 },
      { x: 134, y: 20, to: 'tien_mon', tx: 7, ty: 34, needQuest: 'q22+', locked: 'Mây dày che kín đường tới tiên môn. Phải có người dẫn.' },
    ],
    npcs: [],
    props: [
      { id: 'board_vh', kind: 'board', x: 10, y: 50, name: 'Bảng treo thưởng' },
      { id: 'ring1', kind: 'ring', x: 27, y: 41, name: 'Vòng linh khí', quest: 'q19' },
      { id: 'ring2', kind: 'ring', x: 43, y: 36, name: 'Vòng linh khí', quest: 'q19' },
      { id: 'ring3', kind: 'ring', x: 63, y: 30, name: 'Vòng linh khí', quest: 'q19' },
      { id: 'ring4', kind: 'ring', x: 66, y: 46, name: 'Vòng linh khí', quest: 'q19' },
      { id: 'ring5', kind: 'ring', x: 45, y: 49, name: 'Vòng linh khí', quest: 'q19' },
      { id: 'stele_ma', kind: 'stele', x: 130, y: 20, name: 'Bia ma văn', quest: 'q20' },
      { id: 's_daochim', kind: 'chest', x: 23, y: 63, name: 'Rương dưới biển mây', secret: { title: 'Đảo chìm', text: 'Dưới lớp mây dày có một hòn đảo không ai đặt tên. Giờ thì nó thuộc về ngươi.', stones: 14, item: 3 } },
      { id: 's_dinhtroi', kind: 'stele', x: 12, y: 14, name: 'Bia Cửu Thiên', secret: { title: 'Nấc thang thứ nhất', text: '"Chín tầng trời, chín lần hỏi. Người qua được tầng cuối không còn là người, cũng chẳng phải tiên."', stones: 14, gold: 600 } },
    ],
    mobs: [
      { mob: 'van_hac', x0: 30, x1: 41, y: 44, n: 3 }, { mob: 'van_hac', x0: 50, x1: 63, y: 52, n: 3 }, { mob: 'van_hac', x0: 72, x1: 83, y: 24, n: 3 },
      { mob: 'thach_linh', x0: 71, x1: 85, y: 42, n: 3 }, { mob: 'thach_linh', x0: 96, x1: 110, y: 48, n: 3 }, { mob: 'thach_linh', x0: 98, x1: 110, y: 32, n: 3 },
      { mob: 'thach_linh', x0: 128, x1: 135, y: 42, n: 1, lead: true },
    ],
  },
  tien_mon: {
    id: 'tien_mon', name: 'Hội Tiên Phong', sub: 'Hai tông một núi, ba trăm năm chưa ngã ngũ', levels: [12, 12], theme: 'sect', safe: true,
    spawn: { x: 7, y: 34 }, tiles: tienMon,
    portals: [
      { x: 3, y: 34, to: 'van_hai', tx: 131, ty: 20 },
      { x: 120, y: 34, to: 'huyet_lam', tx: 6, ty: 44, needQuest: 'q23+', locked: 'Đệ tử gác núi chặn lại: "Chưa bái sư thì chưa được xuống Huyết Phong Lâm."' },
    ],
    npcs: [
      { id: 'su_ton', x: 27, y: 29, cls: 'kiem' }, { id: 'su_ton', x: 96, y: 29, cls: 'phap' }, { id: 'lam_tich', x: 61, y: 32 },
      { id: 'to_linh', x: 47, y: 34, from: 'q24' }, { id: 'hoa_lao', x: 77, y: 34 }, { id: 'lang_van', x: 54, y: 32, from: 'q22+', until: 'q29+' }, { id: 'lang_van', x: 54, y: 32, from: 'q36+' },
    ],
    props: [
      { id: 'board_tm', kind: 'board', x: 68, y: 32, name: 'Bảng treo thưởng' },
      { id: 's_kiembia', kind: 'stele', x: 28, y: 21, name: 'Kiếm bia không chữ', secret: { title: 'Bia không chữ', text: 'Sờ kỹ mới thấy vết khắc rất mờ: "Vô Trần nợ Diệu Huyền ba vò rượu." Bên dưới, nét chữ khác: "Bốn."', stones: 16, gold: 700 } },
      { id: 's_noc', kind: 'chest', x: 95, y: 21, name: 'Hộp trên nóc điện', secret: { title: 'Hộp trên nóc Vạn Pháp Điện', text: 'Toàn giấy nháp của các đời đệ tử. Tờ trên cùng vẽ Cốc chủ với bộ râu rất dài.', stones: 12, item: 3 } },
    ],
    mobs: [{ mob: 'moc_nhan', x0: 33, x1: 34, y: 29, n: 1 }, { mob: 'moc_nhan', x0: 88, x1: 89, y: 29, n: 1 }],
    houses: [{ x: 17, y: 29, w: 16, kind: 3 }, { x: 90, y: 29, w: 16, kind: 4 }, { x: 43, y: 34, w: 8, kind: 1 }, { x: 73, y: 34, w: 8, kind: 2 }],
  },
  huyet_lam: {
    id: 'huyet_lam', name: 'Huyết Phong Lâm', sub: 'Lá đỏ không phải vì mùa thu', levels: [13, 15], theme: 'maple',
    spawn: { x: 6, y: 44 }, tiles: huyetLam,
    portals: [
      { x: 3, y: 44, to: 'tien_mon', tx: 117, ty: 34 },
      { x: 145, y: 44, to: 'co_chien', tx: 6, ty: 44, needQuest: 'q29+', locked: 'Sương máu dày tới mức không thấy bàn tay. Lăng Vân bảo chưa được đi xa hơn.' },
    ],
    npcs: [],
    props: [
      { id: 'board_hl', kind: 'board', x: 10, y: 44, name: 'Bảng treo thưởng' },
      { id: 'ken1', kind: 'cocoon', x: 35, y: 34, name: 'Kén tơ máu', quest: 'q25' }, { id: 'ken2', kind: 'cocoon', x: 62, y: 33, name: 'Kén tơ máu', quest: 'q25' }, { id: 'ken3', kind: 'cocoon', x: 92, y: 32, name: 'Kén tơ máu', quest: 'q25' },
      { id: 's_toho', kind: 'chest', x: 12, y: 27, name: 'Hang cáo cũ', secret: { title: 'Tổ cáo bỏ hoang', text: 'Lông đỏ, xương gà và một chiếc trâm bạc. Trên trâm khắc hai chữ: "Tô gia".', stones: 16, item: 4 } },
      { id: 's_luoidao', kind: 'stele', x: 115, y: 29, name: 'Bia thợ rối', secret: { title: 'Lời người thợ rối', text: '"Ta làm rối để gánh nước cho mẹ. Người áo đỏ mua hết, lắp thêm đao vào tay chúng."', stones: 16, gold: 900 } },
    ],
    mobs: [
      { mob: 'hong_ho', x0: 15, x1: 34, y: 44, n: 4 }, { mob: 'hong_ho', x0: 41, x1: 56, y: 41, n: 3 }, { mob: 'huyet_chu', x0: 62, x1: 81, y: 44, n: 4 }, { mob: 'huyet_chu', x0: 109, x1: 121, y: 33, n: 3 },
      { mob: 'khoi_loi', x0: 86, x1: 102, y: 40, n: 3 }, { mob: 'khoi_loi', x0: 109, x1: 138, y: 44, n: 5 }, { mob: 'hong_ho', x0: 161, x1: 169, y: 41, n: 1, lead: true },
    ],
  },
  co_chien: {
    id: 'co_chien', name: 'Cổ Chiến Trường', sub: 'Người chết ở đây chưa ai chịu nằm yên', levels: [16, 20], theme: 'ruin',
    spawn: { x: 6, y: 44 }, tiles: coChien,
    portals: [{ x: 3, y: 44, to: 'huyet_lam', tx: 142, ty: 44 }],
    npcs: [{ id: 'lang_van', x: 9, y: 44, from: 'q29+', until: 'q36+' }, { id: 'to_moc', x: 146, y: 44, from: 'q34', until: 'q36+' }],
    props: [
      { id: 'board_cc', kind: 'board', x: 13, y: 44, name: 'Bảng treo thưởng' },
      { id: 'bia1', kind: 'stele', x: 28, y: 37, name: 'Bia trận vong', quest: 'q29' }, { id: 'bia2', kind: 'stele', x: 54, y: 33, name: 'Bia trận vong', quest: 'q29' }, { id: 'bia3', kind: 'stele', x: 91, y: 31, name: 'Bia trận vong', quest: 'q29' },
      { id: 'hon1', kind: 'lamp', x: 47, y: 37, name: 'Đèn dẫn hồn', quest: 'q30' }, { id: 'hon2', kind: 'lamp', x: 83, y: 35, name: 'Đèn dẫn hồn', quest: 'q30' }, { id: 'hon3', kind: 'lamp', x: 115, y: 36, name: 'Đèn dẫn hồn', quest: 'q30' }, { id: 'hon4', kind: 'lamp', x: 123, y: 32, name: 'Đèn dẫn hồn', quest: 'q30' },
      { id: 's_ngocdung', kind: 'chest', x: 80, y: 27, name: 'Rương quân nhu', secret: { title: 'Rương của đội trinh sát', text: 'Một lá cờ gấp gọn và bức thư: "Nếu thua, xin đừng khắc tên. Khắc số thôi, cho mẹ còn hy vọng."', stones: 20, item: 5 } },
      { id: 's_langmo', kind: 'stele', x: 114, y: 28, name: 'Bia không tên', secret: { title: 'Trận chiến ba trăm năm trước', text: '"Huyết Nguyệt không phải giáo phái. Đó là tên thành của chúng ta, trước khi trời sập xuống."', stones: 20, gold: 1200 } },
    ],
    mobs: [
      { mob: 'am_binh', x0: 17, x1: 36, y: 44, n: 4 }, { mob: 'am_binh', x0: 42, x1: 58, y: 41, n: 3 }, { mob: 'quy_dang', x0: 62, x1: 70, y: 44, n: 3 }, { mob: 'quy_dang', x0: 77, x1: 96, y: 39, n: 4 },
      { mob: 'huyet_tu', x0: 103, x1: 124, y: 44, n: 5 }, { mob: 'huyet_tu', x0: 111, x1: 117, y: 36, n: 2 }, { mob: 'am_binh', x0: 126, x1: 131, y: 44, n: 1, lead: true },
      { mob: 'huyet_phap', x0: 170, x1: 172, y: 44, n: 1, quest: 'q35' },
    ],
    arena: { x0: 154, x1: 188, y: 44 },
  },
  bi_canh: {
    id: 'bi_canh', name: 'Kiếm Trủng Bí Cảnh', sub: 'Vạn kiếm ngủ, một rồng thức', levels: [12, 20], theme: 'crystal',
    spawn: { x: 6, y: 25 }, tiles: biCanh, npcs: [], props: [], mobs: [],
    portals: [
      { x: 3, y: 25, to: 'tien_mon', tx: 64, ty: 32, name: 'Rời bí cảnh' }, { x: 41, y: 25, to: 'bi_canh', tx: 53, ty: 25, room: 1, name: 'Vong Binh Điện', locked: 'Kiếm trận còn đang chuyển động. Hạ hết quái trong phòng đã.' },
      { x: 93, y: 25, to: 'bi_canh', tx: 105, ty: 25, room: 2, name: 'Cơ Quan Thất', locked: 'Kiếm trận còn đang chuyển động. Hạ hết quái trong phòng đã.' }, { x: 139, y: 25, to: 'bi_canh', tx: 151, ty: 25, room: 3, name: 'Long Huyệt', locked: 'Cửa đá khắc hình rồng. Con rối canh cửa phải ngã xuống trước.' },
      { x: 173, y: 25, to: 'tien_mon', tx: 64, ty: 32, room: 4, name: 'Rời bí cảnh', locked: 'Rồng còn thức, không ai ra được.' },
    ],
    rooms: [
      { name: 'Thạch Trận', x0: 9, x1: 37, y: 25, at: 6, waves: [[{ mob: 'thach_linh', n: 3 }], [{ mob: 'thach_linh', n: 2 }, { mob: 'khoi_loi', n: 1 }], [{ mob: 'khoi_loi', n: 3 }]] },
      { name: 'Vong Binh Điện', x0: 58, x1: 88, y: 25, at: 53, waves: [[{ mob: 'am_binh', n: 3 }], [{ mob: 'am_binh', n: 2 }, { mob: 'quy_dang', n: 2 }], [{ mob: 'am_binh', n: 2 }, { mob: 'quy_dang', n: 3 }]] },
      { name: 'Cơ Quan Thất', x0: 112, x1: 134, y: 25, at: 105, waves: [[{ mob: 'khoi_loi', n: 3 }], [{ mob: 'khoi_loi', n: 1, rank: 2 }]] },
      { name: 'Long Huyệt', x0: 170, x1: 178, y: 25, at: 151, waves: [[{ mob: 'giao_long', n: 1 }]] },
    ],
    arena: { x0: 149, x1: 196, y: 25 },
  },
};
/** Quãng hiện thân của thủ lĩnh trên từng bản đồ, để dán bảng và chỉ đường. */
export const leadOf = (id: MapId) => MAPS[id].mobs.find(s => s.lead);
export const MAP_ORDER: MapId[] = ['thanh_van', 'linh_dien', 'truc_lam', 'hac_phong', 'van_hai', 'tien_mon', 'huyet_lam', 'co_chien'];
export const secretsOf = (id: MapId) => MAPS[id].props.filter(p => p.secret);
