import { readOutput, writeOutput } from './output';

/**
 * So kết quả với bản đã lưu trước khi sửa code.
 * mode "save": lưu làm mốc. Bỏ trống: so với mốc, có gì khác thì chương trình kết thúc với mã lỗi 1.
 * Mode khác là chạy một phần, chỉ so những dấu vừa tính được.
 */
export function compareWithBaseline(name: string, current: Record<string, string>, mode?: string) {
  const fileName = `baselines/${name}.json`;
  const total = Object.keys(current).length;
  if (mode === 'save') {
    console.log(`Đã lưu ${total} dấu vào ${writeOutput(fileName, JSON.stringify(current, null, 1))}`);
    return;
  }
  const saved = readOutput(fileName);
  if (!saved) {
    console.log(`Chưa có mốc để so. Trước khi sửa code, chạy lại lệnh này kèm chữ "save".`);
    return;
  }
  const baseline = JSON.parse(saved) as Record<string, string>;
  const names = new Set(Object.keys(mode ? current : { ...baseline, ...current }));
  const changed = [...names].filter(key => baseline[key] !== current[key]);
  for (const key of changed) {
    console.log(`KHÁC ${key}: ${baseline[key] ?? 'chưa có'} → ${current[key] ?? 'đã mất'}`);
  }
  console.log(changed.length ? `${changed.length}/${total} khác mốc đã lưu` : `Y hệt mốc đã lưu (${total})`);
  process.exitCode = changed.length ? 1 : 0;
}
