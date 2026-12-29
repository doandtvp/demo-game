/**
 * Dấu vân tay của luật chơi, để chắc sửa code không làm đổi cách chơi. Khoảng hai phút.
 * Trước khi sửa: check/rules save. Sửa xong: check/rules. Đổi luật có chủ ý thì lưu lại mốc mới.
 */
import { spawn } from 'node:child_process';
import { AutoFarm, CLASS_IDS, CLASSES, clock, DEFAULT_FARM_OPTIONS, MAPS, MOBS, NPCS, QUESTS } from '@ctl/shared';
import type { ClassId, Game } from '@ctl/shared';
import { NetworkSimulation, newCharacter } from '../../packages/server/test/helpers/network-simulation';
import { createFarmHero } from '../../packages/shared/test/helpers/farm-hero';
import { STORY_TIME_LIMIT, StoryBot } from '../../packages/shared/test/helpers/story-bot';
import { WILD_MAPS } from '../../packages/shared/test/helpers/wild-maps';
import { compareWithBaseline } from '../lib/baseline';
import { Fingerprint } from '../lib/fingerprint';

/** Mỗi phần tốn khoảng 300 MB. Nhiều hơn thì máy 16 GB bắt đầu thiếu bộ nhớ. */
const PARTS_AT_ONCE = 6;

function addGame(print: Fingerprint, { character, motion, mobs, drops }: Game) {
  const { map, level, exp, hp, mp, gold, stones, kills, deaths, quest } = character;
  print.add(map, motion.x, motion.y, level, exp, hp, mp, gold, stones, kills, deaths, quest.index);
  print.add(mobs.length, drops.length);
  for (const mob of mobs) {
    print.add(mob.body.x, mob.body.y, mob.hp);
  }
}
function printContent() {
  const print = new Fingerprint();
  for (const part of [MAPS, MOBS, NPCS, CLASSES, QUESTS]) {
    print.addValuesOf(part);
  }
  return `${print}`;
}
function printStory(classId: ClassId) {
  const bot = new StoryBot(classId, 1);
  const print = new Fingerprint();
  let tick = 0;
  bot.run(STORY_TIME_LIMIT, () => {
    if (tick++ % 60 === 0) {
      addGame(print, bot.game);
    }
    return false;
  });
  const { playTime, deaths, kills, gold } = bot.game.character;
  return `${print} xong ${bot.isStoryDone} ${Math.floor(playTime)} giây, ngã ${deaths}, hạ ${kills}, vàng ${gold}`;
}
function printFarm(classId: ClassId) {
  const print = new Fingerprint();
  let kills = 0;
  for (const [map, level] of WILD_MAPS) {
    const game = createFarmHero(classId, level, map, 4);
    const farm = new AutoFarm(game, { ...DEFAULT_FARM_OPTIONS, huntLeaders: true });
    for (let tick = 0; tick < 120 * 60; tick++) {
      game.tick(farm.step(game));
      farm.recordGains(game.drainEvents());
      farm.nextChore(game);
      if (tick % 60 === 0) {
        addGame(print, game);
      }
    }
    kills += farm.kills;
    print.add(farm.kills, farm.exp, farm.gold);
  }
  return `${print} hạ ${kills}`;
}
function printNetwork() {
  const simulation = new NetworkSimulation(60, 12);
  const bots = CLASS_IDS.map((id, index) => simulation.addPlayer(newCharacter(`Bot ${index}`, id, index + 1)));
  const print = new Fingerprint();
  for (let second = 0; second < 8 * 60; second++) {
    simulation.run(1);
    for (const { netGame } of bots) {
      addGame(print, netGame);
    }
  }
  const quests = bots.map(({ netGame }) => netGame.character.quest.index);
  const corrections = bots.map(({ netGame }) => netGame.corrections);
  return `${print} nhiệm vụ ${quests}, sửa vị trí ${corrections}`;
}
/** Phần lâu nhất đứng trước, để cuối cùng không phải chờ riêng nó. */
const PARTS: Record<string, () => string> = {
  network: printNetwork,
  ...Object.fromEntries(CLASS_IDS.map(id => [`story-${id}-1`, () => printStory(id)])),
  ...Object.fromEntries(CLASS_IDS.map(id => [`farm-${id}`, () => printFarm(id)])),
  content: printContent,
};

/** Mỗi phần chạy ở một tiến trình riêng để dùng được nhiều nhân. */
function runPartInChild(part: string): Promise<string> {
  const child = spawn(process.execPath, ['tools/run.mjs', 'check/rules', 'part', part], {
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  let output = '';
  child.stdout.on('data', chunk => (output += chunk));
  return new Promise((resolve, reject) => {
    child.on('exit', code => (code ? reject(new Error(`Phần ${part} hỏng`)) : resolve(output.trim())));
  });
}
async function runAllParts() {
  const results: Record<string, string> = {};
  const pending = Object.keys(PARTS);
  const work = async () => {
    for (let part = pending.shift(); part; part = pending.shift()) {
      results[part] = await runPartInChild(part);
      console.log(`${part.padEnd(14)} ${results[part]}`);
    }
  };
  await Promise.all(Array.from({ length: PARTS_AT_ONCE }, work));
  return results;
}

export default async function checkRules(mode?: string, part = '') {
  if (mode === 'part') {
    clock.now = () => Date.UTC(2026, 0, 15, 3); // ngày cố định, để lượt bí cảnh trong ngày không đổi theo lúc chạy
    console.log(PARTS[part]());
    return;
  }
  compareWithBaseline('rules', await runAllParts(), mode);
}
