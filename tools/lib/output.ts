import fs from 'node:fs';
import path from 'node:path';

/** Mọi thứ công cụ tạo ra nằm ở đây. Thư mục này không đưa lên git, xóa lúc nào cũng được. */
const OUTPUT_DIRECTORY = 'output';

export function outputPath(fileName: string): string {
  const filePath = path.join(OUTPUT_DIRECTORY, fileName);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  return filePath;
}
export function writeOutput(fileName: string, content: string | Uint8Array): string {
  const filePath = outputPath(fileName);
  fs.writeFileSync(filePath, content);
  return filePath;
}
export function readOutput(fileName: string): string | null {
  const filePath = path.join(OUTPUT_DIRECTORY, fileName);
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : null;
}
