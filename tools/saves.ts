/// <reference types="node" />
// node tools/run.mjs saves  →  .shots/saves.json: bản lưu trước và sau khi nhận từng nhiệm vụ, để mở nhanh giữa mạch truyện
import fs from 'node:fs';
import { Bot } from '../packages/shared/test/bot';
import { QUESTS } from '../packages/shared/src';
const out: Record<string, unknown> = {};
for (const cls of ['kiem', 'phap'] as const) {
  const b = new Bot(cls, 1), name = cls === 'kiem' ? 'Lý Vân' : 'Hàn Nguyệt';
  b.run(3 * 3600, () => { const q = b.g.c.quest, k = `${cls}-${QUESTS[q.i]?.id ?? 'end'}${q.state === 'offer' || b.done ? '' : '+'}`; if (!out[k]) out[k] = structuredClone({ ...b.g.c, name }); return false; });
  out[`${cls}-end`] = structuredClone({ ...b.g.c, name });
}
fs.mkdirSync('.shots', { recursive: true }); fs.writeFileSync('.shots/saves.json', JSON.stringify(out)); console.log(Object.keys(out).join(' '));
