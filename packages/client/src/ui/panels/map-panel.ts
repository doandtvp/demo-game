import { MAP_ORDER, MAPS, MOBS, secretPropsOf } from '@ctl/shared';
import type { MapDef, MapId } from '@ctl/shared';
import { h, img } from '../dom';
import { heroPortrait, robeTierOf } from '../hero-portrait';
import { CROWDED_ISLES, MAP_POSITIONS, WORLD_MAP_SIZE, worldMapImage } from '../world-map-art';
import { Panel } from './panel';

/** Bản đồ thế giới: xem các vùng đã tới và độn thổ. */
export class MapPanel extends Panel {
  private selected: MapId | null = null;

  /** Mở ra là nhìn vào vùng đang đứng. */
  override onOpen() {
    this.selected = null;
  }

  render() {
    const { visitedMaps, map: currentMap } = this.character;
    const mapId = this.selected ?? currentMap;
    return [
      h(
        'div.column.grow',
        {},
        h(
          'div.world-map',
          {},
          img(worldMapImage(visitedMaps)),
          ...MAP_ORDER.map(id => this.renderNode(id, id === mapId)),
        ),
        this.renderFooter(mapId),
      ),
    ];
  }

  private renderNode(mapId: MapId, isSelected: boolean) {
    const [x, y] = MAP_POSITIONS[mapId]!;
    const isVisited = this.character.visitedMaps.includes(mapId);
    const crowding = CROWDED_ISLES[mapId];
    const select = (event: MouseEvent) =>
      this.onClick(() => {
        this.selected = isFromKeyboard(event) || isOnMark(event) ? mapId : nearestMap(event);
      })();
    return h(
      'button.map-node' +
        (isSelected ? '.on' : '') +
        (isVisited ? '' : '.unvisited') +
        (crowding ? `.crowded.${crowding}` : ''),
      {
        style: `left:${(x / WORLD_MAP_SIZE.width) * 100}%;top:${(y / WORLD_MAP_SIZE.height) * 100}%`,
        onclick: select,
      },
      this.renderPin(mapId, isVisited),
      h('b', {}, isVisited ? MAPS[mapId].name : '???'),
    );
  }

  private renderPin(mapId: MapId, isVisited: boolean) {
    const { character } = this;
    if (character.map === mapId) {
      const portrait = heroPortrait(character.classId, robeTierOf(character), 0);
      return h('i.player-pin', { title: 'Bạn ở đây' }, img(portrait));
    }
    const isQuestHere = isVisited && this.app.guide?.map === mapId;
    return isQuestHere ? h('i.quest-pin', { title: 'Nhiệm vụ' }, '!') : null;
  }

  private renderFooter(mapId: MapId) {
    const { visitedMaps, foundSecrets, map: currentMap } = this.character;
    const isVisited = visitedMaps.includes(mapId);
    const isHere = currentMap === mapId;
    const secrets = secretPropsOf(mapId);
    const foundCount = secrets.filter(prop => foundSecrets.includes(prop.id)).length;
    return h(
      'div.map-footer',
      {},
      h(
        'div',
        {},
        h('b', {}, isVisited ? MAPS[mapId].name : 'Chưa từng tới'),
        h('small', {}, describeDanger(MAPS[mapId], isVisited)),
      ),
      isVisited && secrets.length > 0
        ? h(
            'span.secret-count' + (foundCount === secrets.length ? '.full' : ''),
            {},
            `Cơ duyên ${foundCount}/${secrets.length}`,
          )
        : null,
      h(
        'button.btn.gold',
        { disabled: isHere || !isVisited, onclick: () => this.travelTo(mapId) },
        isHere ? 'Đang ở đây' : 'Độn thổ',
      ),
    );
  }

  private travelTo(mapId: MapId) {
    this.app.runCommand('travel', [mapId], refusal => {
      if (refusal) {
        this.app.audio.play('warn');
        this.ui.toast(refusal, 'warn');
      } else if (this.ui.activePanel === 'map') {
        this.ui.closePanel();
      }
    });
  }
}

/** Bấm Enter trên nút thì trình duyệt cũng gọi click, nhưng không có chỗ chạm. */
const isFromKeyboard = (event: MouseEvent) => event.detail === 0;

/** Bấm trúng tên hay dấu nhiệm vụ thì là chọn đúng vùng đó, dù chữ viết lấn sang chỗ khác. */
const isOnMark = ({ target }: MouseEvent) =>
  target instanceof Element && target.matches('.map-node:not(.on) > b, .quest-pin');

/** Vùng gần chỗ chạm nhất. Mấy nơi ven biển sát nhau, ô chạm đè lên nhau nên không thể tin ô nào nằm trên. */
function nearestMap({ currentTarget, clientX, clientY }: MouseEvent): MapId {
  const paper = (currentTarget as HTMLElement).parentElement!.getBoundingClientRect();
  const x = ((clientX - paper.left) / paper.width) * WORLD_MAP_SIZE.width;
  const y = ((clientY - paper.top) / paper.height) * WORLD_MAP_SIZE.height;
  const distanceTo = (id: MapId) => Math.hypot(MAP_POSITIONS[id]![0] - x, MAP_POSITIONS[id]![1] - y);
  return MAP_ORDER.reduce((nearest, id) => (distanceTo(id) < distanceTo(nearest) ? id : nearest));
}

/** Cấp quái trong vùng; vùng đã tới thì kể thêm tên từng loại. */
function describeDanger({ safe, levels, spawns }: MapDef, isVisited: boolean) {
  if (safe) return 'Vùng an toàn';
  const range = `Cấp ${levels[0]} đến ${levels[1]}`;
  if (!isVisited) return range;
  const names = new Set(spawns.filter(spawn => !spawn.questId).map(spawn => MOBS[spawn.mob].name));
  return `${range}: ${[...names].join(', ')}`;
}
