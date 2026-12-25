import { ACTIVES, Input, noInput } from '@ctl/shared';

const BIND: Record<string, string> = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', Space: 'jump',
  KeyJ: 'attack', KeyU: 's0', KeyI: 's1', KeyO: 's2', Digit1: 's0', Digit2: 's1', Digit3: 's2', Digit4: 's3', Digit5: 's4', Digit6: 's5', Digit7: 's3', Digit8: 's4', Digit9: 's5', KeyL: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash',
  KeyE: 'use', Enter: 'enter', KeyF: 'fly', KeyQ: 'hp', KeyR: 'mp', Tab: 'cycle', KeyG: 'auto', KeyT: 'farm',
  KeyB: 'p_bag', KeyC: 'p_stats', KeyK: 'p_skills', KeyN: 'p_quests', KeyM: 'p_map', KeyP: 'p_friends', Escape: 'esc',
};
/** Gộp bàn phím và nút cảm ứng thành phím bấm cho lõi game. */
export class Controls {
  held = new Set<string>(); private edge = new Set<string>(); stick = { x: 0, y: 0 }; pick = 0;
  onUi: (k: string) => void = () => {}; enabled = () => true; /** Phím Enter khi đang chơi: trả về true nếu đã dùng để mở khung trò chuyện. */ enter = () => false;
  constructor() {
    addEventListener('keydown', e => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      let k = BIND[e.code]; if (!k) return;
      // xét trước khi báo cho giao diện: phím vừa đóng hội thoại không được tính thêm là phím tương tác, nếu không hội thoại sẽ mở lại
      const play = this.enabled(), btn = (e.target as HTMLElement).tagName === 'BUTTON';
      if (k === 'cycle' ? play : k === 'jump' || k === 'up' || k === 'down') if (play || !btn) e.preventDefault();
      if (e.repeat) return;
      if (!play && btn && e.code === 'Enter') return; // để trình duyệt tự bấm nút đang chọn
      if (k === 'enter') { if (play && this.enter()) { e.preventDefault(); return; } k = 'use'; }
      if (k === 'esc' || k === 'auto' || k === 'farm' || k === 'use' || k.startsWith('p_')) this.onUi(k);
      if (play) this.press(k);
    });
    addEventListener('keyup', e => { const k = BIND[e.code]; if (k) this.release(k); });
    addEventListener('blur', () => this.clear());
  }
  press(k: string) { this.held.add(k); this.edge.add(k); }
  release(k: string) { this.held.delete(k); }
  clear() { this.held.clear(); this.edge.clear(); this.stick.x = this.stick.y = 0; }
  get moving() { return this.held.has('left') || this.held.has('right') || Math.abs(this.stick.x) > 0.3 || this.edge.has('jump') || this.held.has('attack') || this.edge.has('dash'); }
  /** Người chơi đang tự điều khiển: dùng để tạm nhường quyền khi treo máy. */
  get busy() { if (this.moving) return true; for (const k of ['s0', 's1', 's2', 's3', 's4', 's5', 'fly', 'up', 'jump', 'cycle']) if (this.edge.has(k) || this.held.has(k)) return true; return false; }
  /** Phím vừa bấm chỉ có hiệu lực trong một nhịp mô phỏng. */
  take(flying: boolean): Input {
    const h = this.held, e = this.edge, i = noInput();
    i.move = (h.has('right') ? 1 : 0) - (h.has('left') ? 1 : 0) || (Math.abs(this.stick.x) > 0.25 ? Math.sign(this.stick.x) * Math.min(1, Math.abs(this.stick.x) * 1.3) : 0);
    i.moveY = (h.has('down') ? 1 : 0) - (h.has('up') || h.has('jump') ? 1 : 0) || (Math.abs(this.stick.y) > 0.25 ? this.stick.y : 0);
    i.jump = !flying && (e.has('jump') || e.has('up')); i.down = h.has('down') || this.stick.y > 0.55; i.attack = h.has('attack') || e.has('attack');
    i.dash = e.has('dash'); i.fly = e.has('fly'); i.interact = e.has('use'); i.cycle = e.has('cycle'); i.hpPot = e.has('hp'); i.mpPot = e.has('mp');
    i.skill = -1; for (const k of ACTIVES) if (h.has('s' + k)) i.skill = k; for (const k of ACTIVES) if (e.has('s' + k)) i.skill = k;
    i.pick = this.pick; this.pick = 0; e.clear();
    return i;
  }
}
export const isTouch = matchMedia('(pointer: coarse)').matches || /[?&]touch/.test(location.search);
