import {
  bubbleColumnEffect,
  bubbleShotEffect,
  coralShardEffect,
  crackleEffect,
  fluteNoteEffect,
  healingSongEffect,
  pearlShotEffect,
  tearSplashEffect,
} from './abyss-effects';
import type { ClassId } from '@ctl/shared';
/** Danh sách mọi hiệu ứng. Thêm hiệu ứng mới: viết hàm ở file cùng nhóm rồi ghi vào một trong hai bảng. */
import {
  attackOmenEffect,
  leaderAuraEffect,
  lightBeamEffect,
  portalEffect,
  runeCircleEffect,
  spiritOrbEffect,
  spiritShieldEffect,
} from './arcane-effects';
import {
  axeCleaveEffect,
  axeWhirlEffect,
  craterEffect,
  dizzyStarsEffect,
  earthSignEffect,
  giantAxeEffect,
  groundCrackEffect,
  orbitingRockEffect,
  skySplitEffect,
  stoneChunkEffect,
  stoneSlabEffect,
} from './axe-effects';
import { ironBellEffect, shatterEffect, spiritBullEffect } from './beast-effects';
import {
  cloudRingEffect,
  constellationEffect,
  featherSignEffect,
  pierceArrowEffect,
  pinArrowEffect,
  pinSealEffect,
  plumeEffect,
  seekerArrowEffect,
  skyStarEffect,
  spiritArrowEffect,
  starArrowEffect,
  sunArrowEffect,
  sunDiscEffect,
} from './bow-effects';
import type { EffectAnimation } from './effect-animation';
import { elementBurstEffect } from './element-effects';
import {
  explosionEffect,
  fireballEffect,
  fireGatherEffect,
  groundFireEffect,
  hotStoneEffect,
  meteorEffect,
  meteorImpactEffect,
} from './fire-effects';
import {
  bloodSpoutEffect,
  groundSlamEffect,
  shieldBlockEffect,
  shockwaveEffect,
  soundWaveEffect,
  stoneSpikesEffect,
} from './hit-effects';
import { criticalHitEffect, hitEffect } from './impact-effects';
import { frostCreepEffect, iceBlockEffect, iceBreathEffect, iceShardEffect, iceSpikesEffect } from './ice-effects';
import { lightningBoltEffect, lightningFieldEffect, lightningStrikeEffect } from './lightning-effects';
import { ghostClawEffect, inkMistEffect, orbitingGhostEffect, paradeGhostEffect, reaperEffect } from './ghost-effects';
import {
  bloodShotEffect,
  crescentEffect,
  darkOrbEffect,
  featherShotEffect,
  foxfireEffect,
  ironShotEffect,
  smokeEffect,
  venomShotEffect,
  webShotEffect,
} from './mob-shot-effects';
import {
  innerCoreEffect,
  jadeDaisEffect,
  jadePillarEffect,
  spiritCoilEffect,
  sunHaloEffect,
} from './milestone-effects';
import {
  jadeStrandEffect,
  lotusBloomEffect,
  musicNoteEffect,
  musicSanctumEffect,
  plumPetalEffect,
  sleepEffect,
  soundBladeEffect,
  springGrassEffect,
  stringSignEffect,
  waterStepEffect,
  zitherStringsEffect,
} from './music-effects';
import { phoenixEffect, phoenixPlumeEffect } from './phoenix-effects';
import { fishTailEffect, powderCloudEffect, waterFallEffect, whaleBackEffect } from './sea-effects';
import {
  chainBindEffect,
  chainLinkEffect,
  chainPillarEffect,
  hookBladeEffect,
  inkEyesEffect,
  inkSignEffect,
  moonPhaseEffect,
  moonSlashEffect,
  moonWhirlEffect,
  shadePoolEffect,
  shadowChainsEffect,
  shadowFigureEffect,
  soulEffect,
} from './shadow-effects';
import { goldenStatueEffect, orbitingPlateEffect } from './statue-effects';
import {
  fallingSwordEffect,
  flyingSwordEffect,
  goldenDaggerEffect,
  goldenSwordEffect,
  greatSwordEffect,
  orbitingSwordEffect,
  plantedSwordEffect,
  spiritSwordEffect,
  swordSweepEffect,
  swordThrustEffect,
  swordWaveEffect,
} from './sword-effects';
import {
  cloudBankEffect,
  goldenArrayEffect,
  goldenCoreEffect,
  goldenCrackEffect,
  goldenImpactEffect,
  groundScarEffect,
  inkSplashEffect,
  inkStrokeEffect,
  lightCurtainEffect,
  mirrorSlashEffect,
  skyLightEffect,
  skyRayEffect,
  slashBloomEffect,
  swordDomainEffect,
  swordImpactEffect,
  swordSignEffect,
} from './sword-scene-effects';
import {
  elementOrbEffect,
  fiveSealEffect,
  groundShadeEffect,
  talismanSignEffect,
  talismanSlipEffect,
} from './talisman-effects';
import { birdEffect, butterflyEffect, grassEffect } from './wildlife-effects';
import { dustEffect, gustEffect, tornadoEffect } from './wind-effects';

