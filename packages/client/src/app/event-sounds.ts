import type { ClassId, EventOf, Game, GameEvent, PropKind } from '@ctl/shared';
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
  quake: 'stone',
  cleave: 'boom',
  arrows: 'bow',
  ripple: 'pluck',
  shadeStep: 'dash',
  chains: 'chain',
  reap: 'reap',
  coreSword: 'boom',
  elementBurst: 'boom',
  ghostClaw: 'reap',
  phoenix: 'secret',
  shatter: 'boom',
  fire: 'thunder',
  flood: 'wave',
  acid: 'acid',
  powder: 'powder',
  spout: 'splash',
  tail: 'boom',
  crow: 'crow',
  whale: 'whale',
  crackle: 'crackle',
  song: 'lullaby',
  soothe: 'heal',
  tear: 'bubble',
};
const SWING_SOUNDS: Record<ClassId, SoundName> = {
  kiem: 'swing',
  phap: 'swing',
  the: 'axe',
  cung: 'bow',
  cam: 'pluck',
  anh: 'swing',
};
const SKILL_SOUNDS: Partial<Record<string, SoundName>> = {
  kiem_khi: 'sword',
  ho_the: 'sword',
  van_kiem: 'sword',
  truy_anh: 'dash',
  ngu_kiem: 'sword',
  kiem_vuc: 'sword',
  hoa_cau: 'fire',
  bang_phuoc: 'ice',
  loi_tran: 'thunder',
  long_quyen: 'wind',
  thuan_di: 'dash',
  thien_hoa: 'fire',
  khai_son: 'stone',
  huyen_thiet: 'clang',
  chan_dia: 'jump',
  man_nguu: 'roar',
  toan_phong: 'wind',
  khai_thien: 'axe',
  truy_hon: 'bow',
  dinh_than: 'bow',
  xuyen_van: 'bow',
  hoi_yen: 'dash',
  lac_tinh: 'bow',
  xa_nhat: 'fire',
  sat_am: 'strum',
  hoi_xuan: 'lullaby',
  that_huyen: 'strum',
  lang_ba: 'dash',
  tran_hon: 'lullaby',
  cuu_tieu: 'secret',
  cau_hon: 'chain',
  don_anh: 'dash',
  nguyet_nha: 'wind',
  di_hinh: 'dash',
  toa_hon: 'chain',
  vo_thuong: 'omen',
  kiem_dan: 'sword',
  ngu_hanh: 'secret',
  kim_cuong: 'roar',
  cuu_tinh: 'bow',
  phuong_minh: 'strum',
  bach_quy: 'omen',
};
const MOTION_SOUNDS: Partial<Record<EventOf<'motion'>['motion'], SoundName>> = {
  jump: 'jump',
  airjump: 'airjump',
  land: 'land',
  dash: 'dash',
  lift: 'bubble',
};
/** Bấm vào cơ quan; không ghi ở đây thì là tiếng lửa bén. */
const DEVICE_SOUNDS: Partial<Record<PropKind, SoundName>> = { furnace: 'clang', shell: 'item' };
const DUNGEON_SOUNDS: Partial<Record<EventOf<'dungeon'>['phase'], SoundName>> = {
  clear: 'level',
  open: 'bell',
  room: 'omen',
  wave: 'omen',
  timeout: 'fail',
  scenery: 'portal',
  advice: 'bell',
};

const EVENT_SOUNDS: { [Type in GameEvent['type']]?: SoundOf<EventOf<Type>> } = {
  damage: ({ byPlayer, crit }) => {
    if (!byPlayer) return 'hurt';
    return crit ? 'crit' : 'hit';
  },
  motion: ({ motion }) => MOTION_SOUNDS[motion],
  swing: (_, { character }) => SWING_SOUNDS[character.classId],
  cast: ({ skill }, { classDef }) => SKILL_SOUNDS[classDef.skills[skill].id],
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
  device: ({ prop }) => DEVICE_SOUNDS[prop.kind] ?? 'fire',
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
