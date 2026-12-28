import { CLASS_IDS, CLASSES, ELEMENTS } from '@ctl/shared';
import type { ClassId, ElementId } from '@ctl/shared';
import { skillIcon } from '../../art/icons/skill-icon';
import { animatedHero, SHOWCASE_CLIPS } from '../animated-hero';
import { chargeNote } from '../charge-note';
import { h, img } from '../dom';
import { elementIcon } from '../ui-icons';

const MIN_NAME_LENGTH = 2;
const SPIRIT_ROOTS = Object.keys(ELEMENTS) as ElementId[];

interface CreationHandlers {
  onCancel(): void;
  /** Hỏng thì ném lỗi, lý do sẽ hiện ngay trên bảng. */
  onCreate(name: string, classId: ClassId, spiritRoot: ElementId): Promise<void> | void;
}

/** Bảng nhập môn: đặt đạo hiệu, chọn đạo tu và linh căn. */
export class CharacterCreation {
  readonly element = h('div.creation-form');
  private classId: ClassId = 'kiem';
  private spiritRoot: ElementId = 'hoa';
  private isSending = false;
  private nameInput = h<HTMLInputElement>('input', {
    maxlength: 14,
    'aria-label': 'Tên nhân vật',
    autocomplete: 'off',
    spellcheck: 'false',
    onkeydown: (event: KeyboardEvent) => event.key === 'Enter' && void this.submit(),
  });
  private problem = h('p.form-error', { role: 'alert' });

  constructor(private handlers: CreationHandlers) {
    this.render();
  }

  focus() {
    this.nameInput.focus();
  }

  private async submit() {
    const name = this.nameInput.value.trim();
    if (name.length < MIN_NAME_LENGTH) {
      this.problem.textContent = `Đạo hiệu cần ít nhất ${MIN_NAME_LENGTH} ký tự.`;
      this.focus();
      return;
    }
    if (this.isSending) return;
    this.isSending = true;
    try {
      await this.handlers.onCreate(name, this.classId, this.spiritRoot);
    } catch (error) {
      this.problem.textContent = (error as Error).message;
    }
    this.isSending = false;
  }

  private render() {
    this.element.replaceChildren(
      h('h2', {}, 'Nhập môn'),
      h('label.field', {}, h('span', {}, 'Đạo hiệu'), this.nameInput),
      this.problem,
      h(
        'div.class-choices',
        { role: 'radiogroup', 'aria-label': 'Đạo tu' },
        ...CLASS_IDS.map(classId => this.renderClassChoice(classId)),
      ),
      this.renderClassAbout(),
      this.renderSpiritRoots(),
      h(
        'div.row',
        {},
        h('button.btn', { onclick: () => this.handlers.onCancel() }, 'Quay lại'),
        h('button.btn.gold', { onclick: () => void this.submit() }, 'Nhập thế'),
      ),
    );
  }

  private renderClassChoice(classId: ClassId) {
    const isChosen = classId === this.classId;
    const choose = () => {
      this.classId = classId;
      this.render();
    };
    return h(
      'button.class-choice' + (isChosen ? '.on' : ''),
      { role: 'radio', 'aria-checked': String(isChosen), onclick: choose },
      animatedHero(classId, 2, 2, isChosen ? SHOWCASE_CLIPS : undefined),
      h('b', {}, CLASSES[classId].name),
    );
  }

  private renderClassAbout() {
    const { description, skills } = CLASSES[this.classId];
    return h(
      'div.class-about',
      {},
      h('p', {}, description),
      chargeNote(this.classId),
      h(
        'div.class-skills',
        {},
        ...skills.map((skill, index) =>
          h(
            'span',
            { title: `${skill.name}: ${skill.description}` },
            img(skillIcon(this.classId, index), 'pixelated' + (skill.passive ? ' passive' : '')),
          ),
        ),
      ),
    );
  }

  private renderSpiritRoots() {
    const { name, beats, trait } = ELEMENTS[this.spiritRoot];
    return h(
      'div.spirit-roots',
      { role: 'radiogroup', 'aria-label': 'Linh căn' },
      ...SPIRIT_ROOTS.map(root => this.renderSpiritRoot(root)),
      h('p', {}, h('b', {}, `Linh căn ${name}`), `, khắc ${ELEMENTS[beats].name}, ${trait}`),
    );
  }

  private renderSpiritRoot(root: ElementId) {
    const { name, trait } = ELEMENTS[root];
    const isChosen = root === this.spiritRoot;
    const choose = () => {
      this.spiritRoot = root;
      this.render();
    };
    return h(
      'button' + (isChosen ? '.on' : ''),
      { role: 'radio', 'aria-checked': String(isChosen), title: trait, 'aria-label': name, onclick: choose },
      img(elementIcon(root)),
    );
  }
}
