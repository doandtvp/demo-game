/** Bảng màu dùng chung cho hiệu ứng. */
export const ICE = 0xa8e4ff;
export const GOLD = 0xffd870;
export const SKY = 0x7fd4ff;
export const VIOLET = 0xc79bff;
export const WIND = 0x8ef0c8;
export const EMBER = 0xff9a50;
export const BLOOD = 0xff4058;
export const TEAL = 0x7ff0e4;
export const AMBER = 0xffa860;
export const LEAF = 0xa8f08a;
export const ROSE = 0xff9fc6;
export const SHADE = 0xb48cff;
/** Theo vòng tương sinh như trong luật chơi: Kim, Thủy, Mộc, Hỏa, Thổ. */
export const ELEMENT_COLORS = [GOLD, ICE, LEAF, 0xff8a40, AMBER];

/** '#ffd870' → 0xffd870 */
export const parseHexColor = (hex: string) => parseInt(hex.slice(1), 16);
