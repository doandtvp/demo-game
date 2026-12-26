import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './server';

const here = path.dirname(fileURLToPath(import.meta.url));
const { env } = process;
const port = Number(env.PORT) || 2567;

/** Hai máy chủ cùng mở một thư mục PGlite sẽ làm hỏng dữ liệu, nên thử cổng trước khi mở cơ sở dữ liệu. */
function ensurePortIsFree() {
  return new Promise<void>((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(port, () => probe.close(() => resolve()));
  });
}

try {
  await ensurePortIsFree();
} catch (error) {
  const { code, message } = error as NodeJS.ErrnoException;
  const isTaken = code === 'EADDRINUSE';
  console.error(isTaken ? `Cổng ${port} đang có chương trình khác dùng, có thể máy chủ đã chạy sẵn.` : message);
  process.exit(1);
}

const server = await startServer({
  port,
  databaseUrl: env.DATABASE_URL,
  databaseDirectory: env.DB_DIR ?? path.join(here, '../data/pg'),
  clientDirectory: path.join(here, '../../client/dist'),
  trustProxy: env.TRUST_PROXY === '1',
});
console.log(`Máy chủ chạy ở http://localhost:${port} (dữ liệu: ${server.database.kind})`);

let isStopping = false;
async function saveAndExit() {
  if (isStopping) return;
  isStopping = true;
  console.log('Đang lưu và tắt…');
  try {
    await server.stop();
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}
for (const signal of ['SIGINT', 'SIGTERM', 'SIGBREAK'] as const) {
  process.on(signal, () => void saveAndExit());
}
// một lời hứa hỏng không được kéo sập cả máy chủ
process.on('unhandledRejection', error => console.error('[lỗi chưa xử lý]', error));
