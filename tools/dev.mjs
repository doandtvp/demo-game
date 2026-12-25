// npm run dev: bật máy chủ game và trang web cùng lúc. Ctrl+C để lưu và tắt cả hai.
import { spawn } from 'node:child_process';
const run = (name, cwd, ...a) => { const p = spawn(process.execPath, a, { cwd, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, FORCE_COLOR: '1' } }); for (const s of [p.stdout, p.stderr]) s.on('data', d => process.stdout.write(String(d).replace(/^(?=.)/gm, name))); return p; };
const kids = [run('[máy chủ] ', 'packages/server', '../../node_modules/tsx/dist/cli.mjs', 'src/main.ts'), run('[web] ', 'packages/client', '../../node_modules/vite/bin/vite.js', '--host')];
let left = kids.length, off = false; const stop = () => { off = true; }; process.on('SIGINT', stop); process.on('SIGTERM', stop);
for (const k of kids) k.on('exit', c => { left--; if (!off && c) { console.log('Một chương trình đã dừng, tắt luôn phần còn lại.'); off = true; for (const q of kids) if (q !== k) q.kill('SIGINT'); } if (!left) process.exit(c ?? 0); });
