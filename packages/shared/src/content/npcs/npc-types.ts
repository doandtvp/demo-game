import type { ClassId } from '../../core/types';

/** Câu nói thường ngày kể từ một mốc truyện. Mốc viết như trong map-types.ts: 'q18' là từ lúc mở ra, 'q18+' là từ lúc đã nhận. */
export interface EverydayLines {
  /** 'q45+' là từ lúc nhận, tức đang làm dở. Câu kể chuyện đã xong thì ghi nhiệm vụ kế tiếp. */
  from: string;
  lines: string[];
  /** Câu riêng cho đệ tử phái này, thay cho câu chung. */
  linesFor?: Partial<Record<ClassId, string[]>>;
}
export interface NpcInfo {
  name: string;
  title: string;
  /** Xếp theo thứ tự truyện, mốc đầu luôn là 'q1'. */
  everyday: EverydayLines[];
}
