import {
  currentQuest,
  dungeonRoom,
  DUNGEONS,
  firstLevelOf,
  itemName,
  MAPS,
  npcInfo,
  PRIVATE_MAPS,
  QUALITIES,
  QUESTS,
  REALMS,
  realmTitle,
  TILE,
  TRIBULATIONS,
} from '@ctl/shared';
import type { EventOf, GameEvent, MobId, PropKind } from '@ctl/shared';
import { itemIcon } from '../../art/icons/item-icon';
import { miscIcon } from '../../art/icons/misc-icon';
import { formatNumber } from '../dom';
import type { Ui } from '../ui';

type Notice<Event> = (ui: Ui, event: Event) => void;

/** Lời báo khi trùm vào trận và khi nổi cuồng. */
const BOSS_CRIES: Partial<Record<MobId, { roar: string; rage?: string }>> = {
  lang_vuong: { roar: 'Lang Vương gầm vang cả động!', rage: 'Lang Vương nổi cuồng, gọi thêm sói!' },
  huyet_phap: {
    roar: 'Hộ Pháp giơ lưỡi hái, trăng đỏ sáng rực!',
    rage: 'Hộ Pháp nổi cuồng, thân ảnh lúc ẩn lúc hiện!',
  },
  giao_long: { roar: 'Giao Long mở mắt sau ba trăm năm!', rage: 'Giao Long nổi cuồng, kiếm cổ rơi như mưa!' },
  ngao_dao: { roar: 'Hòn đảo mở mắt nhìn ngươi!' },
  diep_hau: { roar: 'Điệp Hậu tung cánh, bụi sáng rơi như mưa!' },
  ngu_tinh: { roar: 'Ngư Tinh gác hàm lên mũi thuyền!', rage: 'Ngư Tinh nổi cuồng, quẫy sóng ngập boong!' },
  tim_ca: { roar: 'Tim Ngư Tinh đập rung cả khoang bụng!', rage: 'Tim đập dồn, dịch vị sôi lên!' },
  bach_ke: { roar: 'Con gà trắng ngoảnh nhìn ngọn đèn!' },
  giao_nhan_hau: { roar: 'Giao Nhân Hậu cất tiếng khóc, vỏ sò quanh sân hé mở!' },
  ta_su: { roar: 'Tả Sứ nâng cây sáo đen lên môi!', rage: 'Tả Sứ thổi gấp, gai cát mọc cả sau lưng!' },
};

/** Lời báo khi vừa nhận những nhiệm vụ mở thêm bản lĩnh. */
const SKILL_UNLOCKED_BY_QUEST: Record<string, string> = {
  q11: 'Lĩnh ngộ Khinh Công: nhảy hai lần',
  q19: 'Lĩnh ngộ Ngự Kiếm Thuật',
};

const LOOT_NOTICES: Partial<Record<EventOf<'loot'>['kind'], Notice<EventOf<'loot'>>>> = {
  item: (ui, { item }) =>
    ui.toast(`${itemName(item!)} (${QUALITIES[item!.quality].name})`, 'quality-' + item!.quality, itemIcon(item!)),
  stone: (ui, { amount }) => ui.toasts.addGain('stone', 'Tinh thạch', amount, miscIcon('stone')),
  hp: ui => ui.toasts.addGain('hp', 'Hồi Xuân Đan', 1, miscIcon('hp')),
  mp: ui => ui.toasts.addGain('mp', 'Tụ Khí Đan', 1, miscIcon('mp')),
};

const TRIBULATION_NOTICES: Partial<Record<EventOf<'tribulation'>['phase'], Notice<EventOf<'tribulation'>>>> = {
  wave: (ui, { wave }) => {
    const { title, subtitle } = TRIBULATIONS[ui.app.game!.character.realm].waves[wave! - 1];
    ui.banners.show(title, subtitle, 'realm');
  },
  lose: ui => ui.banners.show('Thiên kiếp thất bại', 'Mất 10% linh khí. Dưỡng sức rồi thử lại', 'failure'),
  win: ui => ui.banners.show('Tâm ma tan biến', 'Trời quang mây tạnh', 'realm'),
};

type DungeonEvent = EventOf<'dungeon'>;
/** Quái hơn người chơi quá ngần này cấp thì vào chỉ để ngã. */
const SAFE_DUNGEON_LEVEL_GAP = 3;
const DUNGEON_NOTICES: { [Phase in DungeonEvent['phase']]?: Notice<DungeonEvent & { phase: Phase }> } = {
  enter: (ui, { map, level }) =>
    ui.banners.show(MAPS[map].name, `Quái cấp ${level}. Ngã ${DUNGEONS[map].lives} lần thì phải ra`, 'realm'),
  room: (ui, { map, name, index }) =>
    ui.banners.show(name, `Phòng ${index + 1} trên ${MAPS[map].rooms!.length}`, 'map'),
  wave: (ui, { index }) => ui.toast(`Lớp quái thứ ${index + 1} tràn vào!`, 'elite'),
  open: (ui, { map, index }) =>
    ui.banners.show(DUNGEONS[map].texts.roomOpen, `Phía trước là ${dungeonRoom(map, index).name}`, 'success'),
  // cảnh giả hiện ra thì nhắc luật chơi, cảnh tan rồi thì thôi
  scenery: (ui, { theme }) => theme && ui.toast('Vật nào không có bóng dưới chân thì đánh', 'quest'),
  advice: (ui, { speaker, text }) =>
    ui.banners.show(npcInfo(speaker, ui.app.game!.character.classId).name, text, 'realm'),
  timeout: (ui, { map }) => {
    // còn giờ mà vẫn thua là vì để đèn tắt
    const isTimeUp = (ui.app.game!.dungeonView?.timeLeft ?? 0) < 1;
    ui.banners.show(isTimeUp ? 'Hết giờ' : 'Đèn tắt', DUNGEONS[map].texts.timeUp, 'failure');
  },
  call: (ui, { map, name, level }) => {
    const { character } = ui.app.game!;
    const gatekeeper = npcInfo(DUNGEONS[map].gatekeeper, character.classId).name;
    const isTooHard = level > character.level + SAFE_DUNGEON_LEVEL_GAP;
    ui.toast(
      `${name} đã mở ${MAPS[map].name}, quái cấp ${level}. ` +
        (isTooHard ? 'Quá sức bạn: để bạn mở cửa thì quái theo cấp bạn' : `Gặp ${gatekeeper} để vào cùng`),
      isTooHard ? 'warn' : 'quest',
    );
  },
  clear: (ui, event) => {
    ui.queueModal(() => ui.cards.showDungeonClear(event));
    setTimeout(() => ui.showNextModal(), DUNGEON_CARD_DELAY_MS);
  },
};
/** Để người chơi kịp nhìn trùm ngã rồi mới mở thẻ thưởng. */
const DUNGEON_CARD_DELAY_MS = 1700;

