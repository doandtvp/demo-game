/** Các phái. Thêm phái mới: viết một file cạnh đây rồi ghi vào bảng. */
import type { ClassId } from '../../core/types';
import type { ClassDef } from './class-types';
import { KIEM_TU } from './kiem-tu';
import { PHAP_TU } from './phap-tu';

export const CLASSES: Record<ClassId, ClassDef> = { kiem: KIEM_TU, phap: PHAP_TU };
