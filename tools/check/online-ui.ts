/**
 * Chơi mạng trên bản dựng thật: bấm qua mọi bảng rồi đối chiếu với nhân vật trên máy chủ. Mất chừng 40 giây.
 * Cần npm run build trước. Tham số: [độ trễ giả lập, mili giây = 150]
 */
import type { Page } from 'playwright-core';
import { endTribulation, Rng, rollItem, TILE } from '@ctl/shared';
import type { Character, Item, NpcId, Prop } from '@ctl/shared';
import { startServer } from '../../packages/server/src/server';
import type { RunningServer } from '../../packages/server/src/server';
import type { Seat } from '../../packages/server/src/zone/seat';
import { SocketPlayer } from '../../packages/server/test/helpers/socket-player';
import { GameBrowser, saveScreenshot } from '../lib/game-browser';

const PORT = 27800;
/** Chờ tối đa chừng này để máy chủ nhận được thao tác. */
const EXPECT_TIMEOUT_MS = 2000;
const EXPECT_POLL_MS = 50;
const MAX_DIALOG_LINES = 12;

/** Bấm trên trang thật và soi thẳng vào bộ nhớ máy chủ. */
class OnlinePlayer {
  readonly passed: string[] = [];
  readonly failed: string[] = [];
  constructor(
    readonly page: Page,
    private server: RunningServer,
  ) {}

  get session() {
    return [...this.server.hub.sessions.values()][0];
  }
  get character(): Character {
    return this.session.character;
  }
  get seat(): Seat {
    // chỗ ngồi là phần riêng của phòng, chỉ công cụ này mới cần soi vào
    const room = this.session.room as unknown as { connections: Map<number, { seat: Seat }> };
    return room.connections.get(this.session.characterId)!.seat;
  }
  get game() {
    return this.seat.game;
  }

  /** Sửa nhân vật ngay trên máy chủ rồi gửi lại cho trình duyệt. */
  async edit(changes: Partial<Character>, questIndex?: number) {
    Object.assign(this.character, changes);
    if (questIndex !== undefined) {
      this.character.quest.index = questIndex;
    }
    this.game.refreshStats();
    this.seat.snapshots.dirty = true;
    await this.page.waitForTimeout(500);
  }
  async standAt(x: number, y: number) {
    Object.assign(this.game.motion, { x: x * TILE + TILE / 2, y: y * TILE, vx: 0, vy: 0 });
    await this.page.waitForTimeout(500);
  }
  async standAtProp(kind: Prop['kind']) {
    const { x, y } = this.game.map.props.find(prop => prop.kind === kind)!;
    await this.standAt(x, y);
  }

  async expect(name: string, isTrue: () => unknown) {
    for (let waited = 0; waited < EXPECT_TIMEOUT_MS; waited += EXPECT_POLL_MS) {
      if (isTrue()) {
        this.passed.push(name);
        return;
      }
      await this.page.waitForTimeout(EXPECT_POLL_MS);
    }
    await this.fail(name);
  }
  private async fail(reason: string) {
    this.failed.push(reason);
    await saveScreenshot(this.page, `online-ui/hỏng-${this.failed.length}`);
  }
  /** Một phần hỏng thì ghi lại rồi làm tiếp phần sau. */
  async runStep(name: string, step: (player: OnlinePlayer) => Promise<unknown>) {
    try {
      await step(this);
    } catch (error) {
      await this.fail(`${name}: ${(error as Error).message.split('\n')[0]}`);
      await this.page.keyboard.press('Escape');
    }
  }

  async press(key: string) {
    await this.page.keyboard.press(key);
  }
  async click(selector: string) {
    await this.page.click(selector);
  }
  /** Bấm nói chuyện rồi lật hết lời thoại tới khi hiện nút cần tìm. */
  async talkUntil(npcId: NpcId, buttonSelector: string) {
    const { x, y } = this.game.map.npcs.find(({ id }) => id === npcId)!;
    await this.standAt(x, y);
    await this.press('e');
    await this.page.waitForSelector('.dialog-box');
    const button = this.page.locator(buttonSelector);
    for (let line = 0; line < MAX_DIALOG_LINES && !(await button.count()); line++) {
      await this.press('e');
      await this.page.waitForTimeout(150);
    }
    await button.click();
  }
  /** Độn thổ bằng bảng bản đồ. */
  async travelTo(mapIndex: number) {
    this.game.combatTimer = 0;
    this.game.travelCooldown = 0;
    await this.press('m');
    await this.click(`.map-node >> nth=${mapIndex}`);
    await this.click('.map-footer >> text=Độn thổ');
  }
}

