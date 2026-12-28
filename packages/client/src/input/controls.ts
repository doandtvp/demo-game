import { ACTIVE_SKILL_SLOTS, noInput } from '@ctl/shared';
import type { Input } from '@ctl/shared';

type SkillKey = `skill${0 | 1 | 2 | 3 | 4 | 5 | 8}`;
/** Phím điều khiển nhân vật. */
export type ControlKey =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'jump'
  | 'attack'
  | 'dash'
  | 'fly'
  | 'interact'
  | 'drinkHp'
  | 'drinkMp'
  | 'nextTarget'
  | SkillKey;

/** Phím mở bảng và bảng tương ứng. */
export const PANEL_OF_KEY = {
  openBag: 'bag',
  openStats: 'stats',
  openSkills: 'skills',
  openQuests: 'quests',
  openMap: 'map',
  openFriends: 'friends',
} as const;
/** Phím do giao diện xử lý. Phím tương tác thuộc cả hai bên: vừa nói chuyện, vừa lật câu thoại. */
export type UiKey = 'interact' | 'escape' | 'autoMove' | 'farm' | keyof typeof PANEL_OF_KEY;
/** Enter mở khung trò chuyện, không có ai để trò chuyện thì là phím tương tác. */
type Key = ControlKey | UiKey | 'enter';

const KEY_BINDINGS: Record<string, Key> = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  Space: 'jump',
  KeyJ: 'attack',
  KeyU: 'skill0',
  KeyI: 'skill1',
  KeyO: 'skill2',
  Digit1: 'skill0',
  Digit2: 'skill1',
  Digit3: 'skill2',
  Digit4: 'skill3',
  Digit5: 'skill4',
  Digit6: 'skill5',
  Digit7: 'skill3',
  Digit8: 'skill4',
  Digit9: 'skill5',
  Digit0: 'skill8',
  KeyY: 'skill8',
  KeyL: 'dash',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  KeyE: 'interact',
  Enter: 'enter',
  KeyF: 'fly',
  KeyQ: 'drinkHp',
  KeyR: 'drinkMp',
  Tab: 'nextTarget',
  KeyG: 'autoMove',
  KeyT: 'farm',
  KeyB: 'openBag',
  KeyC: 'openStats',
  KeyK: 'openSkills',
  KeyN: 'openQuests',
  KeyM: 'openMap',
  KeyP: 'openFriends',
  Escape: 'escape',
};
const UI_KEYS = new Set<Key>(['interact', 'escape', 'autoMove', 'farm', ...Object.keys(PANEL_OF_KEY)] as UiKey[]);
/** Trình duyệt dùng các phím này để cuộn trang và chuyển tiêu điểm. */
const SCROLL_KEYS = new Set<Key>(['jump', 'up', 'down']);

/** Cần điều khiển nghiêng quá mức này mới tính. */
const STICK_DEAD_ZONE = 0.25;
const STICK_MOVING_ZONE = 0.3;
const STICK_DROP_ZONE = 0.55;

export const isTouch = matchMedia('(pointer: coarse)').matches || /[?&]touch/.test(location.search);
export const skillKey = (index: number) => `skill${index}` as SkillKey;

/** Gộp bàn phím, nút trên màn hình và cần điều khiển thành đầu vào cho lõi game. */
export class Controls {
  private held = new Set<Key>();
  /** Phím vừa bấm, chỉ có hiệu lực trong một nhịp mô phỏng. */
  private pressed = new Set<Key>();
  readonly stick = { x: 0, y: 0 };
  /** Quái vừa được bấm chọn trên màn hình. */
  pickedTargetId = 0;

  onUiKey: (key: UiKey) => void = () => {};
  /** Đang chơi thật, không có bảng nào che. */
  isEnabled = () => true;
  /** Phím Enter khi đang chơi: trả về true nếu đã dùng để mở khung trò chuyện. */
  onEnter = () => false;

  constructor() {
    addEventListener('keydown', event => this.onKeyDown(event));
    addEventListener('keyup', event => {
      const key = KEY_BINDINGS[event.code];
      if (key) {
        this.release(key);
      }
    });
    addEventListener('blur', () => this.clear());
  }

