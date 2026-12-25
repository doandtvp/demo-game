// Mở game bằng Edge ẩn. import { open } from './drive.mjs'
import fs from 'node:fs';
import { chromium } from 'playwright-core';
const saves = fs.existsSync('.shots/saves.json') ? JSON.parse(fs.readFileSync('.shots/saves.json', 'utf8')) : {};
export const browser = await chromium.launch({ channel: 'msedge' });
/** save: khóa trong saves.json; tips=true thì không hiện gợi ý thao tác. */
export async function open(save, { w = 1280, h = 720, touch = false, tips = true, dpr = 1 } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: dpr }), p = await ctx.newPage(); p.errs = []; p.setDefaultTimeout(5000);
  p.on('console', m => ['error', 'warning'].includes(m.type()) && p.errs.push(m.text())); p.on('pageerror', e => p.errs.push('PAGE ' + (e.stack ?? e.message).slice(0, 400)));
  if (save) await ctx.addInitScript(([s, t]) => { if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('ctl-save-1', s); if (t) localStorage.setItem('ctl-tips', '["move","jump","atk","dash"]'); } }, [JSON.stringify(saves[save]), tips]);
  await p.goto('http://localhost:5173/', { timeout: 20000 }); await p.waitForSelector('.title', { timeout: 20000 });
  if (save) { await p.click('text=Chơi một mình'); await p.click('.btn.gold'); await p.waitForTimeout(700); }
  p.shot = n => p.screenshot({ path: `.shots/${n}.png` });
  return p;
}
/** Ghép nhiều ảnh .shots/<tên>.png thành một tờ để xem nhanh. */
export async function sheet(names, out, cols = 2, cw = 900) {
  const p = await browser.newPage({ viewport: { width: cols * cw, height: 400 } });
  await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},1fr);gap:4px;background:#f0f">${names.map(n => `<img style="width:100%;display:block" src="data:image/png;base64,${fs.readFileSync(`.shots/${n}.png`).toString('base64')}">`).join('')}`);
  await p.waitForTimeout(150); await p.screenshot({ path: `.shots/${out}.png`, fullPage: true }); await p.close();
}
