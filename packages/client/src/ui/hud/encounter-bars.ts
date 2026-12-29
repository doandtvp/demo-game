import {
  dungeonRoom,
  DUNGEONS,
  elementMultiplier,
  isDungeonId,
  isHeartDemon,
  isHiding,
  levelThreat,
  mobName,
  TRIBULATIONS,
} from '@ctl/shared';
import type { Game, Mob } from '@ctl/shared';
import { formatNumber, h } from '../dom';
import { elementIcon } from '../ui-icons';
import { setBar, setImage, setPips, setText } from './live-dom';

const BOSS_BAR_RANGE = 420;
const LOW_TIME_SECONDS = 60;
/** Đèn còn ít hơn chừng này thì thanh lửa nhấp nháy. */
const DYING_FLAME = 0.35;

/** Thanh máu của trùm hoặc thủ lĩnh đang giao chiến gần nhất. */
export class BossBar {
  private name = h('b');
  private trail = h('i.bar-trail');
  private fill = h('i');
  private hp = h('span');
  private sign = h<HTMLImageElement>('img.element-sign', { alt: '' });
  readonly element = h('div.boss-bar', {}, this.sign, this.name, h('div.bar.hp', {}, this.trail, this.fill, this.hp));

  update(game: Game) {
    const boss = findCurrentBoss(game);
    this.element.classList.toggle('on', !!boss);
    if (!boss) return;
    const isRaging = !!boss.def.boss && boss.enraged;
    setText(this.name, mobName(boss.type, boss.rank) + (isRaging ? ', cuồng nộ' : ''));
    this.element.dataset.threat = isHeartDemon(boss) ? 'even' : levelThreat(game.character.level, boss.level);
    const { element } = boss.def;
    setImage(this.sign, elementIcon(element));
    this.sign.classList.toggle('lit', elementMultiplier(game.character.spiritRoot, element) > 1);
    setBar(this.trail, boss.hp / boss.stats.hp);
    setBar(this.fill, boss.hp / boss.stats.hp);
    setText(this.hp, formatNumber(Math.max(0, boss.hp)));
  }
}

/** Trùm được ưu tiên hơn thủ lĩnh, cùng loại thì lấy con gần hơn. */
function findCurrentBoss(game: Game) {
  const distanceTo = (mob: Mob) => Math.abs(mob.body.x - game.motion.x);
  const isBossLike = (mob: Mob) => mob.def.boss || mob.rank === 2 || isHeartDemon(mob);
  return game.mobs
    .filter(
      mob =>
        isBossLike(mob) &&
        !isHiding(mob) &&
        game.isMobActive(mob) &&
        mob.aggressive &&
        distanceTo(mob) < BOSS_BAR_RANGE,
    )
    .sort((a, b) => +!!b.def.boss - +!!a.def.boss || distanceTo(a) - distanceTo(b))[0];
}

/** Đợt thiên kiếp đang chịu. */
export class TribulationTitle {
  readonly element = h('div.tribulation-title');
  update({ tribulation, character }: Game) {
    this.element.classList.toggle('on', !!tribulation && !tribulation.endTimer);
    if (!tribulation) return;
    const { wave } = tribulation;
    // qua mạng, cảnh giới mới có thể tới trước khi thiên kiếp tan
    const waves = TRIBULATIONS[character.realm]?.waves ?? [];
    const goal = waves[wave - 1]?.goal;
    setText(this.element, wave ? `Đợt ${wave} / ${waves.length}${goal ? `, ${goal}` : ''}` : 'Mây kiếp đang tụ');
  }
}

/** Tình hình bí cảnh: phòng, đợt quái, thời gian, số mạng còn lại và ngọn đèn phải giữ. */
export class DungeonBar {
  private room = h('b');
  private waves = h('i.wave-pips');
  private clock = h('span');
  private lives = h('i.life-pips');
  private flame = h('em');
  readonly element = h(
    'div.dungeon-bar',
    {},
    this.room,
    this.waves,
    this.clock,
    this.lives,
    h('div.lamp-flame', { title: 'Lửa còn trong hải đăng' }, this.flame),
  );

  update({ dungeonView, map }: Game) {
    this.element.classList.toggle('on', !!dungeonView);
    if (!dungeonView || !isDungeonId(map.id)) return;
    const { room, wave, waveCount, roomsCleared, timeLeft, lives, flame } = dungeonView;
    const minutes = Math.floor(timeLeft / 60);
    const seconds = Math.floor(timeLeft % 60);
    setText(this.room, dungeonRoom(map.id, room).name);
    setText(this.clock, `${minutes}:${String(seconds).padStart(2, '0')}`);
    this.element.classList.toggle('low', timeLeft < LOW_TIME_SECONDS);
    setPips(this.waves, waveCount, roomsCleared > room ? waveCount : wave);
    setPips(this.lives, DUNGEONS[map.id].lives, lives);
    this.element.classList.toggle('has-lamp', flame !== undefined);
    this.element.classList.toggle('dying-lamp', flame !== undefined && flame < DYING_FLAME);
    setBar(this.flame, flame ?? 0);
  }
}
