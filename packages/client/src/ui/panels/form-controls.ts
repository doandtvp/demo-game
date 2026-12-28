import { h } from '../dom';

interface SegmentedOption<T> {
  value: T;
  label: string;
}

/** Hàng nút chọn một trong vài phương án. */
export const segmentedButtons = <T>(
  label: string,
  current: T,
  options: SegmentedOption<T>[],
  onChoose: (value: T) => void,
) =>
  h(
    'div.segmented',
    { role: 'radiogroup', 'aria-label': label },
    ...options.map(({ value, label: text }) =>
      h(
        'button' + (value === current ? '.on' : ''),
        { role: 'radio', 'aria-checked': String(value === current), onclick: () => onChoose(value) },
        text,
      ),
    ),
  );

/** Như trên, có tên đứng trước. */
export const segmentedField = <T>(...choice: Parameters<typeof segmentedButtons<T>>) =>
  h('div.field', {}, h('span', {}, choice[0]), segmentedButtons(...choice));

/** Dòng bật tắt. */
export const switchRow = (label: string, isOn: boolean, onToggle: () => void) =>
  h(
    'button.switch-row' + (isOn ? '.on' : ''),
    { role: 'switch', 'aria-checked': String(isOn), onclick: onToggle },
    h('div', {}, h('b', {}, label)),
    h('i.switch-box'),
  );

interface SliderOptions {
  value: number;
  max: number;
  step?: number;
  label?: string;
  onInput(value: number): void;
}
export const slider = ({ value, max, step, label, onInput }: SliderOptions) =>
  h('input', {
    type: 'range',
    min: 0,
    max,
    step,
    value,
    'aria-label': label,
    oninput: (event: Event) => onInput(+(event.target as HTMLInputElement).value),
  });