/** Cần có ngay khi vào game. */
const CORE_BUILDERS = {
  swordSweep: swordSweepEffect,
  fireball: fireballEffect,
  explosion: explosionEffect,
  iceSpikes: iceSpikesEffect,
  lightningBolt: lightningBoltEffect,
  lightningStrike: lightningStrikeEffect,
  spiritOrb: spiritOrbEffect,
  darkOrb: darkOrbEffect,
  venomShot: venomShotEffect,
  gust: gustEffect,
  runeCircle: runeCircleEffect,
  shockwave: shockwaveEffect,
  soundWave: soundWaveEffect,
  spiritShield: spiritShieldEffect,
  hit: hitEffect,
  criticalHit: criticalHitEffect,
  dust: dustEffect,
  groundSlam: groundSlamEffect,
  portal: portalEffect,
  orbitingSword: orbitingSwordEffect,
  lightBeam: lightBeamEffect,
  iceBlock: iceBlockEffect,
  bird: birdEffect,
  grass: grassEffect,
  butterfly: butterflyEffect,
  spiritArrow: spiritArrowEffect,
  groundCrack: groundCrackEffect,
  musicNote: musicNoteEffect,
};

/** Xưởng vẽ làm dần trong lúc chơi. */
const LATE_BUILDERS = {
  crater: craterEffect,
  stoneSlab: stoneSlabEffect,
  stoneChunk: stoneChunkEffect,
  groundShade: groundShadeEffect,
  spiritSword: spiritSwordEffect,
  foxfire: foxfireEffect,
  webShot: webShotEffect,
  bloodShot: bloodShotEffect,
  crescent: crescentEffect,
  greatSword: greatSwordEffect,
  swordImpact: swordImpactEffect,
  cloudBank: cloudBankEffect,
  inkStroke: inkStrokeEffect,
  inkSplash: inkSplashEffect,
  slashBloom: slashBloomEffect,
  groundScar: groundScarEffect,
  tornado: tornadoEffect,
  groundFire: groundFireEffect,
  smoke: smokeEffect,
  attackOmen: attackOmenEffect,
  shieldBlock: shieldBlockEffect,
  stoneSpikes: stoneSpikesEffect,
  bloodSpout: bloodSpoutEffect,
  iceBreath: iceBreathEffect,
  fallingSword: fallingSwordEffect,
  leaderAura: leaderAuraEffect,
  dizzyStars: dizzyStarsEffect,
  sleep: sleepEffect,
  ironShot: ironShotEffect,
  featherShot: featherShotEffect,
  powderCloud: powderCloudEffect,
  waterFall: waterFallEffect,
  fishTail: fishTailEffect,
  whaleBack: whaleBackEffect,
  bubbleShot: bubbleShotEffect,
  fluteNote: fluteNoteEffect,
  pearlShot: pearlShotEffect,
  coralShard: coralShardEffect,
  tearSplash: tearSplashEffect,
  crackle: crackleEffect,
  healingSong: healingSongEffect,
  bubbleColumn: bubbleColumnEffect,
  spiritCoil: spiritCoilEffect,
  sunHalo: sunHaloEffect,
  jadeDais: jadeDaisEffect,
  jadePillar: jadePillarEffect,
  innerCore: innerCoreEffect,
};

