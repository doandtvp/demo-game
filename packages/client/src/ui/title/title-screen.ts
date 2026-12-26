import { createCharacter, realmTitle, Rng } from '@ctl/shared';
import type { Character } from '@ctl/shared';
import { loadSavedCharacter } from '../../app/storage';
import { drawHills } from '../../art/environment/hills';
import { drawParticleSprites } from '../../art/environment/particle-sprites';
import { drawMist, drawSun } from '../../art/environment/sky';
import { animatedHero } from '../animated-hero';
import { h, img } from '../dom';
import type { Child } from '../dom';
import { robeTierOf, weaponTierOf } from '../hero-portrait';
import type { Ui } from '../ui';
import { AccountScreens } from './account-screens';
import { CharacterCreation } from './character-creation';

const VERSION = 'v0.4';

/** Màn mở đầu: chọn chơi mạng hay một mình, tạo và chọn nhân vật. */
export class TitleScreen {
  isOpen = false;
  private accounts = new AccountScreens(this);
  private scenery: HTMLElement | null = null;
  constructor(public ui: Ui) {}

  open() {
    this.isOpen = true;
    const page = this.showPage(
      h('button.plaque.red', { onclick: () => void this.accounts.open() }, 'Chơi mạng'),
      h('button.plaque', { onclick: () => this.showSoloMenu() }, 'Chơi một mình'),
    );
    page.append(h('small.version', {}, VERSION));
  }

  /** Trang của màn mở đầu: cảnh núi phía sau, tên game ở trên, nội dung ở dưới. Nút đầu tiên được chọn sẵn. */
  showPage(...children: Child[]) {
    const logo = h('div.logo', {}, h('h1', {}, 'Cửu Thiên Lộ'), h('i.seal'));
    const page = h('div.title-screen', {}, this.renderScenery(), h('div.title-content', {}, logo, ...children));
    this.ui.modal.show(page);
    page.querySelector('button')?.focus();
    return page;
  }

  showSoloMenu() {
    const save = loadSavedCharacter();
    const startNew = () => {
      if (!save || confirm(`Bắt đầu lại sẽ xóa nhân vật ${save.name}. Tiếp tục?`)) {
        this.showCharacterCreation(false);
      }
    };
    this.showPage(
      save && this.renderLastCharacter(save),
      save && h('button.plaque.red', { onclick: () => this.startSolo(save) }, 'Tiếp tục'),
      h('button.plaque', { onclick: startNew }, 'Nhân vật mới'),
      h('button.btn', { onclick: () => this.open() }, 'Quay lại'),
    );
  }

  showCharacterCreation(isOnline: boolean) {
    const creation = new CharacterCreation({
      onCancel: () => (isOnline ? this.accounts.leaveCreation() : this.showSoloMenu()),
      onCreate: (name, classId, spiritRoot) =>
        isOnline
          ? this.accounts.createCharacter(name, classId, spiritRoot)
          : this.startSolo(createCharacter(name, classId, spiritRoot, new Rng(Date.now() & 0x7fffffff))),
    });
    this.ui.modal.show(h('div.title-screen.creating', {}, this.renderScenery(), creation.element));
    creation.focus();
  }

  private startSolo(character: Character) {
    this.enterGame(() => this.ui.app.start(character));
  }

  enterGame(start?: () => void) {
    this.isOpen = false;
    this.ui.enterGame(start);
  }

  private renderLastCharacter(save: Character) {
    return h(
      'div.last-character',
      {},
      animatedHero(save.classId, robeTierOf(save), weaponTierOf(save)),
      h('b', {}, save.name),
      h('small', {}, realmTitle(save.level)),
    );
  }

  /** Núi, sương và người ngự kiếm, dựng từ chính hình vẽ trong game. Chỉ dựng một lần để cảnh không giật lại. */
  private renderScenery() {
    const layer = (canvas: HTMLCanvasElement, className: string) =>
      h('i.' + className, { style: `background-image:url(${canvas.toDataURL()})` });
    return (this.scenery ??= h(
      'div.scenery',
      { 'aria-hidden': 'true' },
      h('div.sun', {}, img(drawSun('#fff0c0').toDataURL())),
      layer(drawHills('village', 0), 'hills-far'),
      layer(drawMist('clouds'), 'mist-back'),
      layer(drawHills('village', 1), 'hills-middle'),
      h('div.rider', {}, animatedHero('kiem', 2, 0, [['fly', 0]]), img(drawParticleSprites().flightSword.toDataURL())),
      layer(drawHills('village', 2), 'hills-near'),
      layer(drawMist('clouds'), 'mist-front'),
    ));
  }
}
