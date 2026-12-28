/**
 * Độ khó của bí cảnh: bot mặc đồ đúng cấp vào sáu lượt, in tới đợt quái nào, còn mấy mạng, mất bao lâu.
 * Tham số: <kiem|phap|the|cung|cam|anh> [cấp]
 * Ví dụ: measure/dungeon phap 15
 */
import { questIndex } from '@ctl/shared';
import type { ClassId } from '@ctl/shared';
import { createGearedBot } from '../lib/geared-hero';
import { parseClassId } from '../lib/format';

const TIME_LIMIT_SECONDS = 900;
const SEEDS = [1, 2, 3, 4, 5, 6];

function measureRun(classId: ClassId, level: number, seed: number) {
  const quest = { index: questIndex('q27'), state: 'active' } as const;
  const bot = createGearedBot({ classId, level, seed, map: 'tien_mon', x: 61, y: 32, quest });
  const { character, stats } = bot.game;
  const potionsBefore = character.hpPotions;
  const milestones: string[] = [];
  let lastMilestone = '';
  let elapsed = 0;
  bot.run(TIME_LIMIT_SECONDS + 100, () => {
    const dungeon = bot.game.dungeonView;
    if (dungeon) {
      elapsed = TIME_LIMIT_SECONDS - dungeon.timeLeft;
      const milestone = `${dungeon.roomsCleared}.${dungeon.wave}`;
      if (milestone !== lastMilestone) {
        lastMilestone = milestone;
        milestones.push(`${milestone}@${Math.round(elapsed)}s♥${dungeon.lives}`);
      }
    }
    return bot.dungeonClears > 0 || (bot.dungeonRuns > 0 && !dungeon);
  });
  console.log(
    `#${seed} ${bot.dungeonClears ? 'THẮNG' : 'thua '} ${Math.round(elapsed)}s, ngã ${character.deaths}, ` +
      `uống ${potionsBefore - character.hpPotions} đan (máu ${stats.hp}, công ${stats.atk}, thủ ${stats.def}) | ` +
      milestones.join(' '),
  );
}

export default function measureDungeon(classText = 'kiem', levelText = '15') {
  const classId = parseClassId(classText);
  for (const seed of SEEDS) {
    measureRun(classId, Number(levelText), seed);
  }
}
