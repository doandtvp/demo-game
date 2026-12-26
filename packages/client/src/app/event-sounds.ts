import type { EventOf, Game, GameEvent } from '@ctl/shared';
import type { AudioEngine } from '../audio/audio-engine';
import type { SoundName } from '../audio/sound-effects';

type SoundOf<Event> = SoundName | ((event: Event, game: Game) => SoundName | null | undefined);

const EFFECT_SOUNDS: Partial<Record<EventOf<'effect'>['effect'], SoundName>> = {
  boom: 'boom',
  slam: 'boom',
  impact: 'boom',
  thunder: 'thunder',
  bolt: 'thunder',
  field: 'thunder',
  ice: 'ice',
  swords: 'sword',
  domain: 'sword',
  sword: 'sword',
  blink: 'dash',
  smoke: 'dash',
  guard: 'clang',
  omen: 'omen',
  spike: 'stone',
  blood: 'blood',
};
const SPELL_SOUNDS: SoundName[] = ['fire', 'ice', 'thunder', 'wind', 'dash', 'fire'];
/** Chiêu thứ tư của kiếm tu là một cú lướt. */
const SWORD_DASH_SKILL = 3;
const DUNGEON_SOUNDS: Partial<Record<EventOf<'dungeon'>['phase'], SoundName>> = {
  clear: 'level',
  open: 'bell',
  room: 'omen',
  wave: 'omen',
  timeout: 'fail',
};

const EVENT_SOUNDS: { [Type in GameEvent['type']]?: SoundOf<EventOf<Type>> } = {
  damage: ({ byPlayer, crit }) => {
    if (!byPlayer) return 'hurt';
    return crit ? 'crit' : 'hit';
  },
  motion: ({ motion }) => (motion === 'drop' ? null : motion),
  swing: 'swing',
  cast: ({ skill }, { character }) => {
    if (character.classId === 'phap') return SPELL_SOUNDS[skill];
    return skill === SWORD_DASH_SKILL ? 'dash' : 'sword';
  },
  effect: ({ effect }) => EFFECT_SOUNDS[effect],
  spawnLeader: 'roar',
  boss: 'roar',
  dungeon: ({ phase }) => DUNGEON_SOUNDS[phase],
  tribulation: ({ phase }) => (phase === 'wave' ? 'thunder' : null),
  die: 'die',
  dead: 'fail',
  loot: ({ kind }) => (kind === 'gold' ? 'coin' : 'item'),
  level: 'level',
  reward: 'quest',
  bounty: 'quest',
  accept: 'accept',
  secret: 'secret',
  prop: ({ prop }) => (prop.kind === 'bell' || prop.kind === 'ring' ? 'bell' : 'item'),
  map: 'portal',
  heal: 'heal',
  warn: 'warn',
  locked: 'warn',
};

export function playEventSound(audio: AudioEngine, event: GameEvent, game: Game) {
  const sound = EVENT_SOUNDS[event.type] as SoundOf<GameEvent> | undefined;
  const name = typeof sound === 'function' ? sound(event, game) : sound;
  if (name) {
    audio.play(name);
  }
}
