/** Áo của sáu phái. Mỗi phái một file, bốn kiểu cắt; màu theo từng bậc nằm ở hero-look.ts. */
import type { ClassId } from '@ctl/shared';
import type { PersonStyle } from '../../person/person-style';
import { anhOutfit } from './anh';
import { camOutfit } from './cam';
import { cungOutfit } from './cung';
import { kiemOutfit } from './kiem';
import type { Cut, OutfitMaker } from './outfit-kit';
import { phapOutfit } from './phap';
import { theOutfit } from './the';

const OUTFITS: Record<ClassId, OutfitMaker> = {
  kiem: kiemOutfit,
  phap: phapOutfit,
  the: theOutfit,
  cung: cungOutfit,
  cam: camOutfit,
  anh: anhOutfit,
};

const known = new Map<string, PersonStyle>();
/** Kiểu áo của một phái ở một bậc: cứ hai bậc đổi một kiểu cắt. */
export function outfitStyle(classId: ClassId, tier: number): PersonStyle {
  const cut = (tier >> 1) as Cut;
  const key = `${classId}:${cut}`;
  let style = known.get(key);
  if (!style) {
    style = OUTFITS[classId](cut);
    known.set(key, style);
  }
  return style;
}
