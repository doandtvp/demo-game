import type { MapId } from '../../core/types';
import { biCanh } from './bi-canh';
import { coChien } from './co-chien';
import { daMinh } from './da-minh';
import { doKiep } from './do-kiep';
import { giuDenBien } from './giu-den-bien';
import { hacPhong } from './hac-phong';
import { haiKiep } from './hai-kiep';
import { huyetLam } from './huyet-lam';
import { kyUc } from './ky-uc';
import { linhDien } from './linh-dien';
import type { MapDef } from './map-types';
import { nguTinh } from './ngu-tinh';
import { thanLau } from './than-lau';
import { thanhVan } from './thanh-van';
import { tienMon } from './tien-mon';
import { toaiTinh } from './toai-tinh';
import { tramThien } from './tram-thien';
import { trucLam } from './truc-lam';
import { vanHai } from './van-hai';
import { vongHai } from './vong-hai';
import { xuyenBao } from './xuyen-bao';

/** Mọi bản đồ. Thứ tự các dòng dưới đây là mã số bản đồ trong gói tin: thêm mới thì thêm vào cuối. */
export const MAPS: Record<MapId, MapDef> = {
  thanh_van: thanhVan,
  linh_dien: linhDien,
  truc_lam: trucLam,
  hac_phong: hacPhong,
  do_kiep: doKiep,
  van_hai: vanHai,
  tien_mon: tienMon,
  huyet_lam: huyetLam,
  co_chien: coChien,
  bi_canh: biCanh,
  vong_hai: vongHai,
  toai_tinh: toaiTinh,
  hai_kiep: haiKiep,
  da_minh: daMinh,
  xuyen_bao: xuyenBao,
  giu_den_bien: giuDenBien,
  ngu_tinh: nguTinh,
  tram_thien: tramThien,
  ky_uc: kyUc,
  than_lau: thanLau,
};
export const isMapId = (value: unknown): value is MapId => typeof value === 'string' && Object.hasOwn(MAPS, value);
/** Bản đồ riêng của một người hoặc một tổ đội: mở ngay trong khu, thoát ra thì về đúng chỗ này. */
export const PRIVATE_MAPS: Partial<Record<MapId, { map: MapId; x: number; y: number }>> = {
  do_kiep: { map: 'truc_lam', x: 144, y: 8 },
  bi_canh: { map: 'tien_mon', x: 64, y: 32 },
  hai_kiep: { map: 'toai_tinh', x: 95, y: 40 },
  xuyen_bao: { map: 'vong_hai', x: 81, y: 28 },
  giu_den_bien: { map: 'da_minh', x: 60, y: 16 },
  ngu_tinh: { map: 'da_minh', x: 60, y: 16 },
  ky_uc: { map: 'tien_mon', x: 64, y: 32 },
  than_lau: { map: 'tram_thien', x: 106, y: 94 },
};
/** Quãng hiện thân của thủ lĩnh trên từng bản đồ, để dán bảng và chỉ đường. */
export const leaderSpawnOf = (id: MapId) => MAPS[id].spawns.find(spawn => spawn.leader);
export const MAP_ORDER: MapId[] = [
  'thanh_van',
  'linh_dien',
  'truc_lam',
  'hac_phong',
  'van_hai',
  'tien_mon',
  'huyet_lam',
  'co_chien',
  'vong_hai',
  'toai_tinh',
  'da_minh',
  'tram_thien',
];
export const secretPropsOf = (id: MapId) => MAPS[id].props.filter(prop => prop.secret);
