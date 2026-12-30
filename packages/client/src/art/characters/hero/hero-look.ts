/** Áo và vũ khí nhân vật theo từng bậc trang bị. */
import type { ClassId } from '@ctl/shared';
import { darkenRamp, flatRamp, ramp, rgb } from '../../drawing/colors';
import type { Ramp } from '../../drawing/colors';
import type { BodyLook, WeaponKind } from '../skeleton';

export interface HeroLook {
  classId: ClassId;
  robe: number;
  weapon: number;
  shadow?: boolean;
}

/** Phần riêng của mỗi phái trong ngoại hình. */
interface ClassLook {
  weapon: WeaponKind;
  /** Áo theo từng bậc trang bị. */
  robes: Ramp[];
  sash: Ramp;
  /** Màu viền cổ của bộ áo trắng Lưu Vân. */
  whiteRobeCollar: string;
  /** Người to ngang thêm bao nhiêu. */
  wide?: number;
  /** Khăn che nửa mặt, màu thắt lưng của phái; áo cao cấp thì theo màu áo. */
  isMasked?: true;
  /** Vệt sáng khi vung vũ khí, [màu đậm, màu nhạt]: đòn thường, và đòn mạnh hay chiêu thức. Cung thì không có. */
  trail?: { light: [string, string]; strong: [string, string] };
}

export const CLASS_LOOKS: Record<ClassId, ClassLook> = {
  kiem: {
    weapon: 'sword',
    robes: [
      ramp('#53637d', '#7d8fa8', '#aebdd0'),
      ramp('#2f6e60', '#4aa088', '#92d8ba'),
      ramp('#2f3a62', '#4c5c8e', '#8c9fdc'),
      ramp('#a3b8da', '#e6edf8', '#ffffff'),
      ramp('#7c2424', '#c0402e', '#f4865a'),
      ramp('#143c4c', '#23707c', '#7ce0d4'),
      ramp('#2a2a6c', '#4a4cac', '#b0b0ff'),
      ramp('#2c7088', '#74ccd4', '#f0fffa'),
    ],
    sash: ramp('#8f2f2c', '#cf4a40', '#f0806c'),
    whiteRobeCollar: '#5d86c8',
    trail: { light: ['#4ab0ff', '#c8f0ff'], strong: ['#2f7ce0', '#e4f8ff'] },
  },
  phap: {
    weapon: 'staff',
    robes: [
      ramp('#6e5669', '#9a7f92', '#c8aec0'),
      ramp('#48693c', '#6f9e58', '#b0d890'),
      ramp('#452f62', '#6c4b90', '#ab88d8'),
      ramp('#bca0e0', '#efe5fa', '#ffffff'),
      ramp('#7a2438', '#b83c4c', '#f49a7c'),
      ramp('#1c3560', '#345c9c', '#9cd0f4'),
      ramp('#40246c', '#7044b0', '#d4b0ff'),
      ramp('#6c74b0', '#b8c4ec', '#ffffff'),
    ],
    sash: ramp('#a87c2c', '#e4b850', '#ffe08c'),
    whiteRobeCollar: '#9468c8',
    trail: { light: ['#9a5aff', '#e8d0ff'], strong: ['#9a5aff', '#e8d0ff'] },
  },
  the: {
    weapon: 'axe',
    robes: [
      ramp('#6b5140', '#94755a', '#c4a380'),
      ramp('#56642c', '#829646', '#c0d080'),
      ramp('#3c3a58', '#5e5a80', '#9c98c0'),
      ramp('#ccb096', '#f4ebde', '#ffffff'),
      ramp('#6c1f1c', '#a83426', '#f08048'),
      ramp('#1c3a3c', '#2f6a68', '#8ed8c0'),
      ramp('#26284c', '#44487c', '#a4a8e0'),
      ramp('#7c5424', '#c89444', '#ffe8a0'),
    ],
    sash: ramp('#8a4a1c', '#d8823a', '#ffbe78'),
    whiteRobeCollar: '#c07840',
    wide: 1.6,
    trail: { light: ['#ff8a3a', '#ffe0b0'], strong: ['#ff5a2a', '#ffd08a'] },
  },
  cung: {
    weapon: 'bow',
    robes: [
      ramp('#566246', '#7f8e68', '#b4c298'),
      ramp('#2c6a48', '#46966a', '#94d8a4'),
      ramp('#2e4a5a', '#4a7088', '#90bcd0'),
      ramp('#a8ccb0', '#e8f6ec', '#ffffff'),
      ramp('#74301c', '#b4562c', '#f4a060'),
      ramp('#164a40', '#28806a', '#88e8c0'),
      ramp('#1c3c70', '#3468b0', '#a0d0ff'),
      ramp('#2c8074', '#78d0b4', '#f4ffec'),
    ],
    sash: ramp('#2c5a80', '#4a90c0', '#a0d8f4'),
    whiteRobeCollar: '#4a9c68',
  },
  cam: {
    weapon: 'zither',
    robes: [
      ramp('#7a5664', '#a87c8c', '#dcb0bc'),
      ramp('#4a7468', '#78ac98', '#c0e8d4'),
      ramp('#3c3058', '#5e4c84', '#a890d0'),
      ramp('#e0b0c8', '#fbe8f0', '#ffffff'),
      ramp('#84283c', '#c44458', '#ffa090'),
      ramp('#2c3c70', '#4c68a8', '#b0d4f8'),
      ramp('#582c78', '#9450b8', '#f0b8ff'),
      ramp('#b8607c', '#f8b0b8', '#fff8ec'),
    ],
    sash: ramp('#a83c6c', '#f078a4', '#ffc0d8'),
    whiteRobeCollar: '#e070a0',
  },
  anh: {
    weapon: 'crescents',
    robes: [
      ramp('#3e3a4c', '#5e5872', '#8e88a8'),
      ramp('#24443e', '#3c6a60', '#84b8a6'),
      ramp('#241e3c', '#40365e', '#7e6eb0'),
      ramp('#aaa4cc', '#e8e4f8', '#ffffff'),
      ramp('#4e1830', '#8a2c4a', '#e07c94'),
      ramp('#1a2044', '#38407c', '#98a4f0'),
      ramp('#1c1440', '#382c78', '#9c8cf0'),
      ramp('#0c2c3c', '#1c5868', '#74d8d0'),
    ],
    sash: ramp('#50308c', '#8a5cd8', '#c8a4ff'),
    whiteRobeCollar: '#7c58c4',
    isMasked: true,
    trail: { light: ['#7a4cf0', '#d8c4ff'], strong: ['#b03cf0', '#f0d4ff'] },
  },
};

