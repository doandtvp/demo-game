import { PROTOCOL } from '@ctl/shared';
import { expect, test } from 'vitest';
import { setup } from './setup';

const x = setup();
const raw = (m: string, p: string, body?: unknown, token = '') => fetch(x.base + p, { method: m, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: body === undefined ? undefined : JSON.stringify(body) });

test('đăng ký, đăng nhập và kiểm tra dữ liệu gửi lên', async () => {
  expect((await raw('POST', '/api/register', { u: 'ab', p: 'xxxxxxxxx' })).status).toBe(400);
  expect((await raw('POST', '/api/register', { u: 'nguoi_moi', p: 'ngan' })).status).toBe(400);
  expect((await raw('POST', '/api/register', { u: { a: 1 }, p: ['x'] })).status).toBe(400);
  expect((await raw('POST', '/api/register', { u: 'Nguoi_Moi', p: 'mat khau dai' })).status).toBe(200);
  expect((await raw('POST', '/api/register', { u: 'nguoi_moi', p: 'mat khau dai' })).status).toBe(409);
  expect((await raw('POST', '/api/login', { u: 'nguoi_moi', p: 'mat khau sai' })).status).toBe(401);
  const { token } = await (await raw('POST', '/api/login', { u: 'nguoi_moi', p: 'mat khau dai' })).json() as { token: string };
  expect((await raw('GET', '/api/characters', undefined, token + 'x')).status).toBe(401);
  const mk = (name: unknown, cls: unknown = 'kiem', root: unknown = 'hoa') => raw('POST', '/api/characters', { name, cls, root }, token);
  expect((await mk('<b>x</b>')).status).toBe(400); expect((await mk('Lý Bạch', 'admin')).status).toBe(400); expect((await mk('Lý Bạch', 'kiem', 'constructor')).status).toBe(400);
  expect((await mk('  Lý   Bạch ')).status).toBe(200); expect((await mk('lý bạch')).status).toBe(409);
  const rs = await Promise.all(['Một', 'Hai2', 'Ba3', 'Bốn'].map(n => mk(n))); expect(rs.filter(r => r.status === 200).length).toBe(2); // tối đa 3 nhân vật, kể cả khi gửi cùng lúc
  const list = (await (await raw('GET', '/api/characters', undefined, token)).json() as { list: { id: number; name: string }[] }).list; expect(list[0].name).toBe('Lý Bạch');
  await raw('POST', '/api/register', { u: 'ke_khac', p: 'mat khau dai' }).then(async r => { const t = (await r.json() as { token: string }).token; expect((await raw('POST', '/api/enter', { id: list[0].id, v: PROTOCOL }, t)).status).toBe(404); expect((await raw('DELETE', '/api/characters/' + list[0].id, undefined, t)).status).toBe(404); });
  expect((await raw('POST', '/api/logout', {}, token)).status).toBe(200); expect((await raw('GET', '/api/characters', undefined, token)).status).toBe(401);
  expect((await raw('POST', '/matchmake/joinOrCreate/khu', { map: 'thanh_van' })).ok).toBe(false); // không tự vào phòng được
  expect((await fetch(x.base + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{hỏng' })).status).toBe(400);
}, 30000);
