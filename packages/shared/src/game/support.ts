/** Hồi máu và tăng công cho mình và đồng đội. */
import { isWithin } from '../world/terrain';
import type { Game } from './game';

/** Người trên cao hay dưới thấp hơn mức này thì không nghe thấy. */
const ALLY_HEIGHT = 120;

/** Chính mình và những người cùng tổ đội còn đứng được, trong tầm quanh một điểm. */
export const alliesAround = (player: Game, center: { x: number; y: number }, range: number): Game[] =>
  player.world.players.filter(
    other =>
      (other === player || (!!player.partyId && other.partyId === player.partyId)) &&
      other.deadTimer <= 0 &&
      isWithin(other.motion, center, range, ALLY_HEIGHT),
  );

/** Hồi bấy nhiêu phần máu tối đa. Trả về lượng máu thật sự hồi được. */
export function healByFraction(player: Game, fraction: number): number {
  if (player.deadTimer > 0 || player.world.replica) return 0;
  const { character, stats } = player;
  const amount = Math.max(0, Math.min(stats.hp - character.hp, Math.round(stats.hp * fraction)));
  character.hp += amount;
  return amount;
}

/** Tăng công một lúc. Đang có mức cao hơn thì giữ mức cao hơn, không cộng dồn. */
export function boostAttack(player: Game, attackBoost: number, seconds: number) {
  if (player.boostTimer > 0 && player.attackBoost > attackBoost) return;
  player.attackBoost = attackBoost;
  player.boostTimer = seconds;
}

/** Công lực ngay lúc này, tính cả phần đang được tăng. */
export const attackNow = ({ stats, boostTimer, attackBoost }: Game) =>
  stats.atk * (boostTimer > 0 ? 1 + attackBoost : 1);
