import { CLASSES, TILE } from '@ctl/shared';
import type { EventOf, GameEvent, MobId, PropKind } from '@ctl/shared';
import { CLASS_EFFECTS } from '../effects/class-effects';
import { GOLD, TEAL } from '../effects/colors';
import { playMobClip } from './mob-animation';
import { playMobDeath } from './mob-death';
import { tileCenterX } from './scene-kit';
import type { WorldScene } from './world-scene';

/** Phần nhìn của từng sự kiện trong trận: mỗi loại sự kiện một hàm trong bảng EVENT_EFFECTS. */
type EventEffects = { [Type in GameEvent['type']]?: (scene: WorldScene, event: EventOf<Type>) => void };

/** Trùm gầm thì sóng âm có màu riêng. */
const ROAR_TINTS: Partial<Record<MobId, number>> = {
  huyet_phap: 0xff7088,
  giao_long: 0x9ff0ff,
  ngao_dao: 0x8ff0d8,
  diep_hau: 0x9cf8c0,
  ngu_tinh: 0x8fe8d0,
  tim_ca: 0xff8a90,
  bach_ke: 0xf0fff4,
  giao_nhan_hau: 0x9fe8ff,
  ta_su: 0xff6a98,
};
/** Vật vừa dùng xong thì sáng lên ở độ cao này, to bằng này, màu này. */
interface DeviceLight {
  height: number;
  glow: number;
  waveRadius: number;
  tint: number;
  waveTint: number;
}
const FIRELIGHT: DeviceLight = { height: 16, glow: 2.6, waveRadius: 36, tint: 0xffc060, waveTint: 0xffe0a0 };
const DEVICE_LIGHTS: Partial<Record<PropKind, DeviceLight>> = {
  lure_lamp: { ...FIRELIGHT, height: 30 },
  furnace: { ...FIRELIGHT, height: 14 },
  beacon: { ...FIRELIGHT, height: 50, glow: 5, waveRadius: 90 },
  shell: { ...FIRELIGHT, height: 12, tint: 0x9fe8ff, waveTint: 0xd8fcff },
};

const EVENT_EFFECTS: EventEffects = {
  damage: (scene, event) => (event.byPlayer ? showHit(scene, event) : showPlayerHurt(scene, event)),
  miss(scene, { x, y, byPlayer }) {
    scene.damageNumbers.add(byPlayer ? 'Hụt' : 'Né!', x, y, { size: 9, top: byPlayer ? 0xc8d0dc : 0xb0ecff });
    if (!byPlayer) {
      scene.player.leaveAfterimage();
    }
  },
  heal: showHeal,
  motion: showMotion,
  swing: showSwing,
  cast: showCast,
  effect: (scene, event) => scene.spells.playEffect(event),
  die: playMobDeath,
  exp: (scene, { amount }) => scene.expCounter.add(amount),
  level: showLevelUp,
  secret({ effects, spells, gameState }) {
    const { x, y } = gameState.motion;
    effects.burst('spark', x, y - 10, 34, 170, { tint: GOLD, additive: true, duration: 1, gravity: 60 });
    spells.wave(x, y, 64, GOLD, 0.8);
    effects.play('lightBeam', x, y, { tint: GOLD, duration: 1, fade: 'in' });
  },
  prop({ effects, spells }, { prop }) {
    const x = tileCenterX(prop.x);
    const y = prop.y * TILE - 16;
    effects.play('hit', x, y, { tint: 0xfff0c0, scale: 1.1 });
    spells.wave(x, y + 8, 38, 0xffe6a0, 0.5);
    effects.burst('spark', x, y, 14, 110, { tint: 0xfff0c0, additive: true, duration: 0.7, gravity: 0 });
  },
  device({ effects, spells }, { prop }) {
    const x = tileCenterX(prop.x);
    const { height, glow, waveRadius, tint, waveTint } = DEVICE_LIGHTS[prop.kind] ?? FIRELIGHT;
    const y = prop.y * TILE - height;
    spells.glow(x, y, glow, tint, 0.6);
    spells.wave(x, y, waveRadius, waveTint, 0.5);
    effects.burst('spark', x, y, 16, 120, { tint, additive: true, duration: 0.6, gravity: 160 });
  },
  boss: showBossCry,
  spawnLeader({ camera, flash }) {
    camera.shake(0.4);
    flash.play(0.16, 0x401828);
  },
  dungeon: showDungeonPhase,
  tribulation: showTribulationPhase,
  map: ({ flash }) => flash.play(1, 0x0c0a14),
};

