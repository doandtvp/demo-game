// node tools/shot.mjs <đường dẫn> <file.png> [rộng] [cao]
import { chromium } from 'playwright-core';
const [, , path, out, w = 1280, h = 800] = process.argv;
const b = await chromium.launch({ channel: 'msedge' }), p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('console', m => m.type() === 'error' && console.log('ERR', m.text())); p.on('pageerror', e => console.log('PAGEERR', e.message));
await p.goto('http://localhost:5173/' + path); await p.waitForTimeout(1200); await p.screenshot({ path: out }); await b.close();
