import { ONEWAY, SOLID, EMPTY, TileMap } from '../physics';
import type { MapId, MobId, NpcId, PropKind } from '../types';

/** Tọa độ tính theo ô 16px; y là hàng đất dưới chân. */
export interface Portal { x: number; y: number; to: MapId; tx: number; ty: number; needQuest?: string; needRealm?: 1; locked?: string }
export interface Prop { id: string; kind: PropKind; x: number; y: number; name: string; quest?: string; secret?: { title: string; text: string; gold?: number; stones?: number; pot?: number; item?: number } }
export interface Spawn { mob: MobId; x0: number; x1: number; y: number; n: number; quest?: string }
export interface Place { x: number; y: number; name: string }
export interface MapDef {
  id: MapId; name: string; sub: string; levels: [number, number]; theme: 'village' | 'field' | 'bamboo' | 'cave' | 'storm' | 'clouds';
  safe?: boolean; allowFly?: boolean; spawn: { x: number; y: number }; tiles: TileMap;
  portals: Portal[]; /** from/until: 'q18' là từ lúc nhiệm vụ mở ra, 'q18+' là từ lúc đã nhận. */
  npcs: { id: NpcId; x: number; y: number; from?: string; until?: string }[]; props: Prop[]; mobs: Spawn[];
  houses?: { x: number; y: number; w: number; kind: number }[]; places?: Place[];
  arena?: { x0: number; x1: number; y: number };
}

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

const linhDien = new Builder(150, 36).fill(0, 25, 149, 35).fill(58, 23, 74, 24)
  .plats([20, 22, 5], [27, 19, 5], [36, 22, 5], [62, 20, 6], [70, 17, 6], [78, 14, 6], [85, 9, 5], [100, 22, 6], [108, 19, 6], [116, 16, 5], [124, 13, 5])
  .carve(97, 28, 113, 30).carve(98, 25, 99, 27).plats([98, 25, 2], [97, 28, 4]).m;

const trucLam = new Builder(150, 46).fill(0, 41, 149, 45)
  .plats([28, 38, 6], [36, 35, 6], [44, 32, 7], [36, 29, 6], [28, 26, 7], [37, 23, 7], [46, 20, 16],
    [66, 38, 5], [73, 35, 14], [90, 35, 12], [80, 32, 5], [87, 29, 16],
    [36, 15, 6], [100, 24, 6], [66, 15, 5], [75, 11, 6], [86, 8, 38], [21, 23, 4], [14, 21, 5], [5, 16, 5])
  .fill(134, 36, 149, 45).m;

const hacPhong = new Builder(160, 44, SOLID)
  .carve(2, 24, 40, 33).carve(36, 28, 70, 39).carve(60, 14, 110, 27).carve(62, 14, 70, 39)
  .carve(104, 20, 126, 39).carve(126, 26, 157, 39).carve(71, 36, 84, 39)
  .plats([37, 37, 5], [14, 31, 4], [46, 37, 4], [50, 34, 6], [63, 37, 4], [67, 34, 4], [63, 31, 4], [62, 28, 9],
    [84, 25, 5], [90, 25, 5], [95, 22, 6], [68, 23, 4], [74, 18, 5],
    [106, 31, 5], [112, 34, 5], [106, 37, 5], [104, 28, 3], [133, 36, 5], [146, 36, 5]).m;

const doKiep = new Builder(46, 26).fill(0, 21, 45, 25).fill(0, 0, 1, 20).fill(44, 0, 45, 20)
  .plats([8, 18, 6], [32, 18, 6], [20, 15, 6]).m;

const vanHai = new Builder(142, 72)
  .isles([3, 50, 20], [30, 44, 12], [50, 52, 14], [48, 33, 10], [70, 42, 17], [72, 24, 12], [95, 48, 17], [97, 32, 15], [115, 20, 22], [20, 63, 7], [8, 14, 8])
  .plats([36, 39, 4]).m;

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
    portals: [{ x: 5, y: 50, to: 'truc_lam', tx: 118, ty: 8 }],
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
    ],
  },
};
export const MAP_ORDER: MapId[] = ['thanh_van', 'linh_dien', 'truc_lam', 'hac_phong', 'van_hai'];
export const secretsOf = (id: MapId) => MAPS[id].props.filter(p => p.secret);