export function playEventEffect(scene: WorldScene, event: GameEvent) {
  const play = EVENT_EFFECTS[event.type] as ((scene: WorldScene, event: GameEvent) => void) | undefined;
  play?.(scene, event);
}

// ---------- Trúng đòn ----------
/** Màu chữ số: phần trên, phần dưới. */
const DAMAGE_COLORS = { crit: [0xfff0a0, 0xff9a2a], elemental: [0xd8ffd8, 0x74e890], normal: [0xffffff, 0xe8e0ff] };

/** Trúng đòn thì người đánh và kẻ trúng khựng lại bấy lâu. Chỉ dừng hình, luật chơi vẫn chạy. */
const HOLD_SECONDS = { normal: 0.045, crit: 0.09 };
/** Xa hơn mức này là đòn bắn, người bắn không cảm thấy va chạm. */
const MELEE_REACH = 74;

function showHit(scene: WorldScene, event: EventOf<'damage'>) {
  const { x, y, amount, crit, elemental, mobId } = event;
  const { effects, camera, damageNumbers, gameState } = scene;
  const mob = gameState.mobs.find(candidate => candidate.id === mobId);
  const hitX = x + (Math.random() - 0.5) * 8;
  const hitY = y + (mob ? mob.body.h : 20) * (0.35 + Math.random() * 0.25);
  const [top, bottom] = DAMAGE_COLORS[crit ? 'crit' : elemental ? 'elemental' : 'normal'];
  damageNumbers.add(String(amount), x, y - 6, {
    size: crit ? 14.5 : 11,
    top,
    bottom,
    duration: crit ? 1 : 0.8,
    peakScale: crit ? 1.5 : 1.25,
  });
  effects.play(crit ? 'criticalHit' : 'hit', hitX, hitY, {
    rotation: Math.random() * 1.2 - 0.6,
    scale: crit ? 0.85 : 0.8,
    tint: elemental ? 0xc0ffc8 : 0xffffff,
  });
  const { wound } = CLASS_EFFECTS[gameState.character.classId];
  if (wound) {
    const side = Math.random() < 0.5 ? 1 : -1;
    const scale = crit ? 0.5 : 0.34;
    effects.play(wound, hitX, hitY, { rotation: side * (0.35 + Math.random() * 0.6), scale, duration: 0.3, depth: 41 });
  }
  effects.burst('spark', hitX, hitY, crit ? 12 : 4, crit ? 190 : 130, {
    tint: crit ? 0xffd23a : 0xffffff,
    additive: true,
    direction: x > gameState.motion.x ? 0 : Math.PI,
    spread: 2.2,
    lift: 30,
    duration: 0.32,
  });
  const view = mobId === undefined ? undefined : scene.mobs.get(mobId);
  if (view) {
    view.flashTimer = 0.07;
    view.holdTimer = crit ? HOLD_SECONDS.crit : HOLD_SECONDS.normal;
    if (Math.abs(x - gameState.motion.x) < MELEE_REACH) {
      scene.player.feelImpact(view.holdTimer);
    }
    const { state } = view.animation;
    // đang ra đòn thì không bị ngắt động tác
    if (state !== 'wind' && state !== 'act') {
      playMobClip(view.animation, 'hurt');
    }
  }
  if (crit) {
    camera.shake(0.34);
    camera.punchZoom(0.02);
    camera.recoil(x > gameState.motion.x ? 2.4 : -2.4);
    scene.app.freezeMs = 48;
  } else {
    camera.shake(0.1);
  }
}

function showPlayerHurt(scene: WorldScene, { x, y, amount }: EventOf<'damage'>) {
  const { effects, gameState } = scene;
  const me = gameState.motion;
  scene.damageNumbers.add('-' + amount, x, y - 2, {
    size: 13,
    top: 0xffb0a0,
    bottom: 0xff3a3a,
    duration: 0.9,
    peakScale: 1.5,
  });
  scene.camera.shake(0.42);
  scene.player.sparkAura();
  scene.player.actor.squash(-2.4);
  effects.play('hit', me.x, me.y - 16, { tint: 0xff7070 });
  effects.burst('spark', me.x, me.y - 16, 7, 120, { tint: 0xff5a5a, additive: true });
  scene.flash.play(0.12, 0xff2030);
}