async function enterGame(page: Page) {
  await page.click('text=Chơi mạng');
  await page.fill('input[name=username]', 'kiem_thu');
  await page.fill('input[name=password]', 'mat-khau-thu');
  await page.click('text=Tạo tài khoản');
  await page.fill('.creation-form input', 'Kiểm Thử');
  await page.click('text=Nhập thế');
  await page.click('.roster-hero .pick-btn');
  await page.waitForSelector('.hud .player-card');
  await page.waitForTimeout(800);
}

async function giveStartingWealth(player: OnlinePlayer) {
  const { character } = player;
  const rng = new Rng(5);
  const slots = ['vu_khi', 'ao', 'giay', 'nhan'] as const;
  const rarities = [0, 1, 2] as const;
  for (let index = 0; index < 8; index++) {
    character.bag.push(rollItem(rng, character.nextUid++, slots[index % 4], 0, rarities[index % 3], character.classId));
  }
  const wealth = { gold: 5000, stones: 500, level: 6, attributePoints: 30, skillPoints: 4 };
  await player.edit({ ...wealth, visitedMaps: ['thanh_van', 'linh_dien'] }, 7);
}

async function checkBag(player: OnlinePlayer) {
  const { character, page } = player;
  await player.press('b');
  await player.click('text=Mặc đồ tốt nhất');
  await player.expect('mặc đồ', () => character.equipment.vu_khi && character.equipment.ao);
  await page.waitForTimeout(400);
  const itemCount = character.bag.length;
  await player.click('.item-grid .item-cell >> nth=0');
  await player.click('.side-column .lock-btn');
  await player.expect('khóa đồ', () => character.bag.some(item => item.locked));
  await page.waitForTimeout(400);
  await player.click('.side-column .lock-btn');
  await player.expect('mở khóa', () => character.bag.every(item => !item.locked));
  await page.waitForTimeout(400);
  await player.click('text=Cất kho');
  await player.expect('cất kho', () => character.storage.length === 1 && character.bag.length === itemCount - 1);
  await player.click('text=/^Kho 1/');
  await player.click('.item-grid .item-cell >> nth=0');
  await page.waitForTimeout(400);
  await saveScreenshot(page, 'online-ui/kho-đồ');
  await player.click('text=Lấy ra');
  await player.expect('lấy khỏi kho', () => !character.storage.length && character.bag.length === itemCount);
  await player.click('text=/^Túi/');
  await player.click('.item-grid .item-cell >> nth=0');
  await player.click('.side-column >> text=/^Bán/');
  if (await page.locator('.side-column .btn.danger').count()) {
    await player.click('.side-column .btn.danger'); // đồ quý thì phải bấm lần nữa
  }
  await player.expect('bán', () => character.bag.length === itemCount - 1);
  await page.waitForTimeout(400);
  await player.click('text=Phân giải đồ thừa');
  await player.expect('phân giải', () => character.bag.length < itemCount - 1);
  await player.press('Escape');
}
/** Tẩy điểm phải bấm hai lần. */
async function resetPoints(player: OnlinePlayer) {
  await player.page.waitForTimeout(400);
  await player.click('text=Tẩy điểm');
  await player.click('text=Chắc chưa');
}
async function checkStats(player: OnlinePlayer) {
  await player.press('c');
  await player.click('text=+5 >> nth=0');
  await player.expect('cộng điểm', () => player.character.attributePoints === 25);
  await player.click('text=Cộng theo gợi ý');
  await player.expect('cộng gợi ý', () => player.character.attributePoints === 0);
  await resetPoints(player);
  await player.expect('tẩy điểm tiềm năng', () => player.character.attributePoints === 30);
  await player.click('text=Cộng theo gợi ý');
  await player.expect('cộng lại', () => player.character.attributePoints === 0);
  await player.press('Escape');
}
async function checkSkills(player: OnlinePlayer) {
  await player.press('k');
  await player.click('.skill-footer .btn.gold');
  await player.expect('học kỹ năng', () => player.character.skillPoints === 3);
  await saveScreenshot(player.page, 'online-ui/kỹ-năng');
  await resetPoints(player);
  await player.expect('tẩy điểm kỹ năng', () => player.character.skillPoints === 4);
  await player.click('.skill-footer .btn.gold');
  await player.expect('học lại', () => player.character.skillPoints === 3);
  await player.press('Escape');
}
/** Cho một vũ khí mới bậc cao vào túi rồi dời cấp từ vũ khí đang cầm sang. */
/** Một thanh kiếm bậc cao hơn, +0, để thử chuyển cấp từ thanh đang đeo. */
async function giveBetterWeapon(player: OnlinePlayer) {
  const { character } = player;
  const worn = character.equipment.vu_khi!;
  const fresh: Item = { ...worn, uid: character.nextUid++, tier: worn.tier + 1, enhanceLevel: 0, stonesSpent: 0 };
  worn.enhanceLevel = 1;
  await player.edit({ bag: [fresh, ...character.bag], gold: 5000 });
  return fresh;
}
async function checkForge(player: OnlinePlayer) {
  const { character, page } = player;
  const { stones, equipment } = character;
  const fresh = await giveBetterWeapon(player);
  await player.talkUntil('dai_nguu', 'text=Mở lò luyện khí');
  await player.click('.btn.big >> text=Cường hóa');
  await player.expect('cường hóa', () => character.stones < stones);
  await page.waitForTimeout(400);
  await player.click(`.item-grid .item-cell >> nth=${Object.keys(equipment).length}`);
  await saveScreenshot(page, 'online-ui/lò-rèn');
  await player.click('.transfer-row .btn');
  await player.expect('chuyển cấp', () => fresh.enhanceLevel > 0 && equipment.vu_khi!.enhanceLevel === 0);
  await player.press('Escape');
}
async function checkShop(player: OnlinePlayer) {
  const { hpPotions } = player.character;
  await player.talkUntil('to_linh', 'text=Mua đan dược');
  await player.click('text=Mua 10 >> nth=0');
  await player.expect('mua đan', () => player.character.hpPotions === hpPotions + 10);
  await player.press('Escape');
}
async function checkBounty(player: OnlinePlayer) {
  await player.standAtProp('board');
  await player.press('e');
  await player.click('text=Nhận lệnh >> nth=0');
  await player.expect('nhận lệnh', () => player.character.bounty);
  await player.page.waitForTimeout(300);
}
async function checkTravel(player: OnlinePlayer) {
  const { page } = player;
  await player.travelTo(1);
  await player.expect('độn thổ', () => player.session.room?.mapId === 'linh_dien');
  await page.waitForTimeout(1200);
  await page.keyboard.down('d');
  await page.waitForTimeout(1500);
  await page.keyboard.up('d');
  await saveScreenshot(page, 'online-ui/linh-điền');
}
async function checkAutoFarm(player: OnlinePlayer) {
  const { character, page } = player;
  const { kills } = character;
  await player.edit({ level: 6, hp: 1e5 });
  await player.press('t');
  await page.waitForSelector('.farm-chip.on');
  await page.waitForTimeout(9000);
  await saveScreenshot(page, 'online-ui/treo-máy');
  await player.expect(`treo máy hạ ${character.kills - kills} con`, () => character.kills >= kills + 4);
  await player.press('t');
  await page.waitForFunction(() => !document.querySelector('.farm-chip.on'));
}
async function checkTribulation(player: OnlinePlayer) {
  const { character, page } = player;
  character.quest.state = 'active';
  await player.edit({ level: 10, exp: 1e9, visitedMaps: [...character.visitedMaps, 'truc_lam'] }, 17);
  await player.standAt(3, 25);
  await player.travelTo(2);
  await player.expect('sang Trúc Lâm', () => player.session.room?.mapId === 'truc_lam');
  await page.waitForTimeout(1200);
  await player.standAtProp('altar');
  await player.press('e');
  await player.click('.panel-altar .btn.big');
  await player.expect('vào thiên kiếp', () => player.game.tribulation);
  await page.waitForTimeout(3500);
  await saveScreenshot(page, 'online-ui/thiên-kiếp');
  if (player.game.tribulation) {
    endTribulation(player.game);
  }
}
async function checkDungeon(player: OnlinePlayer) {
  const { character, page } = player;
  character.quest.state = 'offer';
  const visitedMaps: Character['visitedMaps'] = [...character.visitedMaps, 'hac_phong', 'van_hai', 'tien_mon'];
  await player.edit({ level: 20, exp: 0, skillPoints: 6, skills: [3, 3, 3, 0, 1, 1, 0, 0, 0], visitedMaps }, 36);
  await player.travelTo(5);
  await player.expect('sang Hội Tiên Phong', () => player.session.room?.mapId === 'tien_mon');
  await page.waitForTimeout(1500);
  await player.press('k');
  await player.click('.skill-cell >> nth=3');
  await player.click('.skill-footer .btn.gold');
  await player.expect('học chiêu thứ tư', () => character.skills[3] === 1);
  await player.press('Escape');

  await player.talkUntil('lam_tich', '.dialog-box .btn >> text=/^Vào bí cảnh/');
  await player.expect('vào bí cảnh', () => player.game.dungeonView);
  player.game.invulnerableTimer = 60; // đồ trên người còn yếu, không để quái hạ giữa lúc thử
  await page.waitForSelector('.dungeon-bar.on');
  await page.waitForTimeout(2600);
  await player.press('7');
  await page.waitForTimeout(500); // chiêu này lướt người đi, xong rồi mới đặt được sang chỗ khác
  await player.expect('chiêu phím 7 lên máy chủ', () => player.game.skillCooldowns[3] > 0);
  await saveScreenshot(page, 'online-ui/bí-cảnh');
  await player.expect('quái trong bí cảnh', () => player.game.dungeonView!.mobsLeft > 0);
  const [exit] = player.game.map.portals;
  await player.standAt(exit.x, exit.y);
  await page.waitForTimeout(700);
  await player.press('e');
  await player.expect('rời bí cảnh', () => !player.game.dungeonView && character.map === 'tien_mon');
  await page.waitForTimeout(900);
}
/** Một người khác vào game ở tận thôn: phải thấy họ trong bảng Đạo hữu và mời được vào đội. */
async function checkFriends(player: OnlinePlayer) {
  const friend = await new SocketPlayer(`http://localhost:${PORT}`, 'Ban Xa').signUp('cam');
  await friend.enter();
  await player.press('p');
  await player.page.waitForSelector('text=Đang chơi ở nơi khác');
  await saveScreenshot(player.page, 'online-ui/đạo-hữu');
  await player.click('.person-row:has-text("Ban Xa") .btn');
  await player.expect('mời người ở bản đồ khác', () => friend.invites.length);
  await friend.link.partyAction('accept', friend.invites[0].id);
  await player.expect('thành một đội', () => friend.link.party?.members.length === 2);
  await player.press('Escape');
  await friend.quit();
}
async function checkQuit(player: OnlinePlayer) {
  await player.press('Escape');
  await player.click('text=Rời game');
  await player.page.waitForSelector('text=Chơi mạng');
  player.passed.push('rời game');
}

