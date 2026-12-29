/** Mã riêng của nhân vật và lời dặn đi kèm, dùng ở màn mở đầu và bảng Cài đặt. */
import { formatSaveCode } from '@ctl/shared';
import type { CloudSaves } from '../app/cloud-saves';
import { h } from './dom';

export function renderSaveCode(code: string) {
  const text = h('output.save-code', {}, formatSaveCode(code));
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(formatSaveCode(code));
      button.textContent = 'Đã chép';
    } catch {
      // trình duyệt không cho chép hộ: bôi đen sẵn để người chơi tự chép
      getSelection()?.selectAllChildren(text);
    }
  };
  const button = h('button.btn', { type: 'button', onclick: () => void copy() }, 'Chép mã');
  return h('div.row.save-code-row', {}, text, button);
}

/** Lời hỏi trước khi bỏ nhân vật khỏi máy này. */
export function removalWarning(cloud: CloudSaves, slot: number, name: string) {
  return cloud.hasUnsent(slot)
    ? `Bỏ ${name} khỏi máy này? Đoạn chơi gần nhất chưa gửi lên mạng, bỏ bây giờ là mất đoạn đó.`
    : `Bỏ ${name} khỏi máy này? Muốn lấy lại thì nhập mã riêng ${formatSaveCode(cloud.linkOf(slot).code)}.`;
}
