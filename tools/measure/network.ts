/**
 * Chơi qua đường truyền giả lập trong một tiến trình: tiến độ từng phút, số lần nhân vật bị giật lại, từng lần ngã.
 * Tham số: [độ trễ một chiều ms] [số phút] [số bot]
 * Ví dụ: measure/network 75 28 1
 */
import { CLASS_IDS, mobName } from '@ctl/shared';
import { NetworkSimulation, newCharacter } from '../../packages/server/test/helpers/network-simulation';

/** Chạy lâu hơn ngần này thì dừng sớm và in kết quả đã có. */
const MAX_REAL_MS = 55_000;

function reportDeath(minute: number, simulation: NetworkSimulation) {
  const { game } = simulation.players[0].seat;
  const { character, motion } = game;
  const attackers = game.mobs
    .filter(
      ({ aggressive, state, body }) =>
        aggressive && state !== 'dead' && Math.abs(body.x - motion.x) < 260 && Math.abs(body.y - motion.y) < 120,
    )
    .map(mob => mobName(mob.type, mob.rank));
  console.log(
    `  ngã ở phút ${minute}, nhiệm vụ ${character.quest.index + 1}, ${game.map.id}, ` +
      `còn ${character.hpPotions} đan: ${attackers.join(', ')}`,
  );
}

export default function measureNetwork(delayText = '75', minutesText = '6', botCountText = '1') {
  const delayMs = Number(delayText);
  const simulation = new NetworkSimulation(delayMs, delayMs / 5);
  const bots = Array.from({ length: Number(botCountText) }, (_, i) =>
    simulation.addPlayer(newCharacter('Bot ' + i, CLASS_IDS[i % CLASS_IDS.length], i + 1)),
  );
  const [firstBot] = bots;
  const startedAt = performance.now();
  let deathCount = 0;
  let minute = 0;
  while (minute < Number(minutesText) && performance.now() - startedAt < MAX_REAL_MS) {
    minute++;
    const questsBefore = firstBot.questRecords.length;
    simulation.run(60, () => {
      const { deaths } = simulation.players[0].seat.game.character;
      if (deaths > deathCount) {
        deathCount = deaths;
        reportDeath(minute, simulation);
      }
      return false;
    });
    const { netGame } = firstBot;
    const finishedQuests = firstBot.questRecords.slice(questsBefore).map(({ quest }) => quest);
    console.log(
      `phút ${minute}: xong ${finishedQuests.join(' ') || '-'} | ${netGame.map.id} cấp ${netGame.character.level}, ` +
        `ngã ${netGame.character.deaths}, giật lại ${netGame.corrections}/${netGame.snapshotCount} gói, ` +
        `xa nhất ${netGame.maxCorrection.toFixed(1)}px, chờ xác nhận ${netGame.unconfirmedTicks} nhịp`,
    );
  }
  const zones = [...simulation.zones.values()].map(({ mapId, seats }) => `${mapId}:${seats.size}`);
  console.log(
    `${minute} phút trong ${Math.round(performance.now() - startedAt)}ms; ` +
      `nhiệm vụ ${bots.map(bot => bot.netGame.character.quest.index)}; khu ${zones.join(' ')}`,
  );
}
