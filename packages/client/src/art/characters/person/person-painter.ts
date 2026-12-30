/** Vẽ người bằng bút mới: áo có nếp, tóc từng lọn, mặt có hồn. Người chơi và nhân vật truyện đã vẽ lại đều qua đây. */
import { curveAt, mixSpots } from '../../drawing/curves';
import type { Spot } from '../../drawing/curves';
import { lerp } from '../../drawing/math';
import type { Point } from '../../drawing/math';
import { PaintedRaster } from '../../drawing/painted-raster';
import type { Painter } from '../../drawing/painter';
import type { Tones } from '../../drawing/tones';
import type { PoseClip } from '../pose';
import { backWeaponAngle } from '../skeleton';
import type { BodyLook } from '../skeleton';
import { simulateSoftParts } from '../soft-parts';
import type { WeaponArt } from '../weapons/weapon-kit';
import { drawWeapon, WEAPON_ART } from '../weapons/weapons';
import { drawArm } from './arms';
import { HeadPainter } from './head-painter';
import { drawLowerBody } from './lower-body';
import { outfitOf } from './outfit';
import { PersonFrame } from './person-frame';
import { YOUNG_STYLE } from './person-style';
import type { PersonStyle } from './person-style';

/** Tay không thì coi như cầm vật dài chừng này. */
const BARE_HAND_REACH = 17;

/** Bề ngang nửa thân theo chiều cao tính từ hông. */
const TORSO_WIDTHS: Spot[] = [
  [-1.2, 3.9],
  [1.6, 3.35],
  [4.6, 3.8],
  [7.6, 4.3],
  [9.4, 3.4],
  [10.8, 1.9],
];
function torsoHalfWidth(height: number) {
  for (let i = 1; i < TORSO_WIDTHS.length; i++) {
    const [top, width] = TORSO_WIDTHS[i];
    const [bottom, lastWidth] = TORSO_WIDTHS[i - 1];
    if (height <= top) return lerp(lastWidth, width, (height - bottom) / (top - bottom));
  }
  return TORSO_WIDTHS[TORSO_WIDTHS.length - 1][1];
}

/** Ngực trần: rãnh giữa ngực, bờ ngực dưới, múi bụng. */
function muscleShade(u: number, v: number) {
  const isMiddle = Math.abs(u - 0.62) < 0.045;
  if (v > 0.52) return isMiddle ? -0.24 : v < 0.6 ? -0.22 : 0.08;
  return (isMiddle ? -0.2 : 0) + (Math.abs(((v * 6.4) % 1) - 0.5) > 0.4 ? -0.14 : 0.04);
}

const toSpots = (points: Point[]): Spot[] => points.map(({ x, y }) => [x, y]);

/** Vẽ một người ở một thời điểm, từ lớp xa nhất tới lớp gần nhất. Thứ tự trong `paint` là thứ tự che nhau. */
class PersonPainter {
  private raster: PaintedRaster;
  constructor(private frame: PersonFrame) {
    this.raster = new PaintedRaster(frame.painter);
  }

  paint() {
    const { frame } = this;
    const { look, pose, joints, outfit, style, painter, soft } = frame;
    const weaponArt = look.weapon && WEAPON_ART[look.weapon.kind];
    if (weaponArt && pose.weaponShown < 0.5 && pose.sit) {
      this.drawFloatingWeapon(weaponArt.floating, -12);
      if (weaponArt.isPaired) {
        this.drawFloatingWeapon({ ...weaponArt.floating, angle: Math.PI - weaponArt.floating.angle }, 12);
      }
    }
    style.behind?.(frame);
    const head = new HeadPainter(painter, look, outfit, pose, soft, joints.head, style.head);
    head.paintLongHair();
    if (weaponArt?.isPaired && !pose.sit) {
      this.drawHeldWeapon(joints.backHand, backWeaponAngle(pose), joints.hand);
    }
    drawArm(frame, true);
    drawLowerBody(frame);
    this.drawTorso();
    if (!style.hasBareChest) {
      this.drawCollar();
    }
    this.drawBelt();
    if (!pose.sit && !style.isPlain) {
      this.drawPendants();
    }
    style.onBody?.(frame);
    this.drawNeck();
    head.paint();
    look.face?.(this.raster, joints, frame.progress, pose);
    painter.endPart();
    head.paintRibbons();
    style.overHead?.(frame);
    if (look.weapon && pose.weaponShown >= 0.5) {
      this.drawHeldWeapon(joints.hand, pose.weaponAngle + pose.spin, joints.backHand);
    }
    drawArm(frame, false);
    style.front?.(frame);
  }

  // ---------- Vũ khí ----------
  private drawHeldWeapon(hand: Point, angle: number, otherHand: Point) {
    const { look, pose, painter, progress } = this.frame;
    const { glow, pull } = pose;
    drawWeapon(painter, look, hand, { angle, lift: glow, pull, otherHand, progress });
    painter.endPart();
  }
  /** Ngồi thiền thì vũ khí lơ lửng sau lưng; vũ khí đôi thì mỗi bên một chiếc. */
  private drawFloatingWeapon({ height, angle }: WeaponArt['floating'], besideX: number) {
    const { look, painter, progress, originX, originY } = this.frame;
    const bob = Math.sin(progress * Math.PI * 2) * 1.5;
    const hand = { x: originX + besideX, y: originY - height + bob };
    drawWeapon(painter, look, hand, { angle, lift: 0, pull: 0, otherHand: hand, progress });
    painter.endPart();
  }