function showHeal(scene: WorldScene, { amount, isMp }: EventOf<'heal'>) {
  const { effects, spells } = scene;
  const { x, y } = scene.gameState.motion;
  const color = isMp ? 0x7ab8ff : 0x6fe88a;
  scene.damageNumbers.add('+' + amount, x, y - 36, { size: 12, top: 0xffffff, bottom: color, duration: 1 });
  spells.wave(x, y, 26, color, 0.5);
  for (let i = 0; i < 12 * effects.amount; i++) {
    effects.sprite('spark', (Math.random() - 0.5) * 24, -Math.random() * 8, {
      follow: scene.followPlayer,
      tint: color,
      additive: true,
      vy: -34 - Math.random() * 40,
      duration: 0.9,
      delay: Math.random() * 0.4,
    });
  }
}

// ---------- Động tác của người chơi ----------
function showMotion(scene: WorldScene, { motion }: EventOf<'motion'>) {
  const { effects, spells, player } = scene;
  const { x, y, face } = scene.gameState.motion;
  switch (motion) {
    case 'dash':
      player.leaveAfterimages(5, 36);
      spells.dust(x, y, -face, 1.3);
      effects.play('shockwave', x - face * 6, y - 14, {
        tint: 0xcfefff,
        rotation: Math.PI / 2,
        scale: 0.34,
        duration: 0.25,
      });
      break;
    case 'airjump':
      player.actor.flip();
      effects.play('shockwave', x, y, { tint: 0xcfefff, scale: 0.42, duration: 0.34, depth: 26 });
      effects.burst('spark', x, y, 8, 90, { tint: 0xd8f4ff, additive: true, lift: -20, gravity: 40, duration: 0.4 });
      break;
    case 'jump':
      player.actor.squash(1.5);
      spells.dust(x, y, 0, 0.9);
      break;
    case 'lift':
      player.actor.squash(1);
      effects.burst('dot', x, y - 6, 9, 70, { tint: 0xc8fcff, lift: 70, gravity: -60, duration: 0.7, scale: 0.6 });
      break;
    case 'land':
      player.actor.squash(-2.2);
      for (const side of [-1, 1]) {
        spells.dust(x + side * 5, y, side, 0.8);
      }
      break;
  }
}

function showSwing(scene: WorldScene, { combo }: EventOf<'swing'>) {
  const { spells, player } = scene;
  const { motion, character } = scene.gameState;
  const { face, onGround } = motion;
  player.actor.swing(combo);
  const follow = scene.followPlayer;
  CLASS_EFFECTS[character.classId].swing(spells, { combo, origin: motion, follow, face, isMine: true, onGround });
}

function showCast(scene: WorldScene, { skill }: EventOf<'cast'>) {
  const { player, spells, camera } = scene;
  const { motion, character } = scene.gameState;
  player.actor.cast(skill);
  spells.cast(character.classId, skill, scene.followPlayer, motion.face);
  const { guard, form, dashTime } = CLASSES[character.classId].skills[skill];
  if (guard || form) {
    player.restartOrbit();
  }
  if (dashTime && !player.actor.vanishesInDash) {
    player.leaveAfterimages(8, 42);
  }
  camera.recoil(-motion.face * 2);
}

// ---------- Mốc lớn ----------
/** Cột sáng khi lên cấp: một cột chính giữa, hai bên thấp dần. */
const LEVEL_UP_BEAMS = [
  { offsetX: 0, scale: 1.1, delay: 0 },
  { offsetX: -19, scale: 0.6, delay: 0.12 },
  { offsetX: 19, scale: 0.6, delay: 0.12 },
  { offsetX: -34, scale: 0.36, delay: 0.22 },
  { offsetX: 34, scale: 0.36, delay: 0.22 },
];

