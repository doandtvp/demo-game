// node tools/soak.mjs kiem [tốc độ] [bản lưu] [giây]: bot chơi trên giao diện thật trong trình duyệt, bấm đúng các nút người chơi bấm.
import { open, browser } from './drive.mjs';
const [, , cls = 'kiem', speed = '30', save, limit = '95'] = process.argv;
const p = await open(save ?? null, { tips: false });
if (!save) { await p.click('text=Chơi một mình'); await p.click('text=Nhân vật mới'); await p.fill('input', 'Thử Kiếm'); await p.click(`.clsc >> nth=${cls === 'kiem' ? 0 : 1}`); await p.click('text=Nhập thế'); await p.waitForTimeout(400); }
const root = process.cwd().replaceAll('\\', '/');
await p.evaluate(async ([root, cls, speed]) => {
  const { Bot } = await import(`/@fs/${root}/packages/shared/test/bot.ts`), bot = new Bot(cls, 1), ui = app.ui; bot.g = app.game;
  const log = window.soak = { rows: [], cards: 0, stuck: 0, frames: [], clicks: {} }; let n = 0, last = performance.now(), qi = app.game.c.quest.i;
  app.keys.take = () => bot.think(n++); app.save = () => {};
  const upd = app.update.bind(app), click = el => { const k = el.textContent.slice(0, 18); log.clicks[k] = (log.clicks[k] ?? 0) + 1; el.click(); };
  app.update = ms => {
    const t0 = performance.now(); log.frames.push(t0 - last); last = t0;
    for (let i = 0; i < speed; i++) {
      if (app.freeze > 0) app.freeze = 0;
      if (ui.blocking) { // chỉ thao tác qua nút bấm thật
        const m = document.querySelector('.modal'), d = m.querySelector('.dlg');
        if (d) { const go = [...d.querySelectorAll('.btn')].find(x => x.textContent.startsWith('Vào bí cảnh') && !x.disabled); go && app.gd?.npc === 'lam_tich' ? click(go) : d.click(); break; }
        const b = [...m.querySelectorAll('.btn')].filter(x => !x.disabled), pick = s => b.find(x => x.textContent.startsWith(s));
        const w = pick('Mặc ngay') ?? pick('Nhận lệnh') ?? pick('Bước lên') ?? pick('Tiếp tục') ?? (m.querySelector('.panel.p-altar') && b.find(x => x.className.includes('gold')));
        if (w) { click(w); log.cards++; } else if (m.querySelector('.x')) click(m.querySelector('.x')); break;
      }
      upd(1000 / 60);
    }
    const c = app.game.c; if (c.quest.i !== qi) { qi = c.quest.i; log.rows.push([qi, c.level, Math.round(c.playTime), c.deaths]); }
  };
}, [root, cls, +speed]);
const t0 = Date.now(); let s; const shots = []; let lq = -1;
do { await p.waitForTimeout(700); s = await p.evaluate(() => ({ i: app.game.c.quest.i, st: app.game.c.quest.state, lv: app.game.c.level, dun: app.game.c.clears, leads: app.game.c.leads, deaths: app.game.c.deaths, map: app.game.map.id, t: Math.round(app.game.c.playTime), n: soak.cards, trib: app.game.trib?.wave ?? null })); if (s.trib && s.trib !== lq) { lq = s.trib; await p.shot(`soak-${cls}-trib${lq}`); } } while (s.i < 36 && Date.now() - t0 < +limit * 1000 && p.errs.length < 5);
await p.waitForTimeout(700); await p.shot(`soak-${cls}`);
const r = await p.evaluate(() => ({ rows: soak.rows.map(r => r.join('/')).join(' '), clicks: soak.clicks, objs: app.scene.children.length, dom: document.querySelectorAll('*').length, f: (f => [f[f.length >> 1], f[Math.floor(f.length * 0.99)]].map(Math.round))(soak.frames.sort((a, b) => a - b)) }));
console.log(cls, JSON.stringify(s), JSON.stringify(r), 'lỗi:', p.errs.slice(0, 4)); await browser.close();
