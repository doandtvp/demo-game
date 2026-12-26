import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const KEY_LENGTH = 32;
const SALT_LENGTH = 16;
/** Băm thử với chuỗi này khi tài khoản không tồn tại, để thời gian trả lời không tiết lộ điều đó. */
const NO_ACCOUNT_HASH = `${'00'.repeat(SALT_LENGTH)}:${'00'.repeat(KEY_LENGTH)}`;

const deriveKey = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize('NFKC'), salt, KEY_LENGTH, { N: 16384, r: 8, p: 1 }, (error, key) =>
      error ? reject(error) : resolve(key),
    ),
  );

/** Chuỗi lưu trong cơ sở dữ liệu: muối và khóa ở dạng thập lục phân, cách nhau dấu hai chấm. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH);
  const key = await deriveKey(password, salt);
  return `${salt.toString('hex')}:${key.toString('hex')}`;
}

export async function isPasswordCorrect(password: string, storedHash: string | undefined): Promise<boolean> {
  const [salt, expectedKey] = (storedHash ?? NO_ACCOUNT_HASH).split(':').map(part => Buffer.from(part, 'hex'));
  const isMatch = timingSafeEqual(await deriveKey(password, salt), expectedKey);
  return isMatch && storedHash !== undefined;
}

/** Trong cơ sở dữ liệu chỉ giữ bản băm của mã đăng nhập, lộ dữ liệu cũng không dùng được. */
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
export const newToken = () => randomBytes(32).toString('base64url');
