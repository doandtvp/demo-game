import { CLASSES } from '@ctl/shared';
import type { ClassId } from '@ctl/shared';
import { h } from './dom';

/** Một dòng nói về thứ phái này tích dần khi đánh (Huyết Khí, Tiễn Ý, Nốt Nhạc). Phái không có thì bỏ trống. */
export function chargeNote(classId: ClassId) {
  const { charge } = CLASSES[classId];
  return charge && h('p.charge-note', {}, h('b', {}, charge.name), `: ${charge.description}`);
}
