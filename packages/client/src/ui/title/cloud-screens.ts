import { parseSaveCode, SAVE_CODE_LENGTH, summarizeCharacter } from '@ctl/shared';
import type { Character, CloudSave } from '@ctl/shared';
import type { CloudSaves } from '../../app/cloud-saves';
import type { SoloSave } from '../../app/solo-saves';
import { animatedHero } from '../animated-hero';
import { h } from '../dom';
import { formatDuration } from '../farm-report';
import { renderSaveCode } from '../save-code';
import { singleFlight } from './single-flight';
import type { TitleScreen } from './title-screen';

const TIME_FORMAT = new Intl.DateTimeFormat('vi-VN', {
  hour: '2-digit',
  minute: '2-digit',
  day: 'numeric',
  month: 'numeric',
});

/** Những trang chỉ có khi nhân vật được lưu trên mạng: đưa mã riêng, nhập mã, chọn giữa hai bản. */
export class CloudScreens {
  constructor(
    private title: TitleScreen,
    private cloud: CloudSaves,
  ) {}

  /** Vừa tạo nhân vật xong: dặn giữ mã trước khi vào chơi. */
  showNewCode({ slot, character }: SoloSave, onPlay: () => void) {
    this.title.showPage(
      h(
        'div.code-sheet',
        {},
        h('h2', {}, `Mã riêng của ${character.name}`),
        renderSaveCode(this.cloud.linkOf(slot).code),
        h('p', {}, 'Đổi máy hay lỡ xóa trình duyệt thì nhập mã này để chơi tiếp. Xem lại được trong Cài đặt.'),
        h('p.muted', {}, 'Ai có mã cũng lấy được nhân vật, đừng đăng lên chỗ đông người.'),
        h('div.row', {}, h('button.btn.gold', { onclick: onPlay }, 'Vào chơi')),
      ),
    );
  }

  showRestore() {
    const input = h<HTMLInputElement>('input', {
      name: 'code',
      autocomplete: 'off',
      autocapitalize: 'characters',
      spellcheck: 'false',
      // chừa chỗ cho dấu cách và gạch nối
      maxlength: SAVE_CODE_LENGTH * 2,
    });
    const problem = h('p.form-error', { role: 'alert' });
    const submit = singleFlight(problem, async () => {
      const code = parseSaveCode(input.value);
      if (!code) throw new Error(`Mã riêng gồm ${SAVE_CODE_LENGTH} chữ và số, hãy xem lại`);
      await this.cloud.restore(code);
      this.title.showSoloMenu();
    });
    const form = h(
      'form.sign-in',
      {
        onsubmit: (event: Event) => {
          event.preventDefault();
          void submit(undefined);
        },
      },
      h('label.field', {}, h('span', {}, 'Mã riêng'), input),
      problem,
      h(
        'div.row',
        {},
        h('button.btn', { type: 'button', onclick: () => this.title.open() }, 'Quay lại'),
        h('button.btn.gold', { type: 'submit' }, 'Lấy nhân vật về'),
      ),
    );
    this.title.showPage(form);
    input.focus();
  }

  /** Hai máy đã chơi rẽ nhau: chọn bên nào thì bên kia mất đoạn chơi riêng. */
  askWhichSave(local: Character, cloud: CloudSave, onChoose: (choice: 'local' | 'cloud') => void) {
    const choice = (character: Character, where: string, onclick: () => void) => {
      const { classId, robeTier, weaponTier, level } = summarizeCharacter(0, character);
      return h(
        'div.roster-hero',
        {},
        h(
          'button.pick-btn',
          { onclick },
          animatedHero(classId, robeTier, weaponTier),
          h('b', {}, `Cấp ${level}`),
          h('small', {}, `Đã chơi ${formatDuration(character.playTime)}`),
          h('small', {}, where),
        ),
      );
    };
    this.title.showPage(
      h('p.waiting', { role: 'alert' }, `${local.name} đã chơi ở hai máy, chọn một bản để đi tiếp`),
      h(
        'div.roster',
        {},
        choice(local, 'Bản ở máy này', () => onChoose('local')),
        choice(cloud.character, `Trên mạng, ${TIME_FORMAT.format(cloud.savedAt)}`, () => onChoose('cloud')),
      ),
      h('button.btn', { onclick: () => this.title.showSoloMenu() }, 'Quay lại'),
    );
  }
}
