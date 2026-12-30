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
/** Danh sách mọi hiệu ứng. Thêm hiệu ứng mới: viết hàm ở file cùng nhóm rồi ghi vào một trong hai bảng. */
import {
  attackOmenEffect,
  leaderAuraEffect,
  lightBeamEffect,
  portalEffect,
  riftEffect,
  runeCircleEffect,
  spiritOrbEffect,
  spiritShieldEffect,
} from './arcane-effects';
import {
  axeCleaveEffect,
  axeWhirlEffect,
  dizzyStarsEffect,
  groundCrackEffect,
  orbitingRockEffect,
} from './axe-effects';
import {
  pierceArrowEffect,
  pinArrowEffect,
  pinSealEffect,
  seekerArrowEffect,
  spiritArrowEffect,
  sunArrowEffect,
} from './bow-effects';
import {
  elementBurstEffect,
  ghostClawEffect,
  orbitingGhostEffect,
  orbitingPlateEffect,
  phoenixEffect,
  shatterEffect,
  starArrowEffect,
} from './core-skill-effects';
import type { EffectAnimation } from './effect-animation';
import { explosionEffect, fireballEffect, groundFireEffect, meteorEffect, meteorImpactEffect } from './fire-effects';
import {
  bloodSpoutEffect,
  groundSlamEffect,
  shieldBlockEffect,
  shockwaveEffect,
  soundWaveEffect,
  stoneSpikesEffect,
} from './hit-effects';
import { criticalHitEffect, hitEffect } from './impact-effects';
import { iceBlockEffect, iceBreathEffect, iceSpikesEffect } from './ice-effects';
import { lightningBoltEffect, lightningFieldEffect, lightningStrikeEffect } from './lightning-effects';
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
  lotusBloomEffect,
  musicNoteEffect,
  musicSanctumEffect,
  sleepEffect,
  soundBladeEffect,
  zitherStringsEffect,
} from './music-effects';
import { fishTailEffect, powderCloudEffect, waterFallEffect, whaleBackEffect } from './sea-effects';
import {
  chainBindEffect,
  chainLinkEffect,
  hookBladeEffect,
  moonWhirlEffect,
  reaperEffect,
  shadePoolEffect,
  shadowChainsEffect,
} from './shadow-effects';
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
  swordWave: swordWaveEffect,
  spiritSword: spiritSwordEffect,
  foxfire: foxfireEffect,
  webShot: webShotEffect,
  bloodShot: bloodShotEffect,
  crescent: crescentEffect,
  flyingSword: flyingSwordEffect,
  swordDomain: swordDomainEffect,
  swordSign: swordSignEffect,
  plantedSword: plantedSwordEffect,
  greatSword: greatSwordEffect,
  swordImpact: swordImpactEffect,
  mirrorSlash: mirrorSlashEffect,
  cloudBank: cloudBankEffect,
  skyLight: skyLightEffect,
  inkStroke: inkStrokeEffect,
  inkSplash: inkSplashEffect,
  lightCurtain: lightCurtainEffect,
  skyRay: skyRayEffect,
  swordThrust: swordThrustEffect,
  slashBloom: slashBloomEffect,
  groundScar: groundScarEffect,
  tornado: tornadoEffect,
  meteor: meteorEffect,
  meteorImpact: meteorImpactEffect,
  groundFire: groundFireEffect,
  lightningField: lightningFieldEffect,
  rift: riftEffect,
  smoke: smokeEffect,
  attackOmen: attackOmenEffect,
  shieldBlock: shieldBlockEffect,
  stoneSpikes: stoneSpikesEffect,
  bloodSpout: bloodSpoutEffect,
  iceBreath: iceBreathEffect,
  fallingSword: fallingSwordEffect,
  leaderAura: leaderAuraEffect,
  axeCleave: axeCleaveEffect,
  axeWhirl: axeWhirlEffect,
  orbitingRock: orbitingRockEffect,
  dizzyStars: dizzyStarsEffect,
  seekerArrow: seekerArrowEffect,
  pinArrow: pinArrowEffect,
  pierceArrow: pierceArrowEffect,
  sunArrow: sunArrowEffect,
  pinSeal: pinSealEffect,
  soundBlade: soundBladeEffect,
  zitherStrings: zitherStringsEffect,
  lotusBloom: lotusBloomEffect,
  musicSanctum: musicSanctumEffect,
  sleep: sleepEffect,
  hookBlade: hookBladeEffect,
  chainLink: chainLinkEffect,
  moonWhirl: moonWhirlEffect,
  shadePool: shadePoolEffect,
  shadowChains: shadowChainsEffect,
  chainBind: chainBindEffect,
  reaper: reaperEffect,
  goldenCore: goldenCoreEffect,
  goldenArray: goldenArrayEffect,
  goldenCrack: goldenCrackEffect,
  goldenDagger: goldenDaggerEffect,
  goldenSword: goldenSwordEffect,
  goldenImpact: goldenImpactEffect,
  elementBurst: elementBurstEffect,
  shatter: shatterEffect,
  starArrow: starArrowEffect,
  phoenix: phoenixEffect,
  ghostClaw: ghostClawEffect,
  orbitingPlate: orbitingPlateEffect,
  orbitingGhost: orbitingGhostEffect,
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
};

export type EffectId = keyof typeof CORE_BUILDERS | keyof typeof LATE_BUILDERS;
const BUILDERS: Record<EffectId, () => EffectAnimation> = { ...CORE_BUILDERS, ...LATE_BUILDERS };

export const CORE_EFFECTS = Object.keys(CORE_BUILDERS) as EffectId[];

export const LATE_EFFECTS = Object.keys(LATE_BUILDERS) as EffectId[];

const animations = new Map<string, EffectAnimation>();

export function effectAnimation(effect: EffectId): EffectAnimation {
  let animation = animations.get(effect);
  if (!animation) {
    animations.set(effect, (animation = BUILDERS[effect]()));
  }
  return animation;
}
