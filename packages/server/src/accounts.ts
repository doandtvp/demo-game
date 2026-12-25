import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { Character, ClassId, createCharacter, Element, ELEMENTS, MapId, realmName, Rng } from '@ctl/shared';
import type { Db } from './db';

/** Lỗi nói thẳng cho người chơi đọc. */
export class UserError extends Error { constructor(m: string, public status = 400) { super(m); } }
export interface CharRow { id: number; name: string; cls: ClassId; level: number; realm: string; map: MapId; robe: number; weapon: number }
export const MAX_CHARS = 3;
const SESSION_DAYS = 14;

const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const derive = (pw: string, salt: Buffer) => new Promise<Buffer>((ok, no) => scrypt(pw.normalize('NFKC'), salt, 32, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? no(e) : ok(k))));
const nameKey = (s: string) => s.normalize('NFC').toLocaleLowerCase('vi');

/** Đếm số lần thử trong một khoảng thời gian. */
export class Limiter {
  private m = new Map<string, { n: number; until: number }>();
  constructor(private max: number, private ms: number) {}
  hit(k: string) { const now = Date.now(); if (this.m.size > 5000) for (const [q, v] of this.m) if (v.until < now) this.m.delete(q); const e = this.m.get(k); if (!e || e.until < now) { this.m.set(k, { n: 1, until: now + this.ms }); return; } if (++e.n > this.max) throw new UserError('Thử quá nhiều lần, hãy chờ ít phút', 429); }
  clear(k: string) { this.m.delete(k); }
}

export class Accounts {
  private logins: Limiter; private signups: Limiter;
  constructor(private db: Db, relaxed = false) { this.logins = new Limiter(relaxed ? 1e9 : 10, 5 * 60_000); this.signups = new Limiter(relaxed ? 1e9 : 10, 60 * 60_000); }

  private parse(u: unknown, p: unknown): [string, string] {
    if (typeof u !== 'string' || !/^[a-z0-9_]{4,20}$/.test(u.toLowerCase())) throw new UserError('Tên đăng nhập gồm 4 đến 20 chữ cái không dấu, số hoặc gạch dưới');
    if (typeof p !== 'string' || p.length < 8 || p.length > 72) throw new UserError('Mật khẩu cần từ 8 đến 72 ký tự');
    return [u.toLowerCase(), p];
  }
  async register(u: unknown, p: unknown, ip: string) {
    const [name, pw] = this.parse(u, p); this.signups.hit(ip);
    const salt = randomBytes(16), key = await derive(pw, salt);
    const r = await this.db.query<{ id: string }>('INSERT INTO accounts (username, pass_hash) VALUES ($1, $2) ON CONFLICT (username) DO NOTHING RETURNING id', [name, `${salt.toString('hex')}:${key.toString('hex')}`]);
    if (!r.length) throw new UserError('Tên đăng nhập đã có người dùng', 409);
    return this.session(Number(r[0].id));
  }
  async login(u: unknown, p: unknown, ip: string) {
    const [name, pw] = this.parse(u, p); const k = `${ip}|${name}`; this.logins.hit(k);
    const r = (await this.db.query<{ id: string; pass_hash: string }>('SELECT id, pass_hash FROM accounts WHERE username = $1', [name]))[0];
    // không có tài khoản vẫn băm một lần để thời gian trả lời không tiết lộ điều đó
    const [salt, want] = r ? r.pass_hash.split(':').map(x => Buffer.from(x, 'hex')) : [Buffer.alloc(16), Buffer.alloc(32)];
    if (!timingSafeEqual(await derive(pw, salt), want) || !r) throw new UserError('Sai tên đăng nhập hoặc mật khẩu', 401);
    this.logins.clear(k); return this.session(Number(r.id));
  }
  private async session(account: number) {
    const token = randomBytes(32).toString('base64url');
    await this.db.query('DELETE FROM sessions WHERE expires_at < now()');
    await this.db.query(`INSERT INTO sessions VALUES ($1, $2, now() + interval '${SESSION_DAYS} days')`, [sha(token), account]);
    return { token };
  }
  async logout(token: string) { await this.db.query('DELETE FROM sessions WHERE token_hash = $1', [sha(token)]); }
  /** Trả về mã tài khoản, hoặc báo lỗi 401. */
  async verify(token: unknown): Promise<number> {
    if (typeof token !== 'string' || !token || token.length > 100) throw new UserError('Hãy đăng nhập lại', 401);
    const r = await this.db.query<{ account_id: string }>('SELECT account_id FROM sessions WHERE token_hash = $1 AND expires_at > now()', [sha(token)]);
    if (!r.length) throw new UserError('Phiên đăng nhập đã hết hạn', 401);
    return Number(r[0].account_id);
  }

