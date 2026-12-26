/**
 * In một bản đồ ra chữ để xem địa hình và chỗ quái đứng.
 * # đất, = bục, chữ thường là ổ quái, L thủ lĩnh, @ cổng, ! đồ vật, ? sàn mà nhảy hai lần vẫn không tới được.
 * Ví dụ: view/map-text truc_lam
 */
import { buildNavGraph, isMapId, isStandable, MAPS, reachableNodes, tileAt } from '@ctl/shared';

/** Theo mã ô: trống, đặc, bục. */
const TILE_LETTERS = ' #=';

export default function viewMapText(mapId = 'linh_dien') {
  if (!isMapId(mapId)) throw new Error(`Không có bản đồ "${mapId}". Các bản đồ: ${Object.keys(MAPS).join(', ')}`);
  const { name, tiles, entrance, spawns, props, portals } = MAPS[mapId];
  const { w: width, h: height } = tiles;
  const reachable = reachableNodes(buildNavGraph(tiles, true), entrance.y * width + entrance.x);
  const rows = Array.from({ length: height }, (_row, y) =>
    Array.from({ length: width }, (_cell, x) =>
      isStandable(tiles, x, y) && !reachable.has(y * width + x) ? '?' : TILE_LETTERS[tileAt(tiles, x, y)],
    ),
  );
  for (const { x0, x1, y, mob, leader } of spawns) {
    rows[y - 1].fill(leader ? 'L' : mob[0], x0, x1 + 1);
  }
  for (const { x, y } of props) {
    rows[y - 1][x] = '!';
  }
  for (const { x, y } of portals) {
    rows[y - 1][x] = '@';
  }
  const mobCount = spawns.reduce((sum, spawn) => sum + spawn.count, 0);
  console.log(`${name}: ${width}×${height}, ${mobCount} quái, một con mỗi ${(width / mobCount).toFixed(1)} ô`);
  const ruler = Array.from({ length: width }, (_cell, x) => (x % 10 ? ' ' : String(Math.floor(x / 10) % 10)));
  console.log('   ' + ruler.join(''));
  for (const [y, row] of rows.entries()) {
    console.log(`${String(y).padStart(2)} ${row.join('').trimEnd()}`);
  }
}