/** Vừa lấy được món để ném thì nhắc cách ném. */
const HELD_HINTS: Partial<Record<PropKind, string>> = {
  furnace: 'Cầm sắt nung trên tay: đánh là ném đi',
  shell: 'Cầm ngọc lệ trên tay: đánh là ném trả bà ấy',
};

/** Mỗi sự kiện của lõi game báo cho người chơi ra sao. Sự kiện không có ở đây thì giao diện bỏ qua. */
const EVENT_NOTICES: { [Type in GameEvent['type']]?: Notice<EventOf<Type>> } = {
  talk: (ui, { npc }) => ui.openDialog(npc),
  board: ui => ui.openPanel('board'),
  altar: ui => ui.openPanel('altar'),
  warn: (ui, { text }) => ui.toast(text, 'warn'),
  locked: (ui, { text }) => {
    ui.toast(text, 'warn');
    ui.app.autoMove.stop();
  },
  loot: (ui, event) => LOOT_NOTICES[event.kind]?.(ui, event),
  note: (ui, { note }) => {
    if (note.kind === 'ready') {
      ui.banners.show('Hoàn thành mục tiêu', note.text, 'success');
    } else if (note.kind === 'progress') {
      ui.toast(note.text, 'quest');
    }
  },
  level: (ui, { level }) => {
    const { character } = ui.app.game!;
    if (character.realm && character.level === firstLevelOf(character.realm)) {
      ui.banners.show(`${REALMS[character.realm].name} thành công`, 'Sinh lực và sát thương tăng mạnh', 'realm');
    } else {
      ui.banners.show(realmTitle(level), '+10 điểm tiềm năng, +1 điểm kỹ năng', 'level');
    }
  },
  bounty: (ui, { bounty: { exp, gold, stones } }) =>
    ui.banners.show(
      'Xong lệnh treo thưởng',
      `+${formatNumber(exp)} exp, +${formatNumber(gold)} linh tệ, +${stones} tinh thạch`,
      'success',
    ),
  secret: (ui, { prop }) => {
    ui.queueModal(() => ui.cards.showSecret(prop.secret!));
    ui.showNextModal();
  },
  spawnElite: (ui, { name }) => ui.toast(`Tinh Anh ${name} vừa xuất hiện!`, 'elite'),
  spawnLeader: (ui, { name, text }) => ui.banners.show(name, text, 'leader'),
  map: (ui, { mapId, firstVisit }) => {
    if (PRIVATE_MAPS[mapId]) return;
    const { name, subtitle } = MAPS[mapId];
    ui.banners.show(name, firstVisit ? `${subtitle}. Vùng đất mới!` : subtitle, 'map');
  },
  prop: (ui, { prop }) => {
    if (prop.id === 'stele_tl') {
      ui.toast('"Sói đen nuốt ngọc, linh mạch hóa đục. Tìm người gác rừng."', 'quest');
    }
    if (prop.kind === 'herb') {
      ui.toasts.addGain('gold', 'Linh tệ', 8, miscIcon('gold'));
    }
  },
  device: (ui, { prop }) => {
    const { motion } = ui.app.game!;
    const isMine = Math.abs(motion.x - prop.x * TILE) < 60;
    const hint = HELD_HINTS[prop.kind];
    if (hint && isMine) {
      ui.toast(hint, 'quest');
    }
  },
  accept: ui => {
    const { character } = ui.app.game!;
    const quest = currentQuest(character)!;
    const unlocked = SKILL_UNLOCKED_BY_QUEST[quest.id];
    if (unlocked) {
      ui.toast(unlocked, 'elite');
    }
    const isFirstOfChapter = QUESTS.findIndex(other => other.chapter === quest.chapter) === character.quest.index;
    if (isFirstOfChapter) {
      ui.queueModal(() => ui.cards.showChapter(quest.chapter));
    }
  },
  reward: (ui, { result }) => ui.queueModal(() => ui.cards.showReward(result)),
  tribulation: (ui, event) => TRIBULATION_NOTICES[event.phase]?.(ui, event),
  dungeon: (ui, event) => (DUNGEON_NOTICES[event.phase] as Notice<DungeonEvent> | undefined)?.(ui, event),
  dead: ui => ui.hud.defeatScreen.chooseHint(ui.app.game!),
  boss: (ui, { mobType, cry }) => {
    const text = BOSS_CRIES[mobType]?.[cry];
    if (text) {
      ui.toast(text, 'elite');
    }
  },
};

export const showEventNotice = (ui: Ui, event: GameEvent) =>
  (EVENT_NOTICES[event.type] as Notice<GameEvent> | undefined)?.(ui, event);
