/** Loài nào đánh kiểu nào. Thêm kiểu mới: viết một file bên cạnh rồi ghi tên vào bảng này. */
import type { MobAi } from '../../content/mobs/mob-types';
import { blinker } from './blinker';
import { bloodGuardian } from './blood-guardian';
import { bomber } from './bomber';
import { caster } from './caster';
import { flyer } from './flyer';
import { dustMoth } from './dust-moth';
import { fishHead } from './fish-head';
import { fishHeart } from './fish-heart';
import { charger, meleeWalker, spitter } from './ground';
import { heartDemon } from './heart-demon';
import { decoy, echo } from './illusions';
import { islandTurtle } from './island-turtle';
import { leaper } from './leaper';
import { mermaidQueen } from './mermaid-queen';
import { mermaidSinger } from './mermaid-singer';
import { mirrorDemon } from './mirror-demon';
import { moonEnvoy } from './moon-envoy';
import { mothQueen } from './moth-queen';
import { pincerCrab } from './pincer-crab';
import type { MobBehavior } from './shared';
import { shieldGuard } from './shield-guard';
import { spinner } from './spinner';
import { swordDragon } from './sword-dragon';
import { swordfish } from './swordfish';
import { whiteRooster } from './white-rooster';
import { wolfKing } from './wolf-king';

/** Mộc nhân không đánh trả nên không có trong bảng. */
export const MOB_BEHAVIORS: Record<Exclude<MobAi, 'dummy'>, MobBehavior> = {
  walk: meleeWalker,
  charge: charger,
  spit: spitter,
  fly: flyer,
  blink: blinker,
  leap: leaper,
  spin: spinner,
  guard: shieldGuard,
  bomb: bomber,
  cast: caster,
  boss: wolfKing,
  blood: bloodGuardian,
  dragon: swordDragon,
  shadow: heartDemon,
  pincer: pincerCrab,
  lunge: swordfish,
  island: islandTurtle,
  dust: dustMoth,
  moth: mothQueen,
  fishHead,
  heart: fishHeart,
  rooster: whiteRooster,
  sing: mermaidSinger,
  weep: mermaidQueen,
  mirror: mirrorDemon,
  envoy: moonEnvoy,
  decoy,
  echo,
};
