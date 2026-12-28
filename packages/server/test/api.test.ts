import { expect, test } from 'vitest';
import { MAX_CHARACTERS, PROTOCOL_VERSION } from '@ctl/shared';
import type { CharacterSummary } from '@ctl/shared';
import { useTestServer } from './helpers/test-server';

const server = useTestServer();
const PASSWORD = 'mat khau dai';

/** Gửi thẳng, không qua lớp Api của máy khách, để thử được cả dữ liệu hỏng. */
const send = (method: string, path: string, body?: string, token = '') =>
  fetch(server.baseUrl + path, {
    method,
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token },
    body,
  });
const post = (path: string, body: unknown, token?: string) => send('POST', path, JSON.stringify(body), token);
const statusOf = async (response: Promise<Response>) => (await response).status;
const register = (username: unknown, password: unknown) => post('/api/register', { username, password });

async function listCharacters(token: string) {
  const response = await send('GET', '/api/characters', undefined, token);
  return ((await response.json()) as { characters: CharacterSummary[] }).characters;
}

test('đăng ký, đăng nhập và kiểm tra dữ liệu gửi lên', async () => {
  expect(await statusOf(register('ab', 'xxxxxxxxx'))).toBe(400);
  expect(await statusOf(register('nguoi_moi', 'ngan'))).toBe(400);
  expect(await statusOf(register({ a: 1 }, ['x']))).toBe(400);
  expect(await statusOf(register('Nguoi_Moi', PASSWORD))).toBe(200);
  expect(await statusOf(register('nguoi_moi', PASSWORD))).toBe(409);
  expect(await statusOf(post('/api/login', { username: 'nguoi_moi', password: 'mat khau sai' }))).toBe(401);
  expect(await statusOf(send('POST', '/api/login', '{hỏng'))).toBe(400);
  const login = await post('/api/login', { username: 'nguoi_moi', password: PASSWORD });
  const { token } = (await login.json()) as { token: string };
  expect(await statusOf(send('GET', '/api/characters', undefined, token + 'x'))).toBe(401);

  const create = (name: unknown, classId: unknown = 'kiem', spiritRoot: unknown = 'hoa') =>
    statusOf(post('/api/characters', { name, classId, spiritRoot }, token));
  expect(await create('<b>x</b>')).toBe(400);
  expect(await create('Lý Bạch', 'admin')).toBe(400);
  expect(await create('Lý Bạch', 'kiem', 'constructor')).toBe(400);
  expect(await create('  Lý   Bạch ')).toBe(200);
  expect(await create('lý bạch')).toBe(409);
  // không vượt giới hạn, kể cả khi gửi cùng lúc
  const names = Array.from({ length: MAX_CHARACTERS + 1 }, (_, index) => `Người ${index}`);
  const statuses = await Promise.all(names.map(name => create(name)));
  expect(statuses.filter(status => status === 200).length).toBe(MAX_CHARACTERS - 1);
  const [character] = await listCharacters(token);
  expect(character.name).toBe('Lý Bạch');

  // người khác không đụng được vào nhân vật này
  const stranger = (await (await register('ke_khac', PASSWORD)).json()) as { token: string };
  const enterRequest = { characterId: character.id, protocolVersion: PROTOCOL_VERSION };
  expect(await statusOf(post('/api/enter', enterRequest, stranger.token))).toBe(404);
  expect(await statusOf(send('DELETE', `/api/characters/${character.id}`, undefined, stranger.token))).toBe(404);

  expect(await statusOf(post('/api/logout', {}, token))).toBe(200);
  expect(await statusOf(send('GET', '/api/characters', undefined, token))).toBe(401);
  // không tự vào phòng được
  expect((await post('/matchmake/joinOrCreate/khu', { mapId: 'thanh_van' })).ok).toBe(false);
}, 30_000);