const BLADES = [
  ramp('#8a663e', '#bd9462', '#e2bd88'),
  ramp('#5fae74', '#9fe0a8', '#e0ffe0'),
  ramp('#5a6cb0', '#8fa4e6', '#d4dcff'),
  ramp('#a4c8ec', '#e4f4ff', '#ffffff'),
  ramp('#c0401c', '#ff9040', '#ffe08c'),
  ramp('#2c9c98', '#90f0e0', '#f0fffc'),
  ramp('#3c3ca4', '#8c90ff', '#f0ecff'),
  ramp('#a8701c', '#ffd058', '#fffbe0'),
];

const BLADE_GLOW = ['#f0d0a0', '#e8ffe8', '#e0e6ff', '#ffffff', '#fff0b0', '#ffffff', '#fff0a0', '#c8fff8'];

/** Từ Hồng Phong trở lên áo có thắt lưng và viền cổ riêng, phái nào mặc cũng vậy. */
const ROBE_SASHES: Partial<Record<number, Ramp>> = {
  4: ramp('#a87420', '#f0b840', '#fff0a8'),
  5: ramp('#8894a8', '#d4deea', '#ffffff'),
  6: ramp('#a8842c', '#ffe07c', '#fffce0'),
  7: ramp('#a82c3c', '#f0605c', '#ffc0a0'),
};
const ROBE_COLLARS: Partial<Record<number, string>> = { 4: '#ffd070', 5: '#c8fff0', 6: '#ffe9a0', 7: '#ffd45c' };
const PLAIN_COLLAR = '#f2ead8';
const WHITE_ROBE = 3;

/** Khăn quấn cổ kéo lên che từ mũi xuống cằm. */
const drawMask =
  (cloth: Ramp): NonNullable<BodyLook['face']> =>
  (raster, { head, rot }) => {
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    const at = (x: number, y: number): [number, number] => [head.x + x * cos - y * sin, head.y + x * sin + y * cos];
    raster
      .beginPart()
      .capsule(...at(-3.6, 6.2), 1.7, ...at(2.6, 6.6), 1.6, cloth)
      .polygon([...at(-2.4, 2.6), ...at(5.8, 1.9), ...at(5.6, 4), ...at(3.4, 6), ...at(-1.4, 6)], cloth, 0.8);
  };

export function bodyLookOf(look: HeroLook, armed = true): BodyLook {
  const classLook = CLASS_LOOKS[look.classId];
  const weapon = {
    kind: classLook.weapon,
    tier: look.weapon,
    blade: BLADES[look.weapon],
    glow: rgb(BLADE_GLOW[look.weapon]),
  };
  if (look.shadow) {
    return {
      robe: ramp('#25101a', '#4a1a2c', '#8a2c46'),
      pants: flatRamp('#1c0a12'),
      skin: ramp('#3a1a29', '#51283a', '#6b3a4e'),
      hair: ramp('#0c0408', '#1c0a12', '#3a1522'),
      sash: ramp('#a81c34', '#ff3d5a', '#ff8a9a'),
      boot: flatRamp('#14080e'),
      collar: rgb('#ff3d5a'),
      eye: rgb('#ff6a7e'),
      glint: false,
      wide: classLook.wide,
      weapon: { ...weapon, blade: ramp('#a81c34', '#ff3d5a', '#ffb0ba'), glow: rgb('#ffd0d6') },
    };
  }
  const robe = classLook.robes[look.robe];
  return {
    robe,
    pants: ramp('#3c3548', '#554c66', '#6e6482'),
    skin: ramp('#dba583', '#f8d8b8', '#ffe9d2'),
    hair: ramp('#1a1522', '#2f2638', '#5a4a70'),
    sash: ROBE_SASHES[look.robe] ?? classLook.sash,
    boot: ramp('#241c2a', '#3f3345', '#5c4d64'),
    collar: rgb(look.robe === WHITE_ROBE ? classLook.whiteRobeCollar : (ROBE_COLLARS[look.robe] ?? PLAIN_COLLAR)),
    eye: rgb('#231a2c'),
    glint: true,
    wide: classLook.wide,
    weapon: armed ? weapon : undefined,
    face: classLook.isMasked && drawMask(ROBE_SASHES[look.robe] ? darkenRamp(robe, 0.8) : classLook.sash),
  };
}