  // ---------- Thân ----------
  private drawTorso() {
    const { painter, outfit, wide, style } = this.frame;
    const isBare = style.hasBareChest;
    const widen = 1 + wide * 0.12;
    painter
      .cloth(
        (u, v) => {
          const height = -1 + v * 11.6;
          return this.frame.onSpine(height, (u * 2 - 1) * torsoHalfWidth(height) * widen);
        },
        (u, v) => {
          const base = 0.3 + u * 0.4 + v * 0.12 - (u < 0.15 ? 0.12 : 0);
          return base + (isBare ? muscleShade(u, v) : Math.sin(u * 15 + v * 5) * 0.09 * (1 - Math.abs(v - 0.35)));
        },
        isBare ? outfit.skin : outfit.robe,
        9 * widen,
        12,
      )
      .endPart();
  }
  /** Cổ áo chéo: da, lót trắng, rồi viền ngoài; vạt bên này đè vạt bên kia. */
  private drawCollar() {
    const { painter, outfit } = this.frame;
    painter.endPart(1, 0);
    this.drawBand([10.7, 0.9], [6.8, 1.5], 2.2, outfit.skin, 0.5);
    this.drawBand([10.6, -0.5], [6.2, 2.3], 1, outfit.lining, 0.72);
    this.drawBand([10.6, 2.3], [2.4, -0.9], 1, outfit.lining, 0.85);
    painter.endPart(1, 0);
    this.drawBand([10.4, 3], [2.2, 0.1], 1.25, outfit.trim, 0.66);
    this.drawBand([10.2, -1.5], [6.4, 1.2], 0.9, outfit.trim, 0.5);
    painter.endPart(1, 0);
  }
  /** Dải vải chạy trên ngực; mỗi đầu là [cao so với hông, lệch ra trước]. */
  private drawBand(from: Spot, to: Spot, width: number, tones: Tones, brightness: number) {
    this.frame.painter.cloth(
      (u, v) => {
        const [height, forward] = mixSpots(from, to, v);
        return this.frame.onSpine(height, forward + Math.sin(v * Math.PI) * 0.5 + (u - 0.5) * width);
      },
      (u, v) => brightness + (u - 0.5) * 0.24 - v * 0.1,
      tones,
      width,
      9,
    );
  }
  private drawBelt() {
    const { painter, outfit, wide } = this.frame;
    const half = 3.75 + wide * 0.45;
    painter
      .cloth(
        (u, v) => this.frame.onSpine(0.2 + v * 2.5, (u * 2 - 1) * half),
        (u, v) => 0.34 + u * 0.36 + (v > 0.5 ? 0.06 : -0.04),
        (_, v) => (v < 0.16 || v > 0.86 ? outfit.gold : outfit.sash),
        half * 2.1,
        2.5,
      )
      .endPart(2, 0);
    const [x, y] = this.frame.onSpine(1.45, 1.1);
    painter.ellipse(x, y, 1.25, 1.25, outfit.gold).endPart(1);
    painter.ellipse(x, y, 0.6, 0.6, outfit.jade, 0, 0.1).endPart(0, 0);
  }
  /** Hai đầu đai buông trước bụng và ngọc bội bên hông. */
  private drawPendants() {
    const { painter, outfit } = this.frame;
    const sash = toSpots(this.frame.soft.sash);
    for (const shift of [-0.9, 0.7]) {
      const path = sash.map(([x, y], i): Spot => [x + shift * (0.4 + i * 0.28), y + (shift > 0 ? 0 : i * 0.5)]);
      painter.stroke(path, 0.6, 0.85, outfit.sash, (t, side) => 0.52 + side * 0.2 - t * 0.1).endPart(1, 0);
    }
    const [swingX, jadeY] = curveAt(sash, 0.62);
    const jadeX = swingX + 2.7;
    painter.stroke([this.frame.onSpine(0.6, 2.7), [jadeX, jadeY - 1.4]], 0.25, 0.25, outfit.tassel, () => 0.5);
    painter.ellipse(jadeX, jadeY - 0.6, 1, 1.05, outfit.jade).endPart(1);
    painter
      .stroke(
        [
          [jadeX, jadeY + 0.6],
          [jadeX - 0.2, jadeY + 3],
        ],
        0.35,
        0.55,
        outfit.tassel,
        t => 0.62 - t * 0.2,
      )
      .endPart(1, 0);
  }
  private drawNeck() {
    const { painter, outfit, joints, cos, sin } = this.frame;
    const [x, y] = this.frame.onSpine(9.6, 0.3);
    const chinX = joints.head.x - 0.6 * cos - 4.4 * sin;
    const chinY = joints.head.y - 0.6 * sin + 4.4 * cos;
    painter.capsule(x, y, 1.6, chinX, chinY, 1.7, outfit.skin, -0.24).endPart(1, 0);
  }
}

/** Vẽ cả đoạn: trả về hàm vẽ khung thứ i. */
export function personClipPainter(
  clip: PoseClip,
  look: BodyLook,
  originX: number,
  originY: number,
  style: PersonStyle = YOUNG_STYLE,
) {
  const softPartsByFrame = simulateSoftParts(clip, originX, originY);
  const outfit = outfitOf(look);
  const weaponReach = look.weapon ? WEAPON_ART[look.weapon.kind].reach(look.weapon.tier) : BARE_HAND_REACH;
  return (painter: Painter, frame: number) => {
    const progress = frame / clip.frameCount;
    const pose = clip.pose(progress);
    const soft = softPartsByFrame[frame];
    const source = { painter, look, outfit, style, pose, soft, originX, originY, weaponReach, progress };
    new PersonPainter(new PersonFrame(source)).paint();
  };
}
