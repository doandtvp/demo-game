import { createCharacter, Rng, summarizeCharacter } from '@ctl/shared';
import type { Character } from '@ctl/shared';
import { soloSaves } from '../../app/solo-saves';
import type { SoloSave } from '../../app/solo-saves';
import { drawHills } from '../../art/environment/hills';
import { drawParticleSprites } from '../../art/environment/particle-sprites';
import { drawMist, drawSun } from '../../art/environment/sky';
import { animatedHero } from '../animated-hero';
import { h, img } from '../dom';
import type { Child } from '../dom';
import { removalWarning } from '../save-code';
import type { Ui } from '../ui';
import { AccountScreens } from './account-screens';
import { CharacterCreation } from './character-creation';
import { CloudScreens } from './cloud-screens';
import { renderRoster } from './roster';

const VERSION = 'v0.5';

/** Màn mở đầu: chọn chơi mạng hay một mình, tạo và chọn nhân vật. */
export class TitleScreen {
  isOpen = false;
  private accounts = new AccountScreens(this);
  /** Chỉ có ở trang chơi một mình. */
  private cloudScreens: CloudScreens | null;
  private scenery: HTMLElement | null = null;
  constructor(public ui: Ui) {
    const { cloud } = ui.app;
    this.cloudScreens = cloud && new CloudScreens(this, cloud);
  }

  open() {
    this.isOpen = true;
    const { cloudScreens } = this;
    const choices = cloudScreens
      ? [
          h('button.plaque.red', { onclick: () => this.showSoloMenu() }, 'Vào game'),
          h('button.plaque', { onclick: () => cloudScreens.showRestore() }, 'Nhập mã riêng'),
          h('small.solo-note', {}, 'Đã chơi ở máy khác thì nhập mã riêng để lấy nhân vật về'),
        ]
      : [
          h('button.plaque.red', { onclick: () => void this.accounts.open() }, 'Chơi mạng'),
          h('button.plaque', { onclick: () => this.showSoloMenu() }, 'Chơi một mình'),
          h('small.solo-note', {}, 'Nhân vật chơi một mình lưu riêng ở máy này'),
        ];
    const page = this.showPage(...choices);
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

  /** Chưa có ai thì đi tạo nhân vật luôn. */
  showSoloMenu() {
    const saves = soloSaves.list();
    if (!saves.length) return this.showCharacterCreation(false);
    const { cloud } = this.ui.app;
    const characterIn = (slot: number) => saves.find(save => save.slot === slot)!;
    const roster = renderRoster(
      saves.map(({ slot, character }) => summarizeCharacter(slot, character)),
      {
        onPlay: ({ id }) => this.startSolo(characterIn(id)),
        onRemove: ({ id }) => {
          cloud?.forget(id);
          soloSaves.remove(id);
          this.showSoloMenu();
        },
        onCreate: () => this.showCharacterCreation(false),
        removalWarning: cloud ? ({ id, name }) => removalWarning(cloud, id, name) : undefined,
      },
    );
    this.showPage(...roster, h('button.btn', { onclick: () => this.open() }, 'Quay lại'));
  }

  showCharacterCreation(isOnline: boolean) {
    const creation = new CharacterCreation({
      onCancel: () => (isOnline ? this.accounts.leaveCreation() : this.leaveSoloCreation()),
      onCreate: (name, classId, spiritRoot) =>
        isOnline
          ? this.accounts.createCharacter(name, classId, spiritRoot)
          : this.createSolo(createCharacter(name, classId, spiritRoot, new Rng(Date.now() & 0x7fffffff))),
    });
    this.ui.modal.show(h('div.title-screen.creating', {}, this.renderScenery(), creation.element));
    creation.focus();
  }

  /** Chưa có ai thì về hẳn màn mở đầu, kẻo quay lại đúng bảng này mãi. */
  private leaveSoloCreation() {
    if (soloSaves.list().length) {
      this.showSoloMenu();
    } else {
      this.open();
    }
  }
  private createSolo(character: Character) {
    const slot = soloSaves.freeSlot();
    if (slot === null) throw new Error('Đã đủ nhân vật, hãy xóa bớt một người');
    const save = { slot, character };
    const { cloud } = this.ui.app;
    if (!cloud || !this.cloudScreens) return this.enterSolo(save);
    soloSaves.write(save);
    cloud.follow(save);
    this.cloudScreens.showNewCode(save, () => this.enterSolo(save));
  }
  /** Có bản trên mạng thì xem bản nào mới hơn rồi mới vào. */
  private async startSolo(save: SoloSave) {
    const { cloud } = this.ui.app;
    if (!cloud || !this.cloudScreens) return this.enterSolo(save);
    const { slot } = save;
    const check = await cloud.check(save);
    if (check.choice === 'local') return this.enterSolo(save);
    const useCloud = () => this.enterSolo(cloud.adopt(slot, cloud.linkOf(slot).code, check.cloud));
    if (check.choice === 'cloud') return useCloud();
    this.cloudScreens.askWhichSave(save.character, check.cloud, choice => {
      if (choice === 'cloud') return useCloud();
      cloud.keepLocal(slot, check.cloud);
      this.enterSolo(save);
    });
  }
  private enterSolo(save: SoloSave) {
    this.enterGame(() => this.ui.app.start(save));
  }

  enterGame(start?: () => void) {
    this.isOpen = false;
    this.ui.enterGame(start);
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
