import { CLASSES } from '@ctl/shared';
import type { ClassId, NpcId, SectId } from '@ctl/shared';
import { bakeAtlas } from '../../drawing/atlas';
import type { Atlas } from '../../drawing/atlas';
import { clipPainter } from '../body';
import { caLoc } from './ca-loc';
import { daiNguu } from './dai-nguu';
import { giuDen } from './giu-den';
import { haiBa } from './hai-ba';
import { hoaLao } from './hoa-lao';
import { lamTich } from './lam-tich';
import { langVan } from './lang-van';
import { loTam } from './lo-tam';
import { mocLao } from './moc-lao';
import type { NpcArt } from './npc-kit';
import { suTonHongHoang } from './su-ton-hong-hoang';
import { suTonKiem } from './su-ton-kiem';
import { suTonPhap } from './su-ton-phap';
import { thamSuong } from './tham-suong';
import { thanhChu } from './thanh-chu';
import { toLinh } from './to-linh';
import { toMoc } from './to-moc';
import { trucOng } from './truc-ong';

export const NPC_FRAME = { w: 88, h: 70, anchorX: 44, anchorY: 62, frameCount: 40, duration: 4 };

/** Thêm NPC mới: viết một file cạnh đây rồi ghi vào bảng này. */
const NPC_ART: Record<Exclude<NpcId, 'su_ton'> | `su_ton_${SectId}`, NpcArt> = {
  moc_lao: mocLao,
  to_linh: toLinh,
  dai_nguu: daiNguu,
  truc_ong: trucOng,
  lang_van: langVan,
  su_ton_thien_kiem: suTonKiem,
  su_ton_van_phap: suTonPhap,
  su_ton_hong_hoang: suTonHongHoang,
  lam_tich: lamTich,
  hoa_lao: hoaLao,
  to_moc: toMoc,
  hai_ba: haiBa,
  lo_tam: loTam,
  ca_loc: caLoc,
  tham_suong: thamSuong,
  giu_den: giuDen,
  thanh_chu: thanhChu,
};

const atlases = new Map<string, Atlas>();

/** Mỗi tông môn một sư tôn nên khóa ảnh gồm cả tông môn. */
export const npcArtKey = (id: NpcId, classId: ClassId) =>
  id === 'su_ton' ? (`su_ton_${CLASSES[classId].sect}` as const) : id;

export function npcAtlas(id: keyof typeof NPC_ART): Atlas {
  let atlas = atlases.get(id);
  if (!atlas) {
    const art = NPC_ART[id];
    atlases.set(
      id,
      (atlas = bakeAtlas(
        NPC_FRAME.w,
        NPC_FRAME.h,
        NPC_FRAME.frameCount,
        clipPainter(
          { ...art.clip, frameCount: NPC_FRAME.frameCount, duration: NPC_FRAME.duration, loop: true },
          art.look,
          NPC_FRAME.anchorX,
          NPC_FRAME.anchorY,
        ),
      )),
    );
  }
  return atlas;
}

/** Chân dung phóng to cho khung thoại: cắt quanh đầu từ một khung hình đứng. */
export function drawPortrait(frame: HTMLCanvasElement, size = 26) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  canvas
    .getContext('2d')!
    .drawImage(frame, NPC_FRAME.anchorX - 13, NPC_FRAME.anchorY - 42, size, size, 0, 0, size, size);
  return canvas;
}