export default async function checkOnlineUi(lagMs = '150') {
  const server = await startServer({ port: PORT, relaxedLimits: true, clientDirectory: 'packages/client/dist' });
  const browser = await GameBrowser.launch(`http://localhost:${PORT}/?lag=${lagMs}`);
  const page = await browser.open();
  await enterGame(page);
  const player = new OnlinePlayer(page, server);
  await giveStartingWealth(player);
  await player.runStep('hành trang', checkBag);
  await player.runStep('nhân vật', checkStats);
  await player.runStep('kỹ năng', checkSkills);
  await player.runStep('lò rèn', checkForge);
  await player.runStep('dược phòng', checkShop);
  await player.runStep('bảng treo thưởng', checkBounty);
  await player.runStep('độn thổ', checkTravel);
  await player.runStep('treo máy', checkAutoFarm);
  await player.runStep('thiên kiếp', checkTribulation);
  await player.runStep('bí cảnh', checkDungeon);
  await player.runStep('đạo hữu', checkFriends);
  await player.runStep('rời game', checkQuit);
  console.log(`đạt ${player.passed.length}: ${player.passed.join(', ')}`);
  console.log(`hỏng ${player.failed.length}: ${player.failed.join(' | ')}`);
  browser.printErrors();
  await browser.close();
  await server.stop();
  process.exitCode = player.failed.length || browser.errors.length ? 1 : 0;
}
