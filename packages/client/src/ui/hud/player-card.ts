import { combatPower, expToLevelUp, isReadyForTribulation, realmTitle } from '@ctl/shared';
import type { Character, Game } from '@ctl/shared';
import { miscIcon } from '../../art/icons/misc-icon';
import { formatNumber, h, img } from '../dom';
import { heroPortrait, robeTierOf } from '../hero-portrait';
import { Counter, setText, ValueBar } from './live-dom';

/** Góc trái trên: chân dung, cấp, sinh lực, linh lực, exp và tài sản. */
export class PlayerCard {
  readonly element: HTMLElement;
  private portrait = h('div.portrait');
  private portraitKey = '';
  private level = h('b.level-badge');
  private name = h('b');
  private realm = h('span');
  private hp = new ValueBar('hp');
  private mp = new ValueBar('mp');
  private exp = new ValueBar('xp');
  private gold = new Counter();
  private stones = new Counter();
  private power = new Counter('Chiến lực');

  constructor(onClick: () => void) {
    this.element = h(
      'div.player-card',
      { onclick: onClick },
      h('div.portrait-frame', {}, this.portrait, h('i.portrait-ring'), this.level),
      h(
        'div.player-info',
        {},
        h('div.player-name', {}, this.name, this.realm),
        this.hp.element,
        this.mp.element,
        this.exp.element,
        h(
          'div.wealth',
          {},
          img(miscIcon('gold')),
          this.gold.element,
          img(miscIcon('stone')),
          this.stones.element,
          img(miscIcon('attack')),
          this.power.element,
        ),
      ),
    );
  }

  update({ character, stats }: Game) {
    const { hp, mp, exp, level } = character;
    const expRatio = exp / expToLevelUp(level);
    setText(this.level, String(level));
    setText(this.name, character.name);
    setText(this.realm, isReadyForTribulation(character) ? 'Luyện Khí viên mãn' : realmTitle(level));
    this.hp.set(hp / stats.hp, `${formatNumber(Math.ceil(hp))} / ${formatNumber(stats.hp)}`);
    this.mp.set(mp / stats.mp, `${formatNumber(mp)} / ${formatNumber(stats.mp)}`);
    this.exp.set(expRatio, `${Math.floor(expRatio * 100)}%`);
    this.gold.set(character.gold);
    this.stones.set(character.stones);
    this.power.set(combatPower(character));
    this.updatePortrait(character);
  }

  private updatePortrait(character: Character) {
    const key = character.classId + robeTierOf(character);
    if (key === this.portraitKey) return;
    this.portraitKey = key;
    this.portrait.replaceChildren(img(heroPortrait(character.classId, robeTierOf(character), 0)));
  }
}