  private onKeyDown(event: KeyboardEvent) {
    const target = event.target as HTMLElement;
    let key = KEY_BINDINGS[event.code];
    if (!key || target.tagName === 'INPUT') return;
    // hỏi trước khi báo cho giao diện: phím vừa đóng hội thoại mà còn tính là phím tương tác thì hội thoại sẽ mở lại
    const isPlaying = this.isEnabled();
    const isOnButton = target.tagName === 'BUTTON';
    if (key === 'nextTarget' ? isPlaying : SCROLL_KEYS.has(key) && (isPlaying || !isOnButton)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    if (key === 'enter') {
      if (!isPlaying && isOnButton) return; // để trình duyệt tự bấm nút đang chọn
      if (isPlaying && this.onEnter()) {
        event.preventDefault();
        return;
      }
      key = 'interact';
    }
    if (UI_KEYS.has(key)) {
      this.onUiKey(key as UiKey);
    }
    if (isPlaying) {
      this.press(key);
    }
  }

  press(key: Key) {
    this.held.add(key);
    this.pressed.add(key);
  }
  release(key: Key) {
    this.held.delete(key);
  }
  clear() {
    this.held.clear();
    this.pressed.clear();
    this.stick.x = this.stick.y = 0;
  }

  /** Đang tự đi hoặc đánh: đủ để dừng việc tự chạy theo chỉ dẫn. */
  get isMoving() {
    const { held, pressed, stick } = this;
    return (
      held.has('left') ||
      held.has('right') ||
      held.has('attack') ||
      Math.abs(stick.x) > STICK_MOVING_ZONE ||
      pressed.has('jump') ||
      pressed.has('dash')
    );
  }
  /** Người chơi đang tự điều khiển: dùng để tạm nhường quyền khi treo máy. */
  get isManual() {
    const isActive = (key: Key) => this.pressed.has(key) || this.held.has(key);
    return (
      this.isMoving ||
      (['fly', 'up', 'jump', 'nextTarget'] as const).some(isActive) ||
      ACTIVE_SKILL_SLOTS.some(index => isActive(skillKey(index)))
    );
  }

  /** Đầu vào cho một nhịp mô phỏng. Đọc xong thì các phím vừa bấm hết hiệu lực. */
  readInput(isFlying: boolean): Input {
    const { held, pressed, stick } = this;
    const input: Input = {
      ...noInput(),
      move: this.readHorizontal(),
      moveY: this.readVertical(),
      jump: !isFlying && (pressed.has('jump') || pressed.has('up')),
      down: held.has('down') || stick.y > STICK_DROP_ZONE,
      attack: held.has('attack') || pressed.has('attack'),
      dash: pressed.has('dash'),
      fly: pressed.has('fly'),
      interact: pressed.has('interact'),
      nextTarget: pressed.has('nextTarget'),
      drinkHp: pressed.has('drinkHp'),
      drinkMp: pressed.has('drinkMp'),
      skill: this.readSkill(),
      targetId: this.pickedTargetId,
    };
    this.pickedTargetId = 0;
    pressed.clear();
    return input;
  }

  private readHorizontal() {
    const byKeys = +this.held.has('right') - +this.held.has('left');
    const { x } = this.stick;
    if (byKeys || Math.abs(x) <= STICK_DEAD_ZONE) return byKeys;
    return Math.sign(x) * Math.min(1, Math.abs(x) * 1.3);
  }
  private readVertical() {
    const isRising = this.held.has('up') || this.held.has('jump');
    const byKeys = +this.held.has('down') - +isRising;
    if (byKeys || Math.abs(this.stick.y) <= STICK_DEAD_ZONE) return byKeys;
    return this.stick.y;
  }
  /** Chiêu vừa bấm được ưu tiên hơn chiêu đang giữ. */
  private readSkill() {
    const lastIn = (keys: Set<Key>) => ACTIVE_SKILL_SLOTS.filter(index => keys.has(skillKey(index))).at(-1);
    return lastIn(this.pressed) ?? lastIn(this.held) ?? -1;
  }
}
