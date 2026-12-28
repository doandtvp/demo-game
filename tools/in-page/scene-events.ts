import { ACTIVE_SKILL_SLOTS } from '@ctl/shared';
import type { GameEvent, WorldEffectName } from '@ctl/shared';
import { gameApp } from './game-window';

/** Hiệu ứng mà bán kính là cờ báo lần phát đầu hoặc hướng mặt, không phải kích thước. */
const FLAG_EFFECTS: WorldEffectName[] = [
  'blink',
  'tornado',
  'guard',
  'shadowSwing',
  'cleave',
  'reap',
  'coreSword',
  'elementBurst',
  'ghostClaw',
];
// prettier-ignore
const EFFECTS: WorldEffectName[] = [
  'boom', 'puff', 'ice', 'thunder', 'bolt', 'swords', 'slam', 'shadowSwing', 'domain', 'tornado',
  'blink', 'field', 'meteor', 'impact', 'guard', 'smoke', 'omen', 'spike', 'blood', 'sword',
  'quake', 'cleave', 'arrows', 'ripple', 'strings', 'lull', 'bloom', 'sanctum',
  'chains', 'hook', 'reap', 'shadeStep', 'coreSword', 'elementBurst', 'ghostClaw', 'phoenix', 'shatter',
];

/** Mọi sự kiện có hình kèm theo, mỗi phần tử tạo một sự kiện ngay cạnh người chơi lúc được gọi. */
export function allSceneEvents(): (() => GameEvent)[] {
  const game = () => gameApp().game!;
  const player = () => game().motion;
  const livingMobs = () => game().mobs.filter(({ state }) => state !== 'dead');
  const nearbyMob = () => {
    const mobs = livingMobs();
    return mobs.find(({ body }) => Math.abs(body.x - player().x) < 500) ?? mobs[0];
  };
  const effect = (name: WorldEffectName): GameEvent => ({
    type: 'effect',
    effect: name,
    x: player().x + 40,
    y: player().y,
    radius: FLAG_EFFECTS.includes(name) ? 1 : 60,
  });
  const damage = (byPlayer: boolean, crit: boolean): GameEvent => ({
    type: 'damage',
    x: player().x + (byPlayer ? 30 : 0),
    y: player().y - 10,
    amount: 123,
    crit,
    byPlayer,
    mobId: livingMobs()[0].id,
    elemental: !crit,
  });
  const mobDeath = (rank: 0 | 1 | 2): GameEvent => {
    const { id, type } = nearbyMob();
    return { type: 'die', mobId: id, mobType: type, x: player().x + 50, y: player().y, rank };
  };
  const miss = (byPlayer: boolean): GameEvent => ({ type: 'miss', x: player().x, y: player().y - 20, byPlayer });

  return [
    ...EFFECTS.map(name => () => effect(name)),
    ...(['dash', 'airjump', 'jump', 'land'] as const).map(motion => () => ({ type: 'motion', motion }) as const),
    ...ACTIVE_SKILL_SLOTS.map(skill => () => ({ type: 'cast', skill }) as const),
    ...[0, 1, 2].map(combo => () => ({ type: 'swing', combo }) as const),
    () => ({ type: 'heal', amount: 50 }),
    () => ({ type: 'heal', amount: 50, isMp: true }),
    () => miss(false),
    () => miss(true),
    () => ({ type: 'level', level: 9 }),
    () => ({ type: 'exp', amount: 77 }),
    () => ({ type: 'secret', prop: game().map.props[0] }),
    () => ({ type: 'prop', prop: game().map.props[0] }),
    () => ({ type: 'boss', cry: 'roar', mobType: livingMobs()[0].type }),
    () => ({ type: 'boss', cry: 'rage', mobType: livingMobs()[0].type }),
    () => ({ type: 'spawnLeader', mobType: 'son_tru', name: '', text: '' }),
    () => ({ type: 'dungeon', map: 'bi_canh', phase: 'open', index: 1 }),
    () => ({ type: 'dungeon', map: 'bi_canh', phase: 'room', index: 1, name: '' }),
    () => ({ type: 'dungeon', map: 'bi_canh', phase: 'wave', index: 1 }),
    () => ({ type: 'dungeon', map: 'bi_canh', phase: 'clear', time: 0, exp: 0, gold: 0, stones: 0, items: [] }),
    ...(['wave', 'win', 'lose'] as const).map(phase => () => ({ type: 'tribulation', phase }) as const),
    () => ({ type: 'map', mapId: game().map.id, firstVisit: false }),
    ...([0, 1, 2] as const).map(rank => () => mobDeath(rank)),
    () => ({ type: 'die', mobId: -1, mobType: 'lang_vuong', x: player().x + 50, y: player().y, rank: 0 }),
    () => damage(true, true),
    () => damage(true, false),
    () => damage(false, false),
  ];
}
