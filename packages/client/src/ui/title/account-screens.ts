import type { CharacterSummary, ClassId, ElementId } from '@ctl/shared';
import { storage } from '../../app/storage';
import { h } from '../dom';
import { renderRoster } from './roster';
import { singleFlight } from './single-flight';
import type { TitleScreen } from './title-screen';

const field = (label: string, input: HTMLInputElement) => h('label.field', {}, h('span', {}, label), input);

/** Đăng nhập, danh sách nhân vật và báo mất máy chủ. */
export class AccountScreens {
  private hasCharacters = false;
  constructor(private title: TitleScreen) {}

  private get app() {
    return this.title.ui.app;
  }
  private get api() {
    return this.app.api;
  }
  private renderBackButton() {
    return h('button.btn', { onclick: () => this.title.open() }, 'Quay lại');
  }

  /** Còn phiên cũ thì vào thẳng danh sách nhân vật, không thì hỏi tài khoản. */
  async open() {
    this.api.token = storage.readText('token');
    if (!this.api.token) return this.showSignIn();
    this.title.showPage(h('p.waiting', { role: 'status' }, 'Đang nối tới máy chủ…'));
    try {
      this.showRosterOrCreation(await this.api.listCharacters());
    } catch (error) {
      if ((error as { status?: number }).status === 401) return this.showSignIn();
      this.showOffline((error as Error).message);
    }
  }

  private showOffline(reason: string) {
    this.title.showPage(
      h('p.waiting', { role: 'alert' }, reason),
      h('button.btn.gold', { onclick: () => void this.open() }, 'Thử lại'),
      this.renderBackButton(),
    );
  }

  private showSignIn() {
    const username = h<HTMLInputElement>('input', {
      name: 'username',
      autocomplete: 'username',
      maxlength: 20,
      spellcheck: 'false',
      autocapitalize: 'none',
      value: storage.readText('username'),
    });
    const password = h<HTMLInputElement>('input', {
      name: 'password',
      type: 'password',
      autocomplete: 'current-password',
      maxlength: 72,
    });
    const problem = h('p.form-error', { role: 'alert' });
    const submit = singleFlight(problem, async (action: 'login' | 'register') => {
      await this.api.authenticate(action, username.value, password.value);
      storage.writeText('token', this.api.token);
      storage.writeText('username', username.value);
      this.showRosterOrCreation(await this.api.listCharacters());
    });
    const form = h(
      'form.sign-in',
      {
        onsubmit: (event: Event) => {
          event.preventDefault();
          void submit('login');
        },
      },
      field('Tên đăng nhập', username),
      field('Mật khẩu', password),
      problem,
      h(
        'div.row',
        {},
        h('button.btn', { type: 'button', onclick: () => void submit('register') }, 'Tạo tài khoản'),
        h('button.btn.gold', { type: 'submit' }, 'Đăng nhập'),
      ),
      h('small', {}, 'Mật khẩu từ 8 ký tự. Chưa có cách lấy lại, hãy nhớ kỹ.'),
    );
    this.title.showPage(form, this.renderBackButton());
    (username.value ? password : username).focus();
  }

  /** Tài khoản chưa có ai thì đi tạo nhân vật luôn. */
  private showRosterOrCreation(characters: CharacterSummary[]) {
    if (characters.length) {
      this.showRoster(characters);
    } else {
      this.hasCharacters = false;
      this.title.showCharacterCreation(true);
    }
  }
  /** Rời bảng tạo nhân vật: chưa có ai thì về hẳn màn mở đầu, kẻo quay lại đúng bảng này mãi. */
  leaveCreation() {
    if (this.hasCharacters) {
      void this.open();
    } else {
      this.title.open();
    }
  }

  private showRoster(characters: CharacterSummary[]) {
    this.hasCharacters = characters.length > 0;
    const roster = renderRoster(characters, {
      onPlay: async ({ id }) => {
        await this.app.join(id);
        this.title.enterGame();
      },
      onRemove: async ({ id }) => {
        await this.api.deleteCharacter(id);
        this.showRoster(await this.api.listCharacters());
      },
      onCreate: () => this.title.showCharacterCreation(true),
    });
    this.title.showPage(
      ...roster,
      h('div.row', {}, this.renderBackButton(), h('button.btn', { onclick: () => this.signOut() }, 'Đăng xuất')),
    );
  }

  async createCharacter(name: string, classId: ClassId, spiritRoot: ElementId) {
    await this.api.createCharacter(name, classId, spiritRoot);
    this.showRoster(await this.api.listCharacters());
  }

  private signOut() {
    void this.api.call('POST', '/logout', {}).catch(() => {});
    this.api.token = '';
    storage.remove('token');
    this.showSignIn();
  }
}
