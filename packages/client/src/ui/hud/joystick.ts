import { h } from '../dom';

/** Núm chỉ chạy trong khoảng này của bán kính, để không trượt ra ngoài vòng. */
const KNOB_TRAVEL = 0.6;

/** Cần điều khiển trên màn hình cảm ứng. Hướng kéo được ghi thẳng vào `stick`, mỗi trục từ -1 tới 1. */
export function createJoystick(stick: { x: number; y: number }) {
  const knob = h('i');
  const element = h('div.joystick', {}, knob);
  const pull = (event: PointerEvent) => {
    const box = element.getBoundingClientRect();
    const radius = box.width / 2;
    const x = (event.clientX - box.left - radius) / radius;
    const y = (event.clientY - box.top - radius) / radius;
    const overshoot = Math.max(1, Math.hypot(x, y));
    stick.x = x / overshoot;
    stick.y = y / overshoot;
    const travel = radius * KNOB_TRAVEL;
    knob.style.transform = `translate(${stick.x * travel}px,${stick.y * travel}px)`;
  };
  const release = () => {
    stick.x = stick.y = 0;
    knob.style.transform = '';
  };
  element.addEventListener('pointerdown', event => {
    element.setPointerCapture(event.pointerId);
    pull(event);
  });
  element.addEventListener('pointermove', event => {
    if (element.hasPointerCapture(event.pointerId)) {
      pull(event);
    }
  });
  element.addEventListener('pointerup', release);
  element.addEventListener('pointercancel', release);
  return element;
}
