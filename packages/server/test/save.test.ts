import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from 'vitest';
import { until } from './client';
import { setup } from './setup';

const x = setup(fs.mkdtempSync(path.join(os.tmpdir(), 'ctl-')));

test('tiến trình còn nguyên sau khi tắt và mở lại máy chủ', async () => {
  const p = await x.join('Yen Chi'); p.play = true; await until(() => p.g.c.quest.i >= 1, 25000, 'xong nhiệm vụ đầu'); p.play = false; const c = x.s.hub.live.get(p.id)!.c, was = { i: c.quest.i, exp: c.exp, level: c.level };
  const old = x.s; await x.restart(); expect(old.hub.saveErrors).toBe(0); const c2 = (await x.s.accounts.load(p.id))!; expect({ i: c2.quest.i, exp: c2.exp, level: c2.level }).toMatchObject({ i: was.i, level: was.level }); expect(c2.exp).toBeGreaterThanOrEqual(was.exp);
}, 60000);
