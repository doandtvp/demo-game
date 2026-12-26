import type { Database } from '../database/database';
import { UserError } from '../user-error';
import { AttemptLimiter } from './attempt-limiter';
import { hashPassword, hashToken, isPasswordCorrect, newToken } from './passwords';

const LOGIN_DAYS = 14;
const MAX_ATTEMPTS = 10;
const LOGIN_WINDOW_MS = 5 * 60_000;
const SIGNUP_WINDOW_MS = 60 * 60_000;

/** Kiểm tra dạng của tên và mật khẩu gửi lên. */
function parseCredentials(username: unknown, password: unknown) {
  if (typeof username !== 'string' || !/^[a-z0-9_]{4,20}$/.test(username.toLowerCase())) {
    throw new UserError('Tên đăng nhập gồm 4 đến 20 chữ cái không dấu, số hoặc gạch dưới');
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 72) {
    throw new UserError('Mật khẩu cần từ 8 đến 72 ký tự');
  }
  return { username: username.toLowerCase(), password };
}

/** Tài khoản và phiên đăng nhập. */
export class Accounts {
  private logins: AttemptLimiter;
  private signups: AttemptLimiter;
  constructor(
    private database: Database,
    hasRelaxedLimits = false,
  ) {
    const maxAttempts = hasRelaxedLimits ? Infinity : MAX_ATTEMPTS;
    this.logins = new AttemptLimiter(maxAttempts, LOGIN_WINDOW_MS);
    this.signups = new AttemptLimiter(maxAttempts, SIGNUP_WINDOW_MS);
  }

  async register(rawUsername: unknown, rawPassword: unknown, ip: string) {
    const { username, password } = parseCredentials(rawUsername, rawPassword);
    this.signups.hit(ip);
    const [account] = await this.database.query<{ id: string }>(
      'INSERT INTO accounts (username, pass_hash) VALUES ($1, $2) ON CONFLICT (username) DO NOTHING RETURNING id',
      [username, await hashPassword(password)],
    );
    if (!account) throw new UserError('Tên đăng nhập đã có người dùng', 409);
    return this.openLogin(Number(account.id));
  }

  async login(rawUsername: unknown, rawPassword: unknown, ip: string) {
    const { username, password } = parseCredentials(rawUsername, rawPassword);
    const attemptKey = `${ip}|${username}`;
    this.logins.hit(attemptKey);
    const [account] = await this.database.query<{ id: string; pass_hash: string }>(
      'SELECT id, pass_hash FROM accounts WHERE username = $1',
      [username],
    );
    if (!(await isPasswordCorrect(password, account?.pass_hash))) {
      throw new UserError('Sai tên đăng nhập hoặc mật khẩu', 401);
    }
    this.logins.clear(attemptKey);
    return this.openLogin(Number(account.id));
  }

  private async openLogin(accountId: number) {
    const token = newToken();
    await this.database.query('DELETE FROM sessions WHERE expires_at < now()');
    await this.database.query(`INSERT INTO sessions VALUES ($1, $2, now() + interval '${LOGIN_DAYS} days')`, [
      hashToken(token),
      accountId,
    ]);
    return { token };
  }

  async logout(token: string) {
    await this.database.query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
  }

  /** Trả về mã tài khoản, hoặc báo lỗi 401. */
  async verify(token: unknown): Promise<number> {
    if (typeof token !== 'string' || !token || token.length > 100) throw new UserError('Hãy đăng nhập lại', 401);
    const [login] = await this.database.query<{ account_id: string }>(
      'SELECT account_id FROM sessions WHERE token_hash = $1 AND expires_at > now()',
      [hashToken(token)],
    );
    if (!login) throw new UserError('Phiên đăng nhập đã hết hạn', 401);
    return Number(login.account_id);
  }
}
