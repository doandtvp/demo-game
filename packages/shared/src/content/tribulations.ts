/** Những lần độ kiếp. Vị trí trong bảng là cảnh giới muốn rời đi: dòng đầu là từ Luyện Khí lên Trúc Cơ. */
import type { MapId } from '../core/types';
import { MAPS, PRIVATE_MAPS } from './maps/maps';

/** Kiểu giáng sét của một đợt; cách đánh nằm ở game/tribulation.ts. */
export type StrikeKind = 'chase' | 'pattern' | 'demon';

export interface TribulationWave {
  strike: StrikeKind;
  /** Bắt đầu và kết thúc ở giây thứ mấy. Đợt không có hồi kết thì phải thắng mới xong. */
  from: number;
  until: number;
  title: string;
  subtitle: string;
  /** Lời dặn ở đài trước khi bước lên. */
  advice: string;
  /** Việc phải làm, ghi cạnh số đợt. */
  goal?: string;
}

export interface TribulationDef {
  /** Bản đồ riêng để độ kiếp. Đài đá nằm ở bản đồ mà PRIVATE_MAPS trả người chơi về. */
  map: MapId;
  altar: string;
  requiredQuest: string;
  lockedText: string;
  /** Khoảng sân sét đánh tới, tính theo ô. */
  platform: { left: number; right: number; y: number };
  waves: TribulationWave[];
}

export const TRIBULATIONS: readonly TribulationDef[] = [
  {
    map: 'do_kiep',
    altar: 'altar',
    requiredQuest: 'q18+',
    lockedText: 'Đài đá lạnh ngắt. Chưa tới lúc.',
    platform: { left: 3, right: 43, y: 21 },
    waves: [
      {
        strike: 'chase',
        from: 2.5,
        until: 22,
        title: 'Đợt một: Vấn Tâm',
        subtitle: 'Rời khỏi vệt sáng trước khi sét đánh',
        advice: 'Đợt một: sét đánh theo vệt sáng dưới chân.',
      },
      {
        strike: 'pattern',
        from: 26,
        until: 48,
        title: 'Đợt hai: Vấn Đạo',
        subtitle: 'Tìm khe trống giữa các tia sét',
        advice: 'Đợt hai: sét quét ngang, luôn có một khe trống.',
      },
      {
        strike: 'demon',
        from: 52,
        until: Infinity,
        title: 'Đợt ba: Tâm Ma',
        subtitle: 'Đánh bại chính mình',
        advice: 'Đợt ba: đánh bại Tâm Ma, bản sao của chính ngươi.',
        goal: 'chế ngự Tâm Ma',
      },
    ],
  },
];

/** Đài độ kiếp để rời một cảnh giới nằm ở đâu. */
export function altarOf(realm: number) {
  const { map, altar } = TRIBULATIONS[realm];
  const place = PRIVATE_MAPS[map]!.map;
  return { map: place, prop: MAPS[place].props.find(prop => prop.id === altar)! };
}
