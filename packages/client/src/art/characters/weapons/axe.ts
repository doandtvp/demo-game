import { rgb } from '../../drawing/colors';
import { WHITE } from '../../drawing/palette';
import { HANDLE_WOOD, HILT_GOLD } from './weapon-kit';
import type { WeaponArt } from './weapon-kit';

/** Từ tay cầm tới giữa lưỡi rìu. */
const HEAD_AT = 15;
/** Lưỡi lớn dài thêm theo bậc. */
const bladeWidth = (tier: number) => 6.4 + Math.min(4, tier) * 0.5;

/** Đại rìu: lưỡi lớn ở phía chém tới, lưỡi nhỏ phía sau, cán dài để cầm hai tay. */
export const AXE: WeaponArt = {
  reach: () => HEAD_AT + 4,
  trailLength: 24,
  floating: { height: 22, angle: Math.PI / 2 },
  paint({ raster, look, weapon, at, lift }) {
    const { tier, blade, glow } = weapon;
    const width = bladeWidth(tier);
    raster.beginPart().capsule(...at(-8), 1, ...at(HEAD_AT + 3), 1, HANDLE_WOOD);
    raster.line(...at(-7, -0.6), ...at(HEAD_AT - 4, -0.6), rgb('#9a7248'));
    raster.dot(...at(-9), HILT_GOLD);
    // lưỡi nhỏ phía sau, từ bậc ba mới thành lưỡi thật, trước đó là chóp nhọn
    raster
      .beginPart()
      .polygon(
        tier >= 2
          ? [...at(HEAD_AT - 2, -1), ...at(HEAD_AT - 4, -5.4), ...at(HEAD_AT + 4, -5.4), ...at(HEAD_AT + 2, -1)]
          : [...at(HEAD_AT - 1.6, -1), ...at(HEAD_AT, -4.6), ...at(HEAD_AT + 1.6, -1)],
        blade,
        0.8,
      );
    // lưỡi lớn xòe hình quạt
    raster
      .beginPart()
      .polygon(
        [
          ...at(HEAD_AT - 2.4, 0.6),
          ...at(HEAD_AT - 6, width - 1.4),
          ...at(HEAD_AT - 3, width),
          ...at(HEAD_AT, width + 0.8),
          ...at(HEAD_AT + 3, width),
          ...at(HEAD_AT + 6, width - 1.4),
          ...at(HEAD_AT + 2.4, 0.6),
        ],
        blade,
        1.4,
      );
    raster
      .line(...at(HEAD_AT - 5, width - 1), ...at(HEAD_AT, width + 0.6), glow)
      .line(...at(HEAD_AT, width + 0.6), ...at(HEAD_AT + 5, width - 1), glow);
    raster.beginPart().capsule(...at(HEAD_AT - 2), 1.5, ...at(HEAD_AT + 2), 1.5, [blade[0], HILT_GOLD, HILT_GOLD]);
    if (tier === 3) {
      raster.dot(...at(HEAD_AT + 6, width - 1.4), WHITE).dot(...at(HEAD_AT - 6, width - 1.4), WHITE);
    }
    if (tier === 4) {
      for (const d of [-3, 0, 3]) {
        raster.line(...at(HEAD_AT + d, 2.4), ...at(HEAD_AT + d * 1.4, width - 2), rgb('#ffd060'));
      }
    }
    if (tier === 5) {
      raster.dot(...at(HEAD_AT), rgb('#5cf0dc'));
      for (const d of [-3, 0, 3]) {
        raster.dot(...at(HEAD_AT + d, width - 2.4), rgb('#2cb8b0'));
      }
    }
    if (lift > 0.5) {
      raster.line(...at(HEAD_AT - 6, width), ...at(HEAD_AT + 6, width), WHITE);
    }
    raster.line(...at(HEAD_AT - 5), at(HEAD_AT - 5)[0] - 1, at(HEAD_AT - 5)[1] + 4, look.sash[1]);
  },
};
