/** Danh sách chọn nhân vật, chung cho chơi mạng và chơi một mình. */
import { MAX_CHARACTERS } from '@ctl/shared';
import type { CharacterSummary } from '@ctl/shared';
import { animatedHero } from '../animated-hero';
import { h, img } from '../dom';
import type { Child } from '../dom';
import { menuIcon } from '../ui-icons';
import { singleFlight } from './single-flight';

interface RosterActions {
  onPlay: (character: CharacterSummary) => Promise<void> | void;
  onRemove: (character: CharacterSummary) => Promise<void> | void;
  onCreate: () => void;
  /** Lời hỏi trước khi xóa. */
  removalWarning?: (character: CharacterSummary) => string;
}
const warnForever = ({ name, level }: CharacterSummary) => `Xóa vĩnh viễn nhân vật ${name}, cấp ${level}?`;

export function renderRoster(
  characters: CharacterSummary[],
  { onPlay, onRemove, onCreate, removalWarning = warnForever }: RosterActions,
): Child[] {
  const problem = h('p.form-error', { role: 'alert' });
  const roster = h('div.roster');
  const play = singleFlight(problem, async (character: CharacterSummary) => {
    roster.classList.add('busy');
    try {
      await onPlay(character);
    } finally {
      roster.classList.remove('busy');
    }
  });
  const remove = singleFlight(problem, async (character: CharacterSummary) => {
    if (confirm(removalWarning(character))) {
      await onRemove(character);
    }
  });
  roster.append(...characters.map(character => renderHero(character, play, remove)));
  if (characters.length < MAX_CHARACTERS) {
    roster.append(h('button.roster-hero.create-new', { onclick: onCreate }, h('i', {}, '+'), 'Tạo nhân vật'));
  }
  return [roster, problem];
}

function renderHero(
  character: CharacterSummary,
  onPlay: (character: CharacterSummary) => unknown,
  onRemove: (character: CharacterSummary) => unknown,
) {
  const { name, classId, robeTier, weaponTier, realm } = character;
  return h(
    'div.roster-hero',
    {},
    h(
      'button.pick-btn',
      { onclick: () => void onPlay(character) },
      animatedHero(classId, robeTier, weaponTier),
      h('b', {}, name),
      h('small', {}, realm),
    ),
    h(
      'button.icon-btn.delete-btn',
      { onclick: () => void onRemove(character), 'aria-label': `Xóa ${name}`, title: 'Xóa nhân vật' },
      img(menuIcon('close')),
    ),
  );
}
