import { describe, expect, test } from 'vitest';
import { isLit, MAPS, noInput, QUESTS, TILE } from '@ctl/shared';
import type { Character, DungeonId } from '@ctl/shared';
import type { NetBot } from './helpers/net-bot';
import { NetworkSimulation, newCharacter } from './helpers/network-simulation';

/** Nhân vật đã xong truyện, đứng cạnh Lão Giữ Đèn trên Dạ Minh Đảo. */
function createVeteran(name: string, seed: number): Character {
  const { x, y } = MAPS.da_minh.npcs.find(({ id }) => id === 'giu_den')!;
  return Object.assign(newCharacter(name, 'kiem', seed), {
    level: 26,
    realm: 2,
    doubleJump: true,
    canFly: true,
    ...{ map: 'da_minh', x, y },
    quest: { index: QUESTS.length, state: 'offer', step: 0, count: 0, used: [] },
  } satisfies Partial<Character>);
}
/** Bot thôi tự nghĩ, chỉ bấm những phím được giao. */
function takeControl(bot: NetBot) {
  const input = noInput();
  bot.think = () => ({ ...input });
  return input;
}
const serverMotion = (bot: NetBot) => bot.serverSide!().game.motion;
const moveTo = (bot: NetBot, column: number, row: number) =>
  Object.assign(serverMotion(bot), { x: column * TILE + 8, y: row * TILE, vx: 0, vy: 0 });

function enterTogether(simulation: NetworkSimulation, bots: NetBot[], id: DungeonId) {
  simulation.run(1);
  for (const bot of bots) {
    bot.sendCommand('dungeon', id);
    expect(simulation.run(3, () => bot.netGame.map.id === id)).toBe(true);
  }
  simulation.run(1);
}

describe('cơ quan trên bản đồ khi chơi mạng', () => {
  test('một người thắp đèn mồi thì người bên cạnh cũng thấy đèn sáng rồi tắt', () => {
    const simulation = new NetworkSimulation(60, 15);
    const lamp = MAPS.da_minh.props.find(({ kind }) => kind === 'lure_lamp')!;
    const bots = [1, 2].map(seed => simulation.addPlayer(createVeteran('Người ' + seed, seed)));
    const inputs = bots.map(takeControl);
    simulation.run(1);
    for (const [index, bot] of bots.entries()) moveTo(bot, lamp.x + index * 3, lamp.y);
    const { world } = bots[0].serverSide!().game;
    world.mobs = [];
    simulation.run(1);
    inputs[0].interact = true;
    const lampSeenBy = (bot: NetBot) => bot.netGame.world.devices.find(({ prop }) => prop.id === lamp.id)!;
    expect(simulation.run(2, () => bots.every(bot => isLit(lampSeenBy(bot))))).toBe(true);
    inputs[0].interact = false;
    expect(simulation.run(12, () => bots.every(bot => !isLit(lampSeenBy(bot))))).toBe(true);
    expect(lampSeenBy(bots[1]).waitTimer, 'biết còn phải đợi bao lâu mới thắp lại').toBeGreaterThan(0);
  });
  test('lấy sắt nung rồi ném: máy khách thấy trên tay mình, ném đi thì hết', () => {
    const simulation = new NetworkSimulation(60, 15);
    const furnace = MAPS.ngu_tinh.props.find(({ kind }) => kind === 'furnace')!;
    const bot = simulation.addPlayer(createVeteran('Thợ rèn', 1));
    const input = takeControl(bot);
    enterTogether(simulation, [bot], 'ngu_tinh');
    moveTo(bot, furnace.x, furnace.y);
    simulation.run(1);
    input.interact = true;
    expect(simulation.run(1, () => bot.netGame.carrying === 'iron')).toBe(true);
    input.interact = false;
    simulation.run(0.5);
    expect(bot.netGame.carryTimer).toBeGreaterThan(5);
    input.attack = true;
    simulation.tick();
    simulation.tick();
    input.attack = false;
    simulation.run(1);
    expect(bot.netGame.carrying).toBeNull();
    expect(bot.serverSide!().game.carrying).toBeNull();
  });
});

test('Cá Ông hất lên khỏi mặt biển: máy khách đoán đúng, không bị giật về', () => {
  const simulation = new NetworkSimulation(75, 20);
  const { x, y } = MAPS.vong_hai.npcs.find(({ id }) => id === 'lo_tam')!;
  const bot = simulation.addPlayer(Object.assign(createVeteran('Đi biển', 1), { map: 'vong_hai', x, y }));
  const input = takeControl(bot);
  enterTogether(simulation, [bot], 'xuyen_bao');
  const seaLevel = MAPS.xuyen_bao.seaLevel! * TILE;
  input.move = 1;
  let lifts = 0;
  let wasFalling = false;
  bot.netGame.corrections = 0;
  simulation.run(12, () => {
    const { motion } = bot.netGame;
    if (wasFalling && motion.vy < -300 && motion.y > seaLevel - 40) lifts++;
    wasFalling = motion.vy > 0;
    return lifts >= 2;
  });
  expect(lifts).toBeGreaterThanOrEqual(2);
  expect(bot.netGame.corrections).toBe(0);
});