  // ---------- Nhân vật ----------
  async list(account: number): Promise<CharRow[]> {
    return (await this.db.query<{ id: string; data: Character }>('SELECT id, data FROM characters WHERE account_id = $1 ORDER BY id', [account])).map(r => ({ id: Number(r.id), name: r.data.name, cls: r.data.cls, level: r.data.level, realm: realmName(r.data.level), map: r.data.map === 'do_kiep' ? 'truc_lam' : r.data.map, robe: r.data.equip.ao?.tier ?? 0, weapon: r.data.equip.vu_khi?.tier ?? 0 }));
  }
  async create(account: number, b: { name?: unknown; cls?: unknown; root?: unknown }): Promise<number> {
    const name = typeof b.name === 'string' ? b.name.normalize('NFC').trim().replace(/\s+/g, ' ') : '';
    if ([...name].length < 2 || [...name].length > 14 || !/^[\p{L}\p{N}][\p{L}\p{N}\p{M} ]*$/u.test(name)) throw new UserError('Đạo hiệu gồm 2 đến 14 chữ cái, số hoặc dấu cách');
    if (b.cls !== 'kiem' && b.cls !== 'phap') throw new UserError('Hãy chọn đạo tu');
    if (typeof b.root !== 'string' || !Object.hasOwn(ELEMENTS, b.root)) throw new UserError('Hãy chọn linh căn');
    const c = createCharacter(name, b.cls, b.root as Element, new Rng(randomBytes(4).readInt32LE()));
    // đếm và thêm trong một câu lệnh để hai yêu cầu cùng lúc không vượt giới hạn
    const r = await this.db.query<{ id: string }>(`INSERT INTO characters (account_id, name, name_key, level, data) SELECT $1::bigint, $2, $3, 1, $4::jsonb FROM (SELECT id FROM accounts WHERE id = $1::bigint FOR UPDATE) a WHERE (SELECT count(*) FROM characters WHERE account_id = $1::bigint) < ${MAX_CHARS} ON CONFLICT (name_key) DO NOTHING RETURNING id`, [account, name, nameKey(name), JSON.stringify(c)]);
    if (r.length) return Number(r[0].id);
    const taken = await this.db.query('SELECT 1 FROM characters WHERE name_key = $1', [nameKey(name)]);
    throw new UserError(taken.length ? 'Đạo hiệu này đã có người dùng' : `Mỗi tài khoản có tối đa ${MAX_CHARS} nhân vật`, 409);
  }
  async remove(account: number, id: number) { const r = await this.db.query('DELETE FROM characters WHERE id = $1 AND account_id = $2 RETURNING id', [id, account]); if (!r.length) throw new UserError('Không tìm thấy nhân vật', 404); }
  async owns(account: number, id: number) { return (await this.db.query('SELECT 1 FROM characters WHERE id = $1 AND account_id = $2', [id, account])).length > 0; }
  async load(id: number): Promise<Character | null> { return (await this.db.query<{ data: Character }>('SELECT data FROM characters WHERE id = $1', [id]))[0]?.data ?? null; }
  async save(id: number, json: string, level: number) { await this.db.query('UPDATE characters SET data = $2::jsonb, level = $3, updated_at = now() WHERE id = $1', [id, json, level]); }
}