/** Hình riêng của từng phái: có người phái ấy trong khu mới nạp, kẻo mỗi máy phải giữ hình của cả sáu phái. */
const CLASS_BUILDERS = {
  kiem: {
    swordWave: swordWaveEffect,
    flyingSword: flyingSwordEffect,
    swordDomain: swordDomainEffect,
    swordSign: swordSignEffect,
    plantedSword: plantedSwordEffect,
    mirrorSlash: mirrorSlashEffect,
    skyLight: skyLightEffect,
    lightCurtain: lightCurtainEffect,
    skyRay: skyRayEffect,
    swordThrust: swordThrustEffect,
    goldenCore: goldenCoreEffect,
    goldenArray: goldenArrayEffect,
    goldenCrack: goldenCrackEffect,
    goldenDagger: goldenDaggerEffect,
    goldenSword: goldenSwordEffect,
    goldenImpact: goldenImpactEffect,
  },
  phap: {
    meteor: meteorEffect,
    meteorImpact: meteorImpactEffect,
    lightningField: lightningFieldEffect,
    elementBurst: elementBurstEffect,
    talismanSign: talismanSignEffect,
    talismanSlip: talismanSlipEffect,
    fireGather: fireGatherEffect,
    hotStone: hotStoneEffect,
    frostCreep: frostCreepEffect,
    iceShard: iceShardEffect,
    elementOrb: elementOrbEffect,
    fiveSeal: fiveSealEffect,
  },
  the: {
    earthSign: earthSignEffect,
    giantAxe: giantAxeEffect,
    skySplit: skySplitEffect,
    spiritBull: spiritBullEffect,
    ironBell: ironBellEffect,
    goldenStatue: goldenStatueEffect,
    axeCleave: axeCleaveEffect,
    axeWhirl: axeWhirlEffect,
    orbitingRock: orbitingRockEffect,
    shatter: shatterEffect,
    orbitingPlate: orbitingPlateEffect,
  },
  cung: {
    featherSign: featherSignEffect,
    plume: plumeEffect,
    cloudRing: cloudRingEffect,
    skyStar: skyStarEffect,
    sunDisc: sunDiscEffect,
    constellation: constellationEffect,
    seekerArrow: seekerArrowEffect,
    pinArrow: pinArrowEffect,
    pierceArrow: pierceArrowEffect,
    sunArrow: sunArrowEffect,
    pinSeal: pinSealEffect,
    starArrow: starArrowEffect,
  },
  cam: {
    stringSign: stringSignEffect,
    springGrass: springGrassEffect,
    waterStep: waterStepEffect,
    jadeStrand: jadeStrandEffect,
    plumPetal: plumPetalEffect,
    phoenixPlume: phoenixPlumeEffect,
    soundBlade: soundBladeEffect,
    zitherStrings: zitherStringsEffect,
    lotusBloom: lotusBloomEffect,
    musicSanctum: musicSanctumEffect,
    phoenix: phoenixEffect,
  },
  anh: {
    inkSign: inkSignEffect,
    soul: soulEffect,
    moonPhase: moonPhaseEffect,
    moonSlash: moonSlashEffect,
    inkEyes: inkEyesEffect,
    shadowFigure: shadowFigureEffect,
    chainPillar: chainPillarEffect,
    paradeGhost: paradeGhostEffect,
    inkMist: inkMistEffect,
    hookBlade: hookBladeEffect,
    chainLink: chainLinkEffect,
    moonWhirl: moonWhirlEffect,
    shadePool: shadePoolEffect,
    shadowChains: shadowChainsEffect,
    chainBind: chainBindEffect,
    reaper: reaperEffect,
    ghostClaw: ghostClawEffect,
    orbitingGhost: orbitingGhostEffect,
  },
};

type ClassBuilders = typeof CLASS_BUILDERS;
type ClassEffectId = { [Id in ClassId]: keyof ClassBuilders[Id] }[ClassId];
export type EffectId = keyof typeof CORE_BUILDERS | keyof typeof LATE_BUILDERS | ClassEffectId;
const BUILDERS = {
  ...CORE_BUILDERS,
  ...LATE_BUILDERS,
  ...Object.assign({}, ...Object.values(CLASS_BUILDERS)),
} as Record<EffectId, () => EffectAnimation>;

export const CORE_EFFECTS = Object.keys(CORE_BUILDERS) as EffectId[];

export const LATE_EFFECTS = Object.keys(LATE_BUILDERS) as EffectId[];

export const classEffects = (classId: ClassId) => Object.keys(CLASS_BUILDERS[classId]) as EffectId[];

const animations = new Map<string, EffectAnimation>();

export function effectAnimation(effect: EffectId): EffectAnimation {
  let animation = animations.get(effect);
  if (!animation) {
    animations.set(effect, (animation = BUILDERS[effect]()));
  }
  return animation;
}
