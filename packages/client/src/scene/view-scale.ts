/** Chọn độ nét của tấm vẽ và mức phóng, sao cho điểm ảnh của hình luôn vuông đều trên mọi màn hình. */
import { ART_DENSITY } from '../art/drawing/painter';

/** Màn hình nên nhìn thấy chừng này đơn vị game. */
const WANTED_VIEW = { width: 300, height: 290 };
/** Điện thoại đời nay có 3 điểm màn hình cho mỗi điểm CSS; nét hơn nữa thì mắt không thấy, chỉ tốn máy. */
const MAX_PIXEL_RATIO = 3;
/** Vẽ nét hơn màn hình rồi thu lại thì được, nhưng tấm vẽ quá to là card đồ họa yếu chạy không nổi. */
const SHARPER = 1.5;
const MAX_SHARPER_PIXELS = 3_500_000;
/** Lệch khỏi mức phóng mong muốn hơn chừng này là nhân vật to hay nhỏ thấy rõ. */
const TOLERANCE = 0.15;

const wantedZoom = (width: number, height: number) => Math.min(height / WANTED_VIEW.height, width / WANTED_VIEW.width);

/** Số điểm của tấm vẽ cho một đơn vị game. Phải chia hết cho độ nét của hình, nếu không hạt to hạt nhỏ. */
export const zoomFor = (width: number, height: number) =>
  Math.max(1, Math.round(wantedZoom(width, height) / ART_DENSITY)) * ART_DENSITY;

/** Bao nhiêu điểm của tấm vẽ cho một điểm CSS. */
export function pixelRatioFor(cssWidth: number, cssHeight: number, deviceRatio: number) {
  const usual = Math.min(MAX_PIXEL_RATIO, deviceRatio);
  const isOff = (ratio: number) => {
    const [width, height] = [cssWidth * ratio, cssHeight * ratio];
    return Math.abs(zoomFor(width, height) / wantedZoom(width, height) - 1) > TOLERANCE;
  };
  const sharper = usual * SHARPER;
  const isAffordable = cssWidth * cssHeight * sharper * sharper <= MAX_SHARPER_PIXELS;
  return isOff(usual) && isAffordable && !isOff(sharper) ? sharper : usual;
}
