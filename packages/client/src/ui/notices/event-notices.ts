import { currentQuest, DUNGEON_ROOMS, itemName, MAPS, QUALITIES, QUESTS, realmTitle } from '@ctl/shared';
import type { EventOf, GameEvent, MobId } from '@ctl/shared';
import { itemIcon } from '../../art/icons/item-icon';
import { miscIcon } from '../../art/icons/misc-icon';
import { formatNumber } from '../dom';
import type { Ui } from '../ui';

type Notice<Event> = (ui: Ui, event: Event) => void;

/** Lời báo khi trùm vào trận và khi nổi cuồng. */
const BOSS_CRIES: Partial<Record<MobId, { roar: string; rage: string }>> = {
  lang_vuong: { roar: 'Lang Vương gầm vang cả động!', rage: 'Lang Vương nổi cuồng, gọi thêm sói!' },
  huyet_phap: {
    roar: 'Hộ Pháp giơ lưỡi hái, trăng đỏ sáng rực!',
    rage: 'Hộ Pháp nổi cuồng, thân ảnh lúc ẩn lúc hiện!',
  },
  giao_long: { roar: 'Giao Long mở mắt sau ba trăm năm!', rage: 'Giao Long nổi cuồng, kiếm cổ rơi như mưa!' },
};

/** Lời báo khi vừa nhận những nhiệm vụ mở thêm bản lĩnh. */
const SKILL_UNLOCKED_BY_QUEST: Record<string, string> = {
  q11: 'Lĩnh ngộ Khinh Công: nhảy hai lần',
  q19: 'Lĩnh ngộ Ngự Kiếm Thuật',
};

const TRIBULATION_WAVES = [
  { title: '', subtitle: '' },
  { title: 'Đợt một: Vấn Tâm', subtitle: 'Rời khỏi vệt sáng trước khi sét đánh' },
  { title: 'Đợt hai: Vấn Đạo', subtitle: 'Tìm khe trống giữa các tia sét' },
  { title: 'Đợt ba: Tâm Ma', subtitle: 'Đánh bại chính mình' },
];

const LOOT_NOTICES: Partial<Record<EventOf<'loot'>['kind'], Notice<EventOf<'loot'>>>> = {
  item: (ui, { item }) =>
    ui.toast(`${itemName(item!)} (${QUALITIES[item!.quality].name})`, 'quality-' + item!.quality, itemIcon(item!)),
  stone: (ui, { amount }) => ui.toasts.addGain('stone', 'Tinh thạch', amount, miscIcon('stone')),
  hp: ui => ui.toasts.addGain('hp', 'Hồi Xuân Đan', 1, miscIcon('hp')),
  mp: ui => ui.toasts.addGain('mp', 'Tụ Khí Đan', 1, miscIcon('mp')),
};

const TRIBULATION_NOTICES: Partial<Record<EventOf<'tribulation'>['phase'], Notice<EventOf<'tribulation'>>>> = {
  wave: (ui, { wave }) => {
    const { title, subtitle } = TRIBULATION_WAVES[wave!];
    ui.banners.show(title, subtitle, 'realm');
  },
  lose: ui => ui.banners.show('Thiên kiếp thất bại', 'Mất 10% linh khí. Dưỡng sức rồi thử lại', 'failure'),
  win: ui => ui.banners.show('Tâm ma tan biến', 'Trời quang mây tạnh', 'realm'),
};

type DungeonEvent = EventOf<'dungeon'>;
const DUNGEON_NOTICES: { [Phase in DungeonEvent['phase']]?: Notice<DungeonEvent & { phase: Phase }> } = {
  enter: (ui, { level }) => ui.banners.show(MAPS.bi_canh.name, `Quái cấp ${level}. Ngã ba lần thì phải ra`, 'realm'),
  room: (ui, { name, index }) => ui.banners.show(name, `Phòng ${index + 1} trên ${DUNGEON_ROOMS.length}`, 'map'),
  wave: (ui, { index }) => ui.toast(`Lớp quái thứ ${index + 1} tràn vào!`, 'elite'),
  open: (ui, { index }) => ui.banners.show('Kiếm trận đã mở', `Phía trước là ${DUNGEON_ROOMS[index].name}`, 'success'),
  timeout: ui => ui.banners.show('Hết giờ', 'Kiếm trận khép lại, đẩy ngươi ra ngoài', 'failure'),
  call: (ui, { name }) => ui.toast(`${name} đã mở bí cảnh, gặp Lâm Tịch để vào cùng`, 'quest'),
  clear: (ui, event) => {
    ui.queueModal(() => ui.cards.showDungeonClear(event));
    setTimeout(() => ui.showNextModal(), DUNGEON_CARD_DELAY_MS);
  },
};
/** Để người chơi kịp nhìn trùm ngã rồi mới mở thẻ thưởng. */
const DUNGEON_CARD_DELAY_MS = 1700;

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
    if (character.level === 11 && character.realm) {
      ui.banners.show('Trúc Cơ thành công', 'Sinh lực và sát thương tăng mạnh', 'realm');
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
    if (mapId === 'do_kiep' || mapId === 'bi_canh') return;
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
  boss: (ui, { mobType, cry }) => ui.toast(BOSS_CRIES[mobType]?.[cry] ?? '', 'elite'),
};

export const showEventNotice = (ui: Ui, event: GameEvent) =>
  (EVENT_NOTICES[event.type] as Notice<GameEvent> | undefined)?.(ui, event);
