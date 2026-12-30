import { CLASSES } from '@ctl/shared';
import type { ClassId, NpcId, SectId } from '@ctl/shared';
import { bakeNow, createPaintJob } from '../../drawing/atlas';
import { ART_DENSITY } from '../../drawing/painter';
import { PaintedRaster } from '../../drawing/painted-raster';
import type { Atlas, BakeJob } from '../../drawing/atlas';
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

export type NpcArtKey = keyof typeof NPC_ART;

/** Mỗi tông môn một sư tôn nên khóa ảnh gồm cả tông môn. */
export const npcArtKey = (id: NpcId, classId: ClassId) =>
  id === 'su_ton' ? (`su_ton_${CLASSES[classId].sect}` as const) : id;

const stills = new Map<string, Atlas>();

/** Hình cử động của một người. frameCount nhỏ hơn bình thường là chỉ lấy mấy khung đầu. */
export function bakeNpc(id: NpcArtKey, frameCount = NPC_FRAME.frameCount): BakeJob {
  const { clip, look } = NPC_ART[id];
  const { w, h, anchorX, anchorY, duration } = NPC_FRAME;
  const paint = clipPainter(
    { ...clip, frameCount: NPC_FRAME.frameCount, duration, loop: true },
    look,
    anchorX,
    anchorY,
  );
  return createPaintJob(w, h, frameCount, (painter, frame) => {
    paint(new PaintedRaster(painter), frame);
    painter.endPart();
  });
}
/** Khung đứng yên đầu tiên, vẽ ngay được: cho chân dung và lúc chờ hình cử động. */
export function npcStill(id: NpcArtKey): Atlas {
  let still = stills.get(id);
  if (!still) {
    still = bakeNow(bakeNpc(id, 1));
    stills.set(id, still);
  }
  return still;
}

/** Bề cạnh ô chân dung, tính bằng đơn vị game. */
const PORTRAIT_SIZE = 26;
/** Chân dung phóng to cho khung thoại: cắt quanh đầu từ một khung hình đứng. anchor là chỗ gót chân trong khung. */
export function drawPortrait(frame: HTMLCanvasElement, anchor: { anchorX: number; anchorY: number }) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PORTRAIT_SIZE * ART_DENSITY;
  canvas.getContext('2d')!.drawImage(frame, (13 - anchor.anchorX) * ART_DENSITY, (42 - anchor.anchorY) * ART_DENSITY);
  return canvas;
}
