import { beforeEach, describe, expect, it } from 'vitest';
import { createCharacter, Rng } from '@ctl/shared';
import type { CloudSave } from '@ctl/shared';
import type { SqlDatabase } from '../src/save-store';
import worker from '../src/worker';
import { openSqliteDatabase } from './helpers/sqlite-database';

const CODE = '7KQM2XPA9RTD';
const PHONE = 'aaaaaaaaaaaaaaaa';
const LAPTOP = 'bbbbbbbbbbbbbbbb';

describe('lưu nhân vật theo mã riêng', () => {
  let database: SqlDatabase;
  beforeEach(() => {
    database = openSqliteDatabase();
  });

  const send = (method: string, body?: unknown, code = CODE, path = '/api/save') =>
    worker.fetch(
      new Request('https://game.test' + path, {
        method,
        headers: { authorization: 'Bearer ' + code },
        body: body === undefined || typeof body === 'string' ? body : JSON.stringify(body),
      }),
      { DB: database },
    );
  const upload = (device: string, revision: number, base: number, gold = 0) => {
    const character = { ...createCharacter('Lý Vân', 'kiem', 'hoa', new Rng(1)), gold };
    return send('PUT', { device, revision, base, character });
  };
  const read = async () => (await (await send('GET')).json()) as CloudSave;

  it('gửi lên rồi lấy về y nguyên, kể cả khi cơ sở dữ liệu còn trống trơn', async () => {
    expect((await send('GET')).status).toBe(404);
    expect((await upload(PHONE, 1, 0, 77)).status).toBe(200);
    const save = await read();
    expect(save).toMatchObject({ revision: 1, writer: PHONE, lastRevisions: { [PHONE]: 1 } });
    expect(save.character).toMatchObject({ name: 'Lý Vân', gold: 77 });
  });

  it('gõ mã chữ thường, có gạch nối hay nhầm chữ O với số 0 vẫn đúng người', async () => {
    await send(
      'PUT',
      { device: PHONE, revision: 1, base: 0, character: createCharacter('A B', 'the', 'kim', new Rng(1)) },
      '0123ABCD1111',
    );
    expect((await send('GET', undefined, 'o123-abcd-iL11')).status).toBe(200);
  });

  it('máy khác chơi tiếp từ đúng bản mới nhất thì được nhận', async () => {
    await upload(PHONE, 1, 0);
    await upload(PHONE, 2, 1);
    expect((await upload(LAPTOP, 3, 2, 5)).status).toBe(200);
    expect(await read()).toMatchObject({ writer: LAPTOP, lastRevisions: { [PHONE]: 2, [LAPTOP]: 3 } });
  });

  it('máy khác giữ bản cũ thì không đè được lên bản mới', async () => {
    await upload(PHONE, 1, 0);
    await upload(PHONE, 2, 1, 200);
    expect((await upload(LAPTOP, 2, 1, 5)).status).toBe(409);
    expect((await read()).character.gold).toBe(200);
  });

  it('gói cũ của cùng một máy tới trễ thì bỏ qua, không báo lỗi', async () => {
    await upload(PHONE, 1, 0);
    await upload(PHONE, 3, 1, 300);
    expect((await upload(PHONE, 2, 1, 200)).status).toBe(200);
    expect(await read()).toMatchObject({ revision: 3, character: { gold: 300 } });
  });

  it('máy vừa mất câu trả lời vẫn gửi tiếp được', async () => {
    await upload(PHONE, 1, 0);
    // bản 2 tới nơi nhưng máy không biết, nên bản 3 vẫn ghi là chơi tiếp từ bản 1
    await upload(PHONE, 2, 1);
    expect((await upload(PHONE, 3, 1)).status).toBe(200);
  });

  it('cơ sở dữ liệu không giữ mã riêng', async () => {
    await upload(PHONE, 1, 0);
    const row = await database.prepare('SELECT * FROM saves').first();
    expect(JSON.stringify(row)).not.toContain(CODE);
  });

  it('từ chối mã sai dạng, gói hỏng, gói quá lớn và đường dẫn lạ', async () => {
    const character = createCharacter('Lý Vân', 'kiem', 'hoa', new Rng(1));
    const good = { device: PHONE, revision: 1, base: 0, character };
    expect((await send('GET', undefined, 'ngan')).status).toBe(400);
    expect((await send('GET', undefined, CODE, '/api/khac')).status).toBe(404);
    expect((await send('DELETE')).status).toBe(405);
    const broken = [
      'không phải json',
      'null',
      { ...good, device: '"; DROP' },
      { ...good, revision: 1.5 },
      { ...good, base: 1 },
      { ...good, character: { name: 'thiếu' } },
      { ...good, character: { ...character, name: 'x'.repeat(50_000) } },
    ];
    for (const body of broken) {
      expect((await send('PUT', body)).status).toBe(400);
    }
    expect((await send('GET')).status).toBe(404);
  });
});
