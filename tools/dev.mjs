// npm run dev: bật máy chủ game và trang web cùng lúc. Ctrl+C để lưu và tắt cả hai.
import { spawn } from 'node:child_process';

/** Chạy một chương trình Node, in kèm nhãn ở đầu mỗi dòng. */
function start(label, directory, ...args) {
  const child = spawn(process.execPath, args, {
    cwd: directory,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, FORCE_COLOR: '1' },
  });
  for (const stream of [child.stdout, child.stderr]) {
    stream.on('data', chunk => process.stdout.write(String(chunk).replace(/^(?=.)/gm, `[${label}] `)));
  }
  return child;
}

const children = [
  start('máy chủ', 'packages/server', '../../node_modules/tsx/dist/cli.mjs', 'src/main.ts'),
  start('web', 'packages/client', '../../node_modules/vite/bin/vite.js', '--host'),
];
let runningCount = children.length;
let isStopping = false;
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    isStopping = true; // các chương trình con cũng nhận được tín hiệu này và tự tắt
  });
}
for (const child of children) {
  child.on('exit', exitCode => {
    runningCount--;
    if (!isStopping && exitCode) {
      isStopping = true;
      console.log('Một chương trình đã dừng, tắt luôn phần còn lại.');
      for (const other of children) {
        if (other !== child) {
          other.kill('SIGINT');
        }
      }
    }
    if (!runningCount) {
      process.exit(exitCode ?? 0);
    }
  });
}
