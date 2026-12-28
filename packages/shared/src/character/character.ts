import { CLASSES } from '../content/classes/classes';
import { MAX_SKILL_LEVEL } from '../content/classes/class-types';
import type { Rng } from '../core/rng';
import type { AttributeId, Character, ClassId, ElementId } from '../core/types';
import { rollItem } from './items';
import { expToLevelUp, LEVEL_CAP, realmTitle, REALMS } from './progression';
import { SAVE_VERSION } from './save-migration';
import { ATTRIBUTE_IDS, computeStats } from './stats';

const STARTING_ATTRIBUTE = 5;
export const startingAttributes = () =>
  Object.fromEntries(ATTRIBUTE_IDS.map(id => [id, STARTING_ATTRIBUTE])) as Record<AttributeId, number>;

export function createCharacter(name: string, classId: ClassId, spiritRoot: ElementId, rng: Rng): Character {
  const character: Character = {
    version: SAVE_VERSION,
    name,
    classId,
    spiritRoot,
    level: 1,
    exp: 0,
    hp: 1,
    mp: 1,
    attributes: startingAttributes(),
    attributePoints: 0,
    skillPoints: 0,
    skills: CLASSES[classId].skills.map(() => 0),
    gold: 0,
    stones: 0,
    hpPotions: 3,
    mpPotions: 2,
    equipment: {},
    bag: [],
    storage: [],
    nextUid: 1,
    quest: { index: 0, state: 'offer', step: 0, count: 0, used: [] },
    doubleJump: false,
    canFly: false,
    realm: 0,
    foundSecrets: [],
    visitedMaps: ['thanh_van'],
    bounty: null,
    bountiesDone: 0,
    tribulationCooldown: 0,
    daily: { day: 0, dungeonRuns: 0, bossKills: {} },
    dungeonClears: 0,
    leaderKills: 0,
    map: 'thanh_van',
    x: 8,
    y: 22,
    playTime: 0,
    kills: 0,
    deaths: 0,
  };
  character.bag.push(
    rollItem(rng, character.nextUid++, 'vu_khi', 0, 0, classId),
    rollItem(rng, character.nextUid++, 'ao', 0, 0, classId),
  );
  const stats = computeStats(character);
  character.hp = stats.hp;
  character.mp = stats.mp;
  return character;
}

/** Đang chờ đột phá: không tích thêm exp cho tới khi vượt thiên kiếp. */
/** Đã ở cấp cuối của cảnh giới và phía trên còn cảnh giới khác. */
export const atBarrier = ({ level, realm }: Character) => level === REALMS[realm].topLevel && realm < REALMS.length - 1;
export const isReadyForTribulation = (character: Character) =>
  atBarrier(character) && character.exp >= expToLevelUp(character.level);
/** Tên cảnh giới hiện cho người chơi: 'Luyện Khí tầng 7', đầy exp thì 'Luyện Khí viên mãn'. */
export const cultivationTitle = (character: Character) =>
  isReadyForTribulation(character) ? `${REALMS[character.realm].name} viên mãn` : realmTitle(character.level);

/** Trả về số cấp vừa lên. */
export function gainExp(character: Character, amount: number): number {
  let ups = 0;
  character.exp += Math.round(amount);
  while (character.exp >= expToLevelUp(character.level)) {
    if (atBarrier(character) || character.level >= LEVEL_CAP) {
      character.exp = expToLevelUp(character.level);
      break;
    }
    character.exp -= expToLevelUp(character.level);
    levelUp(character);
    ups++;
  }
  return ups;
}
function levelUp(character: Character) {
  character.level++;
  character.attributePoints += 10;
  character.skillPoints++;
  const stats = computeStats(character);
  character.hp = stats.hp;
  character.mp = stats.mp;
}
export function breakthrough(character: Character) {
  character.realm++;
  character.exp = 0;
  levelUp(character);
  const stats = computeStats(character);
  character.hp = stats.hp;
  character.mp = stats.mp;
}

export function allocatePoints(character: Character, attribute: AttributeId, points: number): boolean {
  points = Math.min(points, character.attributePoints);
  if (points <= 0) return false;
  character.attributes[attribute] += points;
  character.attributePoints -= points;
  return true;
}
export const attributePointsSpent = ({ attributes }: Character) =>
  ATTRIBUTE_IDS.reduce((total, id) => total + attributes[id] - STARTING_ATTRIBUTE, 0);
export const skillPointsSpent = ({ skills }: Character) => skills.reduce((total, level) => total + level, 0);

/** Vì sao chưa học hoặc nâng được chiêu này; học được thì trả về null. */
function learnRefusal(character: Character, index: number): string | null {
  const skill = CLASSES[character.classId].skills[index];
  if (!skill) return 'Chưa có chiêu này';
  if (character.level < skill.level) return `Mở ở cấp ${skill.level}`;
  if (character.skills[index] >= MAX_SKILL_LEVEL) return 'Đã viên mãn';
  if (character.skillPoints <= 0) return 'Thiếu điểm kỹ năng';
  return null;
}
export const canLearn = (character: Character, index: number) => !learnRefusal(character, index);

export function learnSkill(character: Character, index: number): boolean {
  if (!canLearn(character, index)) return false;
  character.skills[index]++;
  character.skillPoints--;
  return true;
}
