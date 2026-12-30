import { combatPower, cultivationTitle, expToLevelUp } from '@ctl/shared';
import type { Character, Game } from '@ctl/shared';
import { miscIcon } from '../../art/icons/misc-icon';
import { formatNumber, h, img } from '../dom';
import { heroPortrait, robeTierOf } from '../hero-portrait';
import { Counter, ValueBar, setBar, setText } from './live-dom';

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
  /** Sợi kinh nghiệm dưới đáy màn hình, đặt ngoài thẻ. */
  readonly expLine: HTMLElement;
  private expFill = h('i');
  private expText = h('span');
  private gold = new Counter();
  private stones = new Counter();
  private power = new Counter('Chiến lực');

  constructor(onClick: () => void) {
    this.expLine = h('div.exp-line', {}, this.expFill, this.expText);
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
        h(
          'div.wealth',
          {},
          h('div', {}, img(miscIcon('gold')), this.gold.element),
          h('div', {}, img(miscIcon('stone')), this.stones.element),
          h('div', {}, img(miscIcon('attack')), this.power.element),
        ),
      ),
    );
  }

  update({ character, stats }: Game) {
    const { hp, mp, exp, level } = character;
    const expRatio = exp / expToLevelUp(level);
    setText(this.level, String(level));
    setText(this.name, character.name);
    setText(this.realm, cultivationTitle(character));
    this.hp.set(hp / stats.hp, `${formatNumber(Math.ceil(hp))} / ${formatNumber(stats.hp)}`);
    this.mp.set(mp / stats.mp, `${formatNumber(mp)} / ${formatNumber(stats.mp)}`);
    setBar(this.expFill, expRatio);
    setText(this.expText, `Kinh nghiệm ${Math.floor(expRatio * 100)}%`);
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
