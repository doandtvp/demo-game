/** Ghép mọi động tác của một đạo tu thành một dải khung hình liền nhau. */
import { ACTIVE_SKILL_SLOTS, CLASS_IDS } from '@ctl/shared';
import type { ClassId } from '@ctl/shared';
import { sinTurn } from '../../drawing/math';
import { runLegs } from '../pose';
import type { Pose, PoseClip } from '../pose';
import { AXE_MOVES } from './axe-moves';
import { BOW_MOVES } from './bow-moves';
import type { ClassMoves, Move } from './class-moves';
import { demeanorClips } from './demeanor-clips';
import { CLASS_MANNERS } from './manners';
import { conditionClips } from './condition-clips';
import { movementClips } from './movement-clips';
import { CRESCENT_MOVES } from './crescent-moves';
import { SPELL_MOVES } from './spell-moves';
import { SWORD_MOVES } from './sword-moves';
import { ZITHER_MOVES } from './zither-moves';

export type ClipName =
  | 'idle'
  | 'run'
  | 'jump'
  | 'fall'
  | 'land'
  | 'landHard'
  | 'start'
  | 'brake'
  | 'turn'
  | 'guard'
  | 'weary'
  | 'flair'
  | 'flip'
  | 'dash'
  | `atk${0 | 1 | 2}`
  | `atkA${0 | 1 | 2}`
  | `atkR${0 | 1 | 2}`
  | `cast${0 | 1 | 2 | 3 | 4 | 5 | 8}`
  | 'hurt'
  | 'dead'
  | 'fly'
  | 'sit';

const AIRBORNE_LEGS: Partial<Pose> = { frontFootX: 5, frontFootY: -4.5, backFootX: -4.5, backFootY: -1 };

/** Mỗi nhịp đánh có ba bản: đứng (atk), trên không (atkA), vừa chạy vừa đánh (atkR). */
const attackClips = (attacks: Move[]) =>
  Object.fromEntries(
    attacks.flatMap(({ duration, pose }, index): [string, PoseClip][] => {
      const push = (t: number) => (t < 0.2 ? 60 : t < 0.5 ? -900 : -180);
      const airborne = (t: number): Pose => ({ ...pose(t), ...AIRBORNE_LEGS, y: Math.min(0, pose(t).y) });
      const running = (t: number) => {
        const base = pose(t);
        return runLegs(
          { ...base, x: base.x * 0.4, y: base.y * 0.3, lean: base.lean * 0.6 + 0.2 },
          (t * duration) / 0.5,
        );
      };
      return [
        ['atk' + index, { frameCount: 14, duration, pose, wind: t => [push(t), 0] }],
        ['atkA' + index, { frameCount: 14, duration, pose: airborne, wind: t => [push(t), -300] }],
        ['atkR' + index, { frameCount: 14, duration, pose: running, wind: t => [push(t) - 400, 0] }],
      ];
    }),
  );

const castClips = (casts: Move[]) =>
  Object.fromEntries(
    casts.map(({ duration, pose, isLunge }, index): [string, PoseClip] => {
      const lungeWind = (t: number): [number, number] => [t < 0.25 && index === 0 ? 100 : t < 0.55 ? -1200 : -160, 0];
      const swirlWind = (t: number): [number, number] => [
        -60 + 90 * sinTurn(t * 3),
        t > 0.15 && t < 0.85 ? -900 - 160 * sinTurn(t * 6) : 0,
      ];
      return [
        'cast' + ACTIVE_SKILL_SLOTS[index],
        { frameCount: isLunge ? 16 : 20, duration, pose, wind: isLunge ? lungeWind : swirlWind },
      ];
    }),
  );

/** Thứ tự ở đây cũng là thứ tự vẽ sẵn. */
const buildClips = (classId: ClassId): Record<string, PoseClip> => {
  const moves = CLASS_MOVES[classId];
  const stance = { ...moves, manner: CLASS_MANNERS[classId] };
  return {
    ...movementClips(stance),
    ...attackClips(moves.attacks),
    ...demeanorClips(stance),
    ...castClips(moves.casts),
    ...conditionClips(stance),
  };
};

const CLASS_MOVES: Record<ClassId, ClassMoves> = {
  kiem: SWORD_MOVES,
  phap: SPELL_MOVES,
  the: AXE_MOVES,
  cung: BOW_MOVES,
  cam: ZITHER_MOVES,
  anh: CRESCENT_MOVES,
};

const forEachClass = <T>(build: (classId: ClassId) => T) =>
  Object.fromEntries(CLASS_IDS.map(classId => [classId, build(classId)])) as Record<ClassId, T>;

export const HERO_CLIPS = forEachClass(buildClips);

/** Nhịp của từng đoạn: bao nhiêu khung, dài bao lâu, có lặp không. */
export const heroClipTiming = (classId: ClassId, clip: ClipName) => {
  const { frameCount, duration, loop = false } = HERO_CLIPS[classId][clip];
  return { frameCount, duration, loop };
};

/** Chạy hết một vòng bước chân thì đi được bao xa. */
export const runCycleLength = (classId: ClassId) => CLASS_MANNERS[classId].gait.cycleLength;

/** Khung thứ mấy của đoạn sau t giây. */
export function heroFrameAt(classId: ClassId, clip: ClipName, t: number): number {
  const { frameCount, duration, loop } = heroClipTiming(classId, clip);
  const frame = Math.floor((t / duration) * frameCount);
  return loop ? ((frame % frameCount) + frameCount) % frameCount : Math.max(0, Math.min(frameCount - 1, frame));
}
