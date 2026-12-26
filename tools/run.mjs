// Chạy một công cụ trong tools/: npm run tool -- measure/story kiem 1. Không ghi tên thì in ra danh sách.
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const GROUPS = ['check', 'measure', 'view'];
const [name, ...args] = process.argv.slice(2);

/** Dòng mô tả là chú thích đầu tiên trong mỗi file. */
function printList() {
  console.log('npm run tool -- <tên> [tham số]\n');
  for (const group of GROUPS) {
    for (const file of fs.readdirSync(path.join('tools', group))) {
      const source = fs.readFileSync(path.join('tools', group, file), 'utf8');
      const comment = /\/\*\*([\s\S]*?)\*\//.exec(source)?.[1] ?? '';
      const lines = comment.split('\n').map(line => line.replace(/^\s*\*?\s?/, '').trimEnd());
      console.log(`${group}/${file.replace('.ts', '')}`);
      console.log(
        lines
          .filter(Boolean)
          .map(line => `    ${line}`)
          .join('\n') + '\n',
      );
    }
  }
}

if (!name) {
  printList();
  process.exit(0);
}
if (!fs.existsSync(`tools/${name}.ts`)) {
  console.error(`Không có công cụ "${name}". Gõ "npm run tool" để xem danh sách.`);
  process.exit(1);
}
const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
  logLevel: 'error',
  optimizeDeps: { noDiscovery: true },
});
const tool = await vite.ssrLoadModule(`/tools/${name}.ts`);
await tool.default(...args);
await vite.close();
process.exit();
