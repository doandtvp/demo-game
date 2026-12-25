// Chạy một file TypeScript trong tools/: node tools/run.mjs playthrough kiem 1
import { createServer } from 'vite';
const s = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const m = await s.ssrLoadModule(`/tools/${process.argv[2]}.ts`);
const [, , , cls, seed, v] = process.argv;
await m.play?.(cls, +seed, v !== 'q'); await s.close(); process.exit(0);
