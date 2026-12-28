/**
 * Độ khó của một nơi vượt ải: bot mặc đồ đúng cấp vào sáu lượt, in tới đợt quái nào, còn mấy mạng, mất bao lâu.
 * Tham số: <kiem|phap|the|cung|cam|anh> [cấp] [bi_canh | giu_den_bien | ngu_tinh…]
 * Ví dụ: measure/dungeon phap 15
 *        measure/dungeon the 26 ngu_tinh
 */
import { DUNGEONS, MAPS, PRIVATE_MAPS, questIndex } from '@ctl/shared';
import type { ClassId, DungeonId } from '@ctl/shared';
import { createGearedBot } from '../lib/geared-hero';
import { parseClassId } from '../lib/format';

const SEEDS = [1, 2, 3, 4, 5, 6];

function measureRun(classId: ClassId, level: number, id: DungeonId, seed: number) {
  const { gatekeeper, timeLimitSeconds, opensAt } = DUNGEONS[id];
  const quest = { index: questIndex(opensAt.replace('+', '')), state: 'active' } as const;
  const { map } = PRIVATE_MAPS[id]!;
  const { x, y } = MAPS[map].npcs.find(npc => npc.id === gatekeeper)!;
  const bot = createGearedBot({ classId, level, seed, map, x, y, quest });
  const { character, stats } = bot.game;
  const potionsBefore = character.hpPotions;
  const milestones: string[] = [];
  let lastMilestone = '';
  let elapsed = 0;
  bot.run(timeLimitSeconds + 100, () => {
    const dungeon = bot.game.dungeonView;
    if (dungeon) {
      elapsed = timeLimitSeconds - dungeon.timeLeft;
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

export default function measureDungeon(classText = 'kiem', levelText = '15', id: DungeonId = 'bi_canh') {
  const classId = parseClassId(classText);
  for (const seed of SEEDS) {
    measureRun(classId, Number(levelText), id, seed);
  }
}
