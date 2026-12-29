import { CLASS_IDS, CLASSES, QUESTS } from '@ctl/shared';
import type { Character, ClassId } from '@ctl/shared';
import { STORY_TIME_LIMIT, StoryBot } from '../../packages/shared/test/helpers/story-bot';
import { readOutput, writeOutput } from './output';

const NAMES: Record<ClassId, string> = {
  kiem: 'Lý Vân',
  phap: 'Hàn Nguyệt',
  the: 'Thạch Sơn',
  cung: 'Yến Phi',
  cam: 'Tố Cầm',
  anh: 'Dạ Vũ',
};
type StorySaves = Record<string, Character>;

function recordSaves(classId: ClassId): StorySaves {
  const saves: StorySaves = {};
  const bot = new StoryBot(classId, 1);
  const snapshot = () => structuredClone({ ...bot.game.character, name: NAMES[classId] });
  bot.run(STORY_TIME_LIMIT, () => {
    const { index, state } = bot.game.character.quest;
    const suffix = state === 'offer' || bot.isStoryDone ? '' : '+';
    const key = `${classId}-${QUESTS[index]?.id ?? 'end'}${suffix}`;
    saves[key] ??= snapshot();
    return false;
  });
  saves[`${classId}-end`] = snapshot();
  return saves;
}

/**
 * Bản lưu trước và sau khi nhận từng nhiệm vụ, để mở nhanh giữa mạch truyện.
 * Khóa có dạng kiem-q12 (chưa nhận), kiem-q12+ (đã nhận), kiem-end (xong truyện).
 * Mỗi phái một tệp, lần đầu mất chừng hai phút vì bot phải chơi hết truyện; sau đó đọc lại từ thư mục output.
 * Đổi cốt truyện hay cấu trúc nhân vật thì xóa output/story-saves để tạo lại.
 */
function loadStorySaves(classId: ClassId): StorySaves {
  const fileName = `story-saves/${classId}.json`;
  const saved = readOutput(fileName);
  if (saved) return JSON.parse(saved) as StorySaves;
  console.log(`Tạo bản lưu theo từng nhiệm vụ của ${CLASSES[classId].name}, chỉ làm một lần…`);
  const saves = recordSaves(classId);
  writeOutput(fileName, JSON.stringify(saves));
  return saves;
}
export function findStorySave(name: string): Character {
  const classId = CLASS_IDS.find(id => name.startsWith(`${id}-`));
  const saves = classId ? loadStorySaves(classId) : {};
  if (!saves[name]) {
    throw new Error(`Không có bản lưu "${name}". Có: ${(classId ? Object.keys(saves) : CLASS_IDS).join(', ')}`);
  }
  return saves[name];
}