function showLevelUp(scene: WorldScene) {
  const { effects, followPlayer: follow } = scene;
  const { x, y } = scene.gameState.motion;
  scene.flash.play(0.3, 0xfff0c0);
  scene.camera.shake(0.3);
  effects.play('runeCircle', 0, 0, { follow, tint: GOLD, duration: 1.7, fade: 'in', scale: 1.05, depth: 26 });
  for (const { offsetX, scale, delay } of LEVEL_UP_BEAMS) {
    effects.play('lightBeam', offsetX, 2, {
      follow,
      tint: GOLD,
      duration: 1.3,
      fade: 'in',
      scale,
      delay,
      depth: offsetX ? 26 : 32,
      alpha: offsetX ? 0.8 : 0.55,
    });
  }
  for (let i = 0; i < 3; i++) {
    effects.play('shockwave', x, y, {
      tint: i % 2 ? 0xffffff : GOLD,
      scale: 1.3,
      duration: 0.8,
      delay: i * 0.16,
      depth: 26,
    });
  }
  for (let i = 0; i < 34 * effects.amount; i++) {
    effects.sprite('spark', (Math.random() - 0.5) * 70, -Math.random() * 6, {
      follow,
      tint: GOLD,
      additive: true,
      vy: -50 - Math.random() * 90,
      duration: 1.2,
      delay: Math.random() * 0.7,
    });
  }
}

/** Cột sáng và vòng trận vàng quanh người, dùng cho các chiến thắng lớn. */
function showTriumph(scene: WorldScene, size: { beam: number; rune: number; beamTime: number; runeTime: number }) {
  const { effects, followPlayer: follow } = scene;
  const base = { follow, tint: GOLD, fade: 'in', depth: 26 } as const;
  effects.play('lightBeam', 0, 0, { ...base, duration: size.beamTime, scale: size.beam });
  effects.play('runeCircle', 0, 0, { ...base, duration: size.runeTime, scale: size.rune });
}

function showBossCry(scene: WorldScene, { cry, mobType }: EventOf<'boss'>) {
  const isRage = cry === 'rage';
  scene.camera.shake(0.8);
  scene.flash.play(0.4, isRage ? 0xff3040 : 0x2a1040);
  const boss = scene.gameState.mobs.find(mob => mob.type === mobType && scene.gameState.isMobActive(mob));
  if (!boss) return;
  const { body, face, id } = boss;
  for (let i = 0; i < 4; i++) {
    scene.effects.play('soundWave', body.x + face * body.w * 0.86, body.y - body.h * 1.25, {
      tint: isRage ? 0xff5068 : (ROAR_TINTS[mobType] ?? 0xc8b0ff),
      delay: i * 0.13,
    });
  }
  const view = scene.mobs.get(id);
  if (view?.sheet?.clips.howl) {
    playMobClip(view.animation, 'howl');
  }
}

function showDungeonPhase(scene: WorldScene, { phase }: EventOf<'dungeon'>) {
  const { x, y } = scene.gameState.motion;
  switch (phase) {
    case 'open':
      scene.flash.play(0.2, 0xc8fff4);
      scene.spells.wave(x, y, 70, TEAL, 0.8);
      break;
    case 'room':
      scene.camera.shake(0.3);
      break;
    case 'wave':
      scene.camera.shake(0.2);
      break;
    case 'scenery':
      scene.flash.play(1, 0xffe8f4);
      scene.camera.shake(0.4);
      break;
    case 'clear':
      scene.flash.play(0.7, 0xfff4d0);
      showTriumph(scene, { beam: 1.5, rune: 1.2, beamTime: 2.2, runeTime: 2.2 });
      scene.effects.burst('spark', x, y - 20, 50, 240, { tint: GOLD, additive: true, duration: 1.4, gravity: 60 });
      break;
  }
}

function showTribulationPhase(scene: WorldScene, { phase }: EventOf<'tribulation'>) {
  const { effects, camera, flash } = scene;
  const { x, y } = scene.gameState.motion;
  switch (phase) {
    case 'wave':
      flash.play(0.7, 0xe0d0ff);
      camera.shake(0.5);
      break;
    case 'win':
      flash.play(1, 0xfff4d0);
      camera.shake(0.9);
      for (let i = 0; i < 4; i++) {
        effects.play('shockwave', x, y, {
          tint: i % 2 ? 0xfff4d0 : GOLD,
          scale: 1.45,
          duration: 1,
          delay: i * 0.32,
          depth: 26,
          alpha: 0.75,
        });
      }
      showTriumph(scene, { beam: 1.8, rune: 1.5, beamTime: 2.6, runeTime: 2.8 });
      effects.burst('spark', x, y - 20, 60, 260, { tint: GOLD, additive: true, duration: 1.6, gravity: 40 });
      break;
    case 'lose':
      flash.play(0.8, 0x400818);
      break;
  }
}
