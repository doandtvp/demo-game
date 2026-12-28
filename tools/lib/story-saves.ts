import { CLASS_IDS, QUESTS } from '@ctl/shared';
import type { Character, ClassId } from '@ctl/shared';
import { StoryBot } from '../../packages/shared/test/helpers/story-bot';
import { readOutput, writeOutput } from './output';

const FILE_NAME = 'story-saves.json';
const NAMES: Record<ClassId, string> = {
  kiem: 'Lý Vân',
  phap: 'Hàn Nguyệt',
  the: 'Thạch Sơn',
  cung: 'Yến Phi',
};
type StorySaves = Record<string, Character>;

function recordSaves(classId: ClassId, saves: StorySaves) {
  const bot = new StoryBot(classId, 1);
  const snapshot = () => structuredClone({ ...bot.game.character, name: NAMES[classId] });
  bot.run(3 * 3600, () => {
    const { index, state } = bot.game.character.quest;
    const suffix = state === 'offer' || bot.isStoryDone ? '' : '+';
    const key = `${classId}-${QUESTS[index]?.id ?? 'end'}${suffix}`;
    saves[key] ??= snapshot();
    return false;
  });
  saves[`${classId}-end`] = snapshot();
}

/**
 * Bản lưu trước và sau khi nhận từng nhiệm vụ, để mở nhanh giữa mạch truyện.
 * Khóa có dạng kiem-q12 (chưa nhận), kiem-q12+ (đã nhận), kiem-end (xong truyện).
 * Lần đầu mất gần nửa phút vì bot phải chơi hết truyện; sau đó đọc lại từ thư mục output.
 * Đổi cốt truyện hay cấu trúc nhân vật thì xóa output/story-saves.json để tạo lại.
 */
function loadStorySaves(): StorySaves {
  const saved = readOutput(FILE_NAME);
  if (saved) return JSON.parse(saved) as StorySaves;
  console.log('Tạo bản lưu theo từng nhiệm vụ, chỉ làm một lần…');
  const saves: StorySaves = {};
  for (const classId of CLASS_IDS) {
    recordSaves(classId, saves);
  }
  writeOutput(FILE_NAME, JSON.stringify(saves));
  return saves;
}
export function findStorySave(name: string): Character {
  const saves = loadStorySaves();
  if (!saves[name]) throw new Error(`Không có bản lưu "${name}". Có: ${Object.keys(saves).join(', ')}`);
  return saves[name];
}
