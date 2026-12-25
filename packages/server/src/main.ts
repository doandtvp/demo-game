import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { start } from './index';

const here = path.dirname(fileURLToPath(import.meta.url)), port = Number(process.env.PORT) || 2567, env = process.env;
// thử cổng trước khi mở cơ sở dữ liệu: hai máy chủ cùng mở một thư mục PGlite sẽ làm hỏng dữ liệu
await new Promise<void>((ok, no) => { const s = net.createServer().once('error', no).listen(port, () => s.close(() => ok())); }).catch(e => { console.error(e.code === 'EADDRINUSE' ? `Cổng ${port} đang có chương trình khác dùng, có thể máy chủ đã chạy sẵn.` : e.message); process.exit(1); });
const s = await start({ port, dbUrl: env.DATABASE_URL, dbDir: env.DB_DIR ?? path.join(here, '../data/pg'), web: path.join(here, '../../client/dist'), trustProxy: env.TRUST_PROXY === '1' });
console.log(`Máy chủ chạy ở http://localhost:${port} (dữ liệu: ${s.db.kind})`);
let off = false; const bye = () => { if (off) return; off = true; console.log('Đang lưu và tắt…'); s.stop().then(() => process.exit(0), e => { console.error(e); process.exit(1); }); };
for (const k of ['SIGINT', 'SIGTERM', 'SIGBREAK'] as const) process.on(k, bye);
process.on('unhandledRejection', e => console.error('[lỗi chưa xử lý]', e)); // một lời hứa hỏng không được kéo sập cả máy chủ
