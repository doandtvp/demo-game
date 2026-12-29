import type { MobId } from '@ctl/shared';
import { amBinh } from './am-binh';
import { bachKe } from './bach-ke';
import { daQuangDiep } from './da-quang-diep';
import { diepHau } from './diep-hau';
import { giaoLong } from './giao-long';
import { giaoNhanHau } from './giao-nhan-hau';
import { giaoNhanNhacSu } from './giao-nhan-nhac-su';
import { hacBien } from './hac-bien';
import { hacLang } from './hac-lang';
import { hongHo } from './hong-ho';
import { huyetChu } from './huyet-chu';
import { huyetPhap } from './huyet-phap';
import { huyetTu } from './huyet-tu';
import { khoiLoi } from './khoi-loi';
import { kiemNgu } from './kiem-ngu';
import { langVuong } from './lang-vuong';
import { linhThu } from './linh-thu';
import type { MobArt } from './mob-art';
import { mocNhan } from './moc-nhan';
import { ngaoDao } from './ngao-dao';
import { nguTinh } from './ngu-tinh';
import { quyDang } from './quy-dang';
import { sanHoVe } from './san-ho-ve';
import { sonTru } from './son-tru';
import { taSu } from './ta-su';
import { thachLinh } from './thach-linh';
import { thanhXa } from './thanh-xa';
import { thuyThuMongDu } from './thuy-thu-mong-du';
import { timCa } from './tim-ca';
import { toaiGiapGiai } from './toai-giap-giai';
import { trucYeu } from './truc-yeu';
import { vanHac } from './van-hac';

/** Hai tâm ma vẽ bằng hình nhân vật, bóng trùm cũ mượn hình trùm cũ, vật ảo là đồ vật nên không có ở đây. */
export type ArtMobId = Exclude<MobId, 'tam_ma' | 'tam_ma_guong' | 'vat_ao' | `bong_${string}`>;

/** Thêm loài mới: viết một file cạnh đây, tên theo mã quái, rồi ghi vào bảng này. */
export const MOB_ART: Record<ArtMobId, MobArt> = {
  moc_nhan: mocNhan,
  linh_thu: linhThu,
  son_tru: sonTru,
  truc_yeu: trucYeu,
  thanh_xa: thanhXa,
  hac_bien: hacBien,
  hac_lang: hacLang,
  lang_vuong: langVuong,
  van_hac: vanHac,
  thach_linh: thachLinh,
  hong_ho: hongHo,
  huyet_chu: huyetChu,
  khoi_loi: khoiLoi,
  quy_dang: quyDang,
  giao_long: giaoLong,
  am_binh: amBinh,
  huyet_tu: huyetTu,
  huyet_phap: huyetPhap,
  toai_giap_giai: toaiGiapGiai,
  kiem_ngu: kiemNgu,
  ngao_dao: ngaoDao,
  da_quang_diep: daQuangDiep,
  thuy_thu_mong_du: thuyThuMongDu,
  diep_hau: diepHau,
  ngu_tinh: nguTinh,
  tim_ca: timCa,
  bach_ke: bachKe,
  san_ho_ve: sanHoVe,
  giao_nhan_nhac_su: giaoNhanNhacSu,
  giao_nhan_hau: giaoNhanHau,
  ta_su: taSu,
};
