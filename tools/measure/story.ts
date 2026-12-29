/**
 * Bot chơi hết cốt truyện: thời gian, cấp, số lần ngã ở từng nhiệm vụ, và chỗ hay ngã.
 * Tham số: <kiem|phap|the|cung|cam|anh> [hạt giống]
 * Ví dụ: measure/story kiem 1
 */
import { mobName, QUESTS } from '@ctl/shared';
import { STORY_TIME_LIMIT, StoryBot } from '../../packages/shared/test/helpers/story-bot';
import { formatTime, parseClassId, Tally } from '../lib/format';

function describeDeath({ game }: StoryBot): string {
  const { character, motion } = game;
  const attackers = game.mobs
    .filter(
      ({ aggressive, state, body }) =>
        aggressive && state !== 'dead' && Math.abs(body.x - motion.x) < 260 && Math.abs(body.y - motion.y) < 160,
    )
    .map(mob => mobName(mob.type, mob.rank))
    .sort();
  const quest = QUESTS[character.quest.index].id;
  return `${quest} ${character.map} cấp ${character.level}, còn ${character.hpPotions} đan: ${attackers.join(', ')}`;
}

export default function measureStory(classText = 'kiem', seedText = '1') {
  const bot = new StoryBot(parseClassId(classText), Number(seedText));
  const deaths = new Tally();
  let deathCount = 0;
  const isFinished = bot.run(STORY_TIME_LIMIT, () => {
    if (bot.game.character.deaths > deathCount) {
      deathCount = bot.game.character.deaths;
      deaths.add(describeDeath(bot));
    }
    return false;
  });
  for (const { quest, time, level, deaths: died, kills } of bot.questRecords) {
    console.log(
      `${quest.padEnd(4)} ${formatTime(time).padStart(6)}  cấp ${String(level).padStart(2)}  ngã ${died}  hạ ${kills}`,
    );
  }
  const { character } = bot.game;
  console.log(
    `${isFinished ? 'XONG' : 'KHÔNG XONG'} ${formatTime(character.playTime)}, cấp ${character.level}, ` +
      `ngã ${character.deaths}, hạ ${character.kills}, độ kiếp ${bot.tribulationAttempts} lần, ` +
      `${bot.bountiesSeen} lệnh treo thưởng ${bot.log.join(' ')}`,
  );
  deaths.print();
}
