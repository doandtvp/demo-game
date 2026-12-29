import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCharacter, Rng } from '@ctl/shared';
import { CloudSaves } from '../../client/src/app/cloud-saves';
import { soloSaves } from '../../client/src/app/solo-saves';
import type { SqlDatabase } from '../src/save-store';
import worker from '../src/worker';
import { openSqliteDatabase } from './helpers/sqlite-database';

const SLOT = 1;
type Delivery = 'both' | 'lost' | 'reply-lost' | 'refused';

/** Một trình duyệt có bộ nhớ riêng, chạy đúng mã lưu của máy khách. */
class Device {
  /** Đường truyền: tới nơi và có trả lời, mất hẳn, tới nơi mà mất câu trả lời (đóng trang), hay đang mất mạng. */
  delivery: Delivery = 'both';
  private storage = new Map<string, string>();
  cloud!: CloudSaves;
  private character!: ReturnType<typeof createCharacter>;
  constructor(private database: SqlDatabase) {
    this.reload();
  }

  private use() {
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => this.storage.get(key) ?? null,
      setItem: (key: string, text: string) => this.storage.set(key, text),
      removeItem: (key: string) => this.storage.delete(key),
    });
    vi.stubGlobal('fetch', async (url: string, options: RequestInit) => {
      if (this.delivery === 'refused') throw new Error('mất mạng');
      if (this.delivery === 'lost') return new Promise(() => {});
      const response = await worker.fetch(new Request(url, options), { DB: this.database });
      return this.delivery === 'both' ? response : new Promise(() => {});
    });
  }
  /** Tải lại trang: chỉ còn những gì đã ghi vào bộ nhớ trình duyệt. */
  reload() {
    this.use();
    this.cloud = new CloudSaves('https://game.test');
  }
  create() {
    this.use();
    this.character = createCharacter('Lý Vân', 'kiem', 'hoa', new Rng(1));
    const save = { slot: SLOT, character: this.character };
    soloSaves.write(save);
    this.cloud.follow(save);
  }
  get code() {
    this.use();
    return this.cloud.linkOf(SLOT).code;
  }
  async restore(code: string) {
    this.use();
    await this.cloud.restore(code);
  }
  /** Bấm vào chơi. Trả về cách máy đã chọn bản lưu. */
  async open() {
    this.reload();
    const save = soloSaves.list()[0];
    const check = await this.cloud.check(save);
    const chosen = check.choice === 'cloud' ? this.cloud.adopt(SLOT, this.code, check.cloud) : save;
    this.character = chosen.character;
    if (check.choice !== 'ask') {
      this.cloud.follow(chosen);
    }
    return check;
  }
  play(gold: number) {
    this.use();
    this.character.gold += gold;
    soloSaves.write({ slot: SLOT, character: this.character });
    this.cloud.onSaved();
  }
  get gold() {
    return this.character.gold;
  }
  async send() {
    this.use();
    await this.cloud.upload();
  }
  /** Đóng trang: gói đã gửi đi nhưng không ai chờ trả lời. */
  async close(delivery: Delivery = 'reply-lost') {
    this.use();
    this.delivery = delivery;
    void this.cloud.upload();
    await vi.waitFor(async () => {}); // nhường cho gói vừa gửi chạy xong
    await new Promise(resolve => setTimeout(resolve, 20));
    this.delivery = 'both';
  }
}

describe('một nhân vật chơi trên hai máy', () => {
  let phone: Device;
  let laptop: Device;
  let start: number;
  beforeEach(async () => {
    const database = openSqliteDatabase();
    phone = new Device(database);
    laptop = new Device(database);
    phone.create();
    start = phone.gold;
    await vi.waitFor(() => expect(phone.cloud.state).toBe('saved'));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('đổi qua lại giữa hai máy nhiều lần, lần nào cũng chơi tiếp đúng chỗ mà không bị hỏi', async () => {
    phone.play(10);
    await phone.close();
    await laptop.restore(phone.code);
    for (let round = 0; round < 3; round++) {
      await laptop.open();
      laptop.play(5);
      await laptop.close();
      expect((await phone.open()).choice).toBe('cloud');
      phone.play(10);
      await phone.close();
      expect((await laptop.open()).choice).toBe('cloud');
      expect(laptop.gold).toBe(start + 10 + 15 * (round + 1));
      await laptop.close();
    }
  });

  it('chơi lúc mất mạng rồi có mạng lại, chưa ai chen vào thì gửi tiếp như thường', async () => {
    phone.play(10);
    await phone.close('refused');
    expect((await phone.open()).choice).toBe('local');
    await vi.waitFor(() => expect(phone.cloud.state).toBe('saved'));
    await laptop.restore(phone.code);
    await laptop.open();
    expect(laptop.gold).toBe(start + 10);
  });

  it('hai máy chơi rẽ nhau thì hỏi, chọn bên nào cũng đi tiếp được', async () => {
    await laptop.restore(phone.code);
    phone.play(10);
    await phone.close('lost');
    await laptop.open();
    laptop.play(5);
    await laptop.close();
    const check = await phone.open();
    expect(check.choice).toBe('ask');
    if (check.choice !== 'ask') return;
    phone.cloud.keepLocal(SLOT, check.cloud);
    expect((await phone.open()).choice).toBe('local');
    await vi.waitFor(() => expect(phone.cloud.state).toBe('saved'));
    expect((await laptop.open()).choice).toBe('cloud');
    expect(laptop.gold).toBe(start + 10);
  });

  it('hai máy mở cùng lúc: máy gửi sau được báo và thôi gửi, không đè lên máy gửi trước', async () => {
    await laptop.restore(phone.code);
    await laptop.open();
    let warnings = 0;
    phone.cloud.onTaken = () => warnings++;
    laptop.play(5);
    await laptop.send();
    phone.play(10);
    await phone.send();
    phone.play(10);
    await phone.send();
    expect(phone.cloud.state).toBe('taken');
    expect(warnings).toBe(1);
    expect((await phone.open()).choice).toBe('ask');
  });

  it('bỏ nhân vật khỏi một máy thì máy kia vẫn chơi tiếp, và lấy lại được bằng mã', async () => {
    const { code } = phone;
    phone.play(10);
    await phone.send();
    expect(phone.cloud.hasUnsent(SLOT)).toBe(false);
    soloSaves.remove(SLOT);
    phone.cloud.forget(SLOT);
    await phone.restore(code);
    await phone.open();
    expect(phone.gold).toBe(start + 10);
    await expect(phone.restore(code)).rejects.toThrow('đã có ở máy này');
  });
});
