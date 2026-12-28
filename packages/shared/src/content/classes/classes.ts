/** Các phái. Thêm phái mới: viết một file cạnh đây rồi ghi vào bảng. */
import type { ClassId } from '../../core/types';
import { ANH_TU } from './anh-tu';
import { CAM_TU } from './cam-tu';
import type { ClassDef } from './class-types';
import { CUNG_TU } from './cung-tu';
import { KIEM_TU } from './kiem-tu';
import { PHAP_TU } from './phap-tu';
import { THE_TU } from './the-tu';

export const CLASSES: Record<ClassId, ClassDef> = {
  kiem: KIEM_TU,
  phap: PHAP_TU,
  the: THE_TU,
  cung: CUNG_TU,
  cam: CAM_TU,
  anh: ANH_TU,
};

export const CLASS_IDS = Object.keys(CLASSES) as ClassId[];
