/** Bản đồ nào đã vẽ theo cách mới. Chưa có ở đây thì dùng cảnh cũ trong art/environment. */
import type { MapId } from '@ctl/shared';
import type { Landscape } from './landscape';
import { thanhVan } from './maps/thanh-van';

export const MAP_LANDSCAPES: Partial<Record<MapId, Landscape>> = {
  thanh_van: thanhVan,
};
