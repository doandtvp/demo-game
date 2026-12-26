import { isTouch } from '../../input/controls';
import type { ControlKey } from '../../input/controls';
import { h, img, reducedMotion } from '../dom';
import type { Ui } from '../ui';
import { setText } from './live-dom';

/** Hồi chiêu dài hơn mức này thì lúc xong mới lóe sáng, đòn ngắn mà cũng lóe thì rối mắt. */
const MIN_COOLDOWN_TO_FLASH = 2;

/** Giữ nút trên màn hình thì như đang giữ phím tương ứng. */
export function holdToPress(ui: Ui, key: ControlKey, element: HTMLElement) {
  const { controls } = ui.app;
  element.addEventListener('pointerdown', event => {
    event.preventDefault();
    if (!ui.isBlocking) {
      controls.press(key);
    }
  });
  for (const type of ['pointerup', 'pointerleave', 'pointercancel']) {
    element.addEventListener(type, () => controls.release(key));
  }
  return element;
}

interface SlotLook {
  key: ControlKey;
  icon: string;
  hotkey: string;
  name: string;
  /** Lớp CSS thêm vào cho từng loại nút. */
  variant?: string;
}
interface SlotState {
  cooldown: number;
  maxCooldown: number;
  /** Tối đi khi chưa dùng được dù đã hồi xong. */
  isUnusable: boolean;
  /** Chữ nhỏ ở góc: số đan còn lại, cấp mở khóa. */
  note?: string;
}

/** Một ô bấm trên thanh hành động, có lớp phủ hồi chiêu quay tròn. */
export class ActionSlot {
  readonly element: HTMLElement;
  private icon: HTMLImageElement;
  private cooldownShade = h('i.cooldown');
  private countdown = h('u');
  private note = h('em');
  private lastCooldown = 0;
  private lastShade = '';

  constructor(ui: Ui, { key, icon, hotkey, name, variant = '' }: SlotLook) {
    this.icon = img(icon) as HTMLImageElement;
    this.element = holdToPress(
      ui,
      key,
      h(
        'button.slot' + variant,
        { 'aria-label': name, title: name, style: `grid-area:${key}` },
        this.icon,
        this.cooldownShade,
        this.countdown,
        isTouch ? null : h('kbd', {}, hotkey),
        this.note,
      ),
    );
  }

  setLook(icon: string, name: string) {
    this.icon.src = icon;
    this.element.title = name;
  }

  update({ cooldown, maxCooldown, isUnusable, note = '' }: SlotState) {
    this.animateChange(cooldown, maxCooldown);
    const shade = (cooldown > 0 ? Math.min(1, cooldown / maxCooldown) : 0).toFixed(3);
    if (shade !== this.lastShade) {
      this.lastShade = shade;
      this.cooldownShade.style.setProperty('--cooldown', shade);
    }
    const seconds = cooldown < 1 ? cooldown.toFixed(1) : String(Math.ceil(cooldown));
    setText(this.countdown, cooldown > 0.05 ? seconds : '');
    setText(this.note, note);
    this.element.classList.toggle('unusable', isUnusable);
  }

  /** Nhún xuống lúc vừa dùng, lóe sáng lúc vừa hồi xong. */
  private animateChange(cooldown: number, maxCooldown: number) {
    const last = this.lastCooldown;
    this.lastCooldown = cooldown;
    if (reducedMotion) return;
    if (cooldown > last + 0.3) {
      this.element.animate(
        [{ transform: 'scale(.86)' }, { transform: 'scale(1.05)', offset: 0.6 }, { transform: 'none' }],
        { duration: 200, easing: 'ease-out' },
      );
    } else if (last > 0 && cooldown <= 0 && maxCooldown > MIN_COOLDOWN_TO_FLASH) {
      this.element.animate(
        [
          { boxShadow: 'inset 0 0 0 2px #fff6c8,0 0 0 0 #ffe9a8cc', filter: 'brightness(1.9)' },
          { boxShadow: 'inset 0 0 0 2px #5a8a82,0 0 0 12px #ffe9a800', filter: 'none' },
        ],
        { duration: 460, easing: 'ease-out' },
      );
    }
  }
}
