/** Cánh bướm đêm: Dạ Quang Điệp và Điệp Hậu cùng một họ nên dùng chung. */
import type { Ramp } from '../drawing/colors';
import type { Raster } from '../drawing/raster';

export interface WingLook {
  fore: Ramp;
  hind: Ramp;
  spot: Ramp;
  /** Viền và gân cánh phát sáng. */
  vein: number;
}

/** Cánh gần như khép vào thân vẫn phải còn một dải mỏng, không thì chớp mất giữa hai nhịp vỗ. */
const MIN_OPEN = 0.16;

/**
 * Một bên cánh gồm cánh trước và cánh sau. `open`: 1 là giơ thẳng lên, -1 là quạt xuống hết.
 * `tatter`: 0 là lành, 1 là cháy sém, mép cánh rách.
 */
export function drawMothWing(
  raster: Raster,
  x: number,
  y: number,
  open: number,
  size: number,
  { fore, hind, spot, vein }: WingLook,
  tatter = 0,
) {
  const lift = (Math.abs(open) < MIN_OPEN ? MIN_OPEN * (open < 0 ? -1 : 1) : open) * size;
  const at = (across: number, up: number): [number, number] => [x + across * size, y - up * lift];
  const bite = tatter * 0.16;
  raster
    .beginPart()
    .polygon(
      [
        ...at(-0.06, -0.1),
        ...at(-0.42, 0.32),
        ...at(-0.86, 0.4 - bite),
        ...at(-1 + bite, 0.08),
        ...at(-0.94, -0.3),
        ...at(-0.66, -0.36 + bite),
        ...at(-0.3, -0.24),
      ],
      hind,
      size * 0.08,
    );
  raster.line(...at(-0.1, -0.04), ...at(-0.9 + bite, -0.12), vein);
  raster
    .beginPart()
    .polygon(
      [
        ...at(0.16, 0),
        ...at(0.3, 0.62),
        ...at(0.2, 1 - bite),
        ...at(-0.12, 1.04 - bite * 2),
        ...at(-0.56, 0.82),
        ...at(-0.7 + bite * 2, 0.5),
        ...at(-0.34, 0.16),
      ],
      fore,
      size * 0.09,
    );
  for (const [across, up] of [
    [0.16, 0.92],
    [-0.14, 0.94],
    [-0.5, 0.74],
  ]) {
    raster.line(...at(0.04, 0.08), ...at(across, up - bite), vein);
  }
  // đốm mắt cú trên cánh trước
  const [spotX, spotY] = at(-0.16, 0.62);
  const spotHeight = Math.max(0.8, Math.abs(lift) * 0.15);
  raster.beginPart().ellipse(spotX, spotY, size * 0.15, spotHeight, spot);
  raster.ellipse(spotX, spotY, size * 0.06, spotHeight * 0.45, [fore[0], fore[0], fore[0]]);
}

/** Râu lông vũ, cong về phía trước. */
export function drawFeelers(raster: Raster, x: number, y: number, size: number, droop: number, color: number) {
  for (const spread of [0, 0.28]) {
    const tipX = x + size * (1 - spread * 0.6);
    const tipY = y - size * (0.86 + spread) + droop * size * 1.3;
    const midX = x + size * 0.36;
    const midY = y - size * (0.7 + spread * 0.7) + droop * size * 0.5;
    raster.line(x, y, midX, midY, color).line(midX, midY, tipX, tipY, color);
    for (const along of [0.25, 0.55, 0.85]) {
      const barbX = midX + (tipX - midX) * along;
      const barbY = midY + (tipY - midY) * along;
      raster.line(barbX, barbY, barbX - size * 0.1, barbY - size * 0.18, color);
    }
  }
}
