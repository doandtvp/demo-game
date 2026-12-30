/** Vẽ người bằng bút mới: áo có nếp, tóc từng lọn, mặt có hồn. Người chơi và nhân vật truyện đã vẽ lại đều qua đây. */
import { mixColor, rgb } from '../../drawing/colors';
import type { Ramp } from '../../drawing/colors';
import { curveAt, mixSpots } from '../../drawing/curves';
import type { Spot } from '../../drawing/curves';
import { lerp } from '../../drawing/math';
import type { Point } from '../../drawing/math';
import { PaintedRaster } from '../../drawing/painted-raster';
import type { Painter } from '../../drawing/painter';
import { dimTones, toneColor, tones, tonesOf } from '../../drawing/tones';
import type { Tones } from '../../drawing/tones';
import type { Pose, PoseClip } from '../pose';
import { backWeaponAngle, solveJoints } from '../skeleton';
import type { BodyLook, FullJoints } from '../skeleton';
import { simulateSoftParts } from '../soft-parts';
import type { SoftParts } from '../soft-parts';
import type { WeaponArt } from '../weapons/weapon-kit';
import { drawWeapon, WEAPON_ART } from '../weapons/weapons';
import { HeadPainter } from './head-painter';
import { YOUNG_STYLE } from './person-style';
import type { PersonScene, PersonStyle } from './person-style';

const GOLD = tones('#8a5a1c', '#d9a53a', '#ffe28a');
const JADE = tones('#1f7a5c', '#56c79a', '#c8ffe4');
const LINEN = tones('#a7a2b4', '#e4e0e6', '#ffffff');
const TASSEL = tones('#7c1c26', '#c8383c', '#ff8a70');
const WHITE = rgb('#ffffff');
const DEEP_SHADOW = rgb('#3a2c40');
/** Tay không thì coi như cầm vật dài chừng này. */
const BARE_HAND_REACH = 17;

/** Chất liệu của cả bộ đồ, tính một lần cho mọi khung hình. */
export interface Outfit {
  robe: Tones;
  robeBack: Tones;
  trim: Tones;
  trimBack: Tones;
  sash: Tones;
  skin: Tones;
  skinBack: Tones;
  hair: Tones;
  boot: Tones;
  bootBack: Tones;
  socks: Tones;
  socksBack: Tones;
  /** Bóng tâm ma: không vàng ngọc, không lót trắng. */
  gold: Tones;
  jade: Tones;
  lining: Tones;
  tassel: Tones;
}
function outfitOf({ robe, collar, sash, skin, hair, boot, glint }: BodyLook): Outfit {
  const trimRamp: Ramp = [mixColor(collar, DEEP_SHADOW, 0.5), collar, mixColor(collar, WHITE, 0.6)];
  const base = {
    robe: tonesOf(robe),
    trim: tonesOf(trimRamp),
    sash: tonesOf(sash),
    skin: tonesOf(skin),
    hair: tonesOf(hair),
    boot: tonesOf(boot),
    socks: glint ? LINEN : tonesOf(robe),
  };
  return {
    ...base,
    robeBack: dimTones(base.robe, 0.7),
    trimBack: dimTones(base.trim, 0.8),
    skinBack: dimTones(base.skin, 0.82),
    bootBack: dimTones(base.boot, 0.75),
    socksBack: dimTones(base.socks, 0.6),
    gold: glint ? GOLD : base.sash,
    jade: glint ? JADE : base.sash,
    lining: glint ? LINEN : base.trim,
    tassel: glint ? TASSEL : base.sash,
  };
}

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

/** Hoa văn mây thêu ở gấu áo, lệch theo điểm ảnh; dòng trên sáng, dòng dưới tối. */
const CLOUD_STITCHES = [
  [-1, 0],
  [0, -1],
  [1, -1],
  [2, 0],
  [1, 1],
  [-2, 1],
  [0, 1],
];

const toSpots = (points: Point[]): Spot[] => points.map(({ x, y }) => [x, y]);

/** Vẽ một người ở một thời điểm, từ lớp xa nhất tới lớp gần nhất. Thứ tự trong `paint` là thứ tự che nhau. */
class PersonPainter {
  private joints: FullJoints;
  private raster: PaintedRaster;
  private wide: number;
  private pivotY: number;
  private cos: number;
  private sin: number;
  /** Hông, tính từ gót chân, chưa xoay. */
  private hip: Spot;
  constructor(
    private painter: Painter,
    private look: BodyLook,
    private outfit: Outfit,
    private pose: Pose,
    private soft: SoftParts,
    private originX: number,
    private originY: number,
    /** Đang ở đâu trong đoạn hoạt ảnh, 0–1. */
    private progress: number,
    private style: PersonStyle,
  ) {
    const { weapon, wide = 0 } = look;
    const reach = weapon ? WEAPON_ART[weapon.kind].reach(weapon.tier) : BARE_HAND_REACH;
    this.joints = solveJoints(pose, originX, originY, reach);
    this.raster = new PaintedRaster(painter);
    this.wide = wide;
    this.pivotY = pose.y - 16.2;
    this.cos = Math.cos(pose.spin);
    this.sin = Math.sin(pose.spin);
    this.hip = [pose.x, pose.y - 12.2];
  }

  paint() {
    const { look, pose, joints, outfit, style, painter, soft, progress } = this;
    const scene: PersonScene = { painter, joints, soft, outfit, pose, progress };
    const weaponArt = look.weapon && WEAPON_ART[look.weapon.kind];
    if (weaponArt && pose.weaponShown < 0.5 && pose.sit) {
      this.drawFloatingWeapon(weaponArt.floating, -12);
      if (weaponArt.isPaired) {
        this.drawFloatingWeapon({ ...weaponArt.floating, angle: Math.PI - weaponArt.floating.angle }, 12);
      }
    }
    style.behind?.(scene);
    const head = new HeadPainter(painter, look, outfit, pose, soft, joints.head, style.head);
    head.paintLongHair();
    if (weaponArt?.isPaired && !pose.sit) {
      this.drawHeldWeapon(joints.backHand, backWeaponAngle(pose), joints.hand);
    }
    this.drawArm(joints.backShoulder, joints.backElbow, joints.backHand, true);
    if (pose.sit) {
      this.drawCrossedLegs();
    } else {
      this.drawRobeTail();
      if (style.hasLongGown) {
        this.drawGown();
      } else {
        this.drawLeg(joints.backKnee, joints.backFoot, pose.backFootY, true);
        this.drawLeg(joints.frontKnee, joints.frontFoot, pose.frontFootY, false);
        this.drawSkirt();
      }
    }
    this.drawTorso();
    this.drawCollar();
    this.drawBelt();
    if (!pose.sit && !style.isPlain) {
      this.drawPendants();
    }
    style.onBody?.(scene);
    this.drawNeck();
    head.paint();
    look.face?.(this.raster, joints, progress, pose);
    painter.endPart();
    head.paintRibbons();
    style.onHead?.(scene);
    if (look.weapon && pose.weaponShown >= 0.5) {
      this.drawHeldWeapon(joints.hand, pose.weaponAngle + pose.spin, joints.backHand);
    }
    this.drawArm(joints.frontShoulder, joints.elbow, joints.hand, false);
    style.front?.(scene);
  }

  // ---------- Đổi tọa độ ----------
  /** Điểm trên người, tính từ gót chân. */
  private at(x: number, y: number): Spot {
    const { x: px, y: py } = this.joints.at(x, y);
    return [px, py];
  }
  /** Ngược lại: từ chỗ trên hình về tọa độ người, để tính áo khi đang lộn vòng. */
  private toBody({ x, y }: Point): Spot {
    const dx = x - this.originX - this.pose.x;
    const dy = y - this.originY - this.pivotY;
    return [this.pose.x + dx * this.cos + dy * this.sin, this.pivotY - dx * this.sin + dy * this.cos];
  }
  /** Điểm trên thân: cao `height` so với hông theo sống lưng, lệch `forward` ra trước mặt. */
  private onSpine(height: number, forward: number): Spot {
    const { lean } = this.pose;
    const [hipX, hipY] = this.hip;
    return this.at(
      hipX + Math.sin(lean) * height + Math.cos(lean) * forward,
      hipY - Math.cos(lean) * height + Math.sin(lean) * forward,
    );
  }

  // ---------- Vũ khí ----------
  private drawHeldWeapon(hand: Point, angle: number, otherHand: Point) {
    const { glow, pull } = this.pose;
    drawWeapon(this.raster, this.look, hand, { angle, lift: glow, pull, otherHand });
    this.painter.endPart();
  }
  /** Ngồi thiền thì vũ khí lơ lửng sau lưng; vũ khí đôi thì mỗi bên một chiếc. */
  private drawFloatingWeapon({ height, angle }: WeaponArt['floating'], besideX: number) {
    const bob = Math.sin(this.progress * Math.PI * 2) * 1.5;
    const hand = { x: this.originX + besideX, y: this.originY - height + bob };
    drawWeapon(this.raster, this.look, hand, { angle, lift: 0, pull: 0, otherHand: hand });
    this.painter.endPart();
  }

  // ---------- Tay ----------
  private drawArm(shoulder: Point, elbow: Point, hand: Point, isBack: boolean) {
    if (this.style.hasBareArms) {
      this.drawBareArm(shoulder, elbow, hand, isBack);
    } else {
      this.drawSleeve(shoulder, elbow, hand, isBack);
    }
  }
  /** Tay trần vạm vỡ: bắp tay phình ở giữa, cổ tay quấn da, vai áo cộc. */
  private drawBareArm(shoulder: Point, elbow: Point, hand: Point, isBack: boolean) {
    const { painter, outfit } = this;
    const skin = isBack ? outfit.skinBack : outfit.skin;
    const middle = { x: lerp(shoulder.x, elbow.x, 0.5), y: lerp(shoulder.y, elbow.y, 0.5) };
    painter
      .capsule(shoulder.x, shoulder.y, 2.9, elbow.x, elbow.y, 2, skin)
      .ellipse(middle.x, middle.y, 2.8, 2.8, skin)
      .endPart();
    painter.capsule(elbow.x, elbow.y, 2.3, hand.x, hand.y, 1.5, skin).endPart(1, 1);
    const [wristX, wristY] = [lerp(elbow.x, hand.x, 0.62), lerp(elbow.y, hand.y, 0.62)];
    const cuff = isBack ? outfit.bootBack : outfit.boot;
    painter.capsule(wristX, wristY, 2, lerp(elbow.x, hand.x, 0.9), lerp(elbow.y, hand.y, 0.9), 1.8, cuff).endPart(1, 1);
    painter.ellipse(hand.x, hand.y, 1.9, 1.8, skin).endPart(1, 1);
    painter.ellipse(shoulder.x - 0.2, shoulder.y - 0.6, 3.3, 2.7, isBack ? outfit.robeBack : outfit.robe).endPart();
  }
  /** Tay áo rộng: miệng ống rủ theo trọng lực, tay nằm ngang thì rủ nhiều nhất. */
  private drawSleeve(shoulder: Point, elbow: Point, hand: Point, isBack: boolean) {
    const { painter, outfit, wide } = this;
    const robe = isBack ? outfit.robeBack : outfit.robe;
    const trim = isBack ? outfit.trimBack : outfit.trim;
    const length = Math.hypot(hand.x - elbow.x, hand.y - elbow.y) || 1;
    const alongX = (hand.x - elbow.x) / length;
    const alongY = (hand.y - elbow.y) / length;
    const cuff = { x: lerp(elbow.x, hand.x, 0.8), y: lerp(elbow.y, hand.y, 0.8) };
    // pháp tuyến phía dưới của cẳng tay
    const flip = alongX >= 0 ? 1 : -1;
    const normal: Spot = [-alongY * flip, alongX * flip];
    const droop = 2.1 + Math.abs(alongX) * 2.4;
    const fall: Spot = [normal[0] * 1.9 - alongX * 0.6, normal[1] * 1.9 + droop];
    const openingAt = (v: number): Spot => [
      cuff.x + lerp(-normal[0] * 1.7, fall[0], v),
      cuff.y + lerp(-normal[1] * 1.7, fall[1], v),
    ];
    // lòng ống tay tối, thò ra sau miệng ống
    painter.cloth(
      (u, v) => {
        const [x, y] = openingAt(v);
        return [x + alongX * u * 0.9, y + alongY * u * 0.9];
      },
      () => 0.06,
      robe,
      1,
      6,
    );
    painter.endPart(1, 0);
    this.drawHand(elbow, hand, alongX, alongY, isBack ? outfit.skinBack : outfit.skin);
    painter.capsule(shoulder.x, shoulder.y, 2.5 + wide * 0.25, elbow.x, elbow.y, 2.15 + wide * 0.1, robe);
    painter.cloth(
      (u, v) => {
        const ease = u * u * (3 - 2 * u);
        const upper: Spot = [lerp(elbow.x, cuff.x, u) - normal[0] * 2, lerp(elbow.y, cuff.y, u) - normal[1] * 2];
        const lower: Spot = [
          lerp(elbow.x + normal[0] * 2, cuff.x + fall[0], u),
          lerp(elbow.y + normal[1] * 2, cuff.y + fall[1], ease),
        ];
        return mixSpots(upper, lower, v);
      },
      (u, v) => 0.68 - v * 0.36 + Math.cos(v * 9 + u * 2.6) * 0.2 * (0.35 + u * 0.8) + (alongX > 0 ? u * 0.06 : 0),
      u => (u > 0.84 ? trim : robe),
      6,
      7,
    );
    painter.endPart();
  }
  private drawHand(elbow: Point, hand: Point, alongX: number, alongY: number, skin: Tones) {
    const { painter } = this;
    painter
      .capsule(lerp(elbow.x, hand.x, 0.7), lerp(elbow.y, hand.y, 0.7), 1.05, hand.x, hand.y, 1.3, skin)
      .capsule(hand.x, hand.y, 1.4, hand.x + alongX * 0.9, hand.y + alongY * 0.9, 1.2, skin)
      .endPart();
    const crease = toneColor(skin, 1);
    painter
      .dot(hand.x + alongX * 1.3, hand.y + alongY * 1.3 + 0.2, crease)
      .dot(hand.x + alongX * 0.6, hand.y + alongY * 0.6 + 0.9, crease);
  }

  // ---------- Chân và tà áo ----------
  private drawRobeTail() {
    const tail = toSpots(this.soft.robeTail).slice(1);
    this.painter
      .stroke(
        [this.onSpine(1, -1.6), ...tail],
        3 + this.wide * 0.3,
        2.9,
        this.outfit.robeBack,
        (t, side) => 0.42 + Math.cos(side * 5) * 0.16 - t * 0.12,
      )
      .endPart();
  }
  private drawLeg(knee: Point, foot: Point, footHeight: number, isBack: boolean) {
    const { painter, outfit, pose } = this;
    const boot = isBack ? outfit.bootBack : outfit.boot;
    const isOnGround = footHeight > -0.6;
    const toeAngle = isOnGround ? pose.spin + 0.02 : Math.atan2(foot.y - knee.y, foot.x - knee.x) - 1.5;
    const toeX = Math.cos(toeAngle);
    const toeY = Math.sin(toeAngle);
    const onShin = (t: number): Spot => [lerp(knee.x, foot.x, t), lerp(knee.y, foot.y, t)];
    painter.capsule(...onShin(0.1), 2, foot.x, foot.y, 1.6, isBack ? outfit.socksBack : outfit.socks, -0.12).endPart();
    painter
      .capsule(...onShin(0.5), 1.9, foot.x, foot.y + 0.1, 1.65, boot)
      .capsule(
        foot.x + toeX * 0.4,
        foot.y + toeY * 0.4 + 0.45,
        1.45,
        foot.x + toeX * 2.7,
        foot.y + toeY * 2.7 + 0.75,
        1.05,
        boot,
      )
      .endPart();
    // đế giày sáng màu
    const sole = toneColor(outfit.lining, isBack ? 1 : 3);
    for (let i = -2; i <= 7; i++) {
      painter.dot(foot.x + toeX * i * 0.5 - toeY * 1.7, foot.y + toeY * i * 0.5 + toeX * 1.75, sole);
    }
    // dải thêu cổ giày
    const [bandX, bandY] = onShin(0.62);
    const band = toneColor(outfit.gold, isBack ? 1 : 3);
    for (let i = -3; i <= 3; i++) {
      painter.dot(bandX + (i * (foot.y - knee.y)) / 12, bandY - (i * (foot.x - knee.x)) / 12, band);
    }
  }
  /** Tà áo phủ từ đai lưng xuống quá gối, hai mép bám theo hai chân, gấu lượn theo nếp. */
  private drawSkirt() {
    const { painter, outfit, wide } = this;
    const { joints, soft } = this;
    const [frontKnee, backKnee, frontFoot, backFoot] = [
      joints.frontKnee,
      joints.backKnee,
      joints.frontFoot,
      joints.backFoot,
    ].map(joint => this.toBody(joint));
    const legs = [
      { knee: frontKnee, hem: mixSpots(frontKnee, frontFoot, 0.66) },
      { knee: backKnee, hem: mixSpots(backKnee, backFoot, 0.66) },
    ].sort((a, b) => b.hem[0] - a.hem[0]);
    const [ahead, behind] = legs;
    const tailEnd = this.toBody(soft.robeTail[3]);
    const [hipX, hipY] = this.hip;
    const leanX = Math.sin(this.pose.lean);
    const side = 3.55 + wide * 0.4;
    const aboveGround = (x: number, y: number): Spot => [x, Math.min(y, -1.7)];
    const front: Spot[] = [
      [hipX + side + leanX, hipY - 0.6],
      [Math.max(ahead.knee[0] + 2.5, hipX + side + 0.2), ahead.knee[1]],
      aboveGround(Math.max(ahead.hem[0] + 2.7, hipX + 3.4), ahead.hem[1] + 0.6),
    ];
    const back: Spot[] = [
      [hipX - side + leanX, hipY - 0.6],
      [Math.min(behind.knee[0] - 2.6, hipX - side - 0.3), behind.knee[1]],
      aboveGround(
        Math.min(behind.hem[0] - 2.6, lerp(behind.hem[0], tailEnd[0], 0.5) - 2.2),
        Math.max(behind.hem[1] + 0.4, lerp(behind.hem[1], tailEnd[1], 0.35)),
      ),
    ];
    const spread = Math.abs(front[2][0] - back[2][0]);
    const foldAngle = (3.2 + spread * 0.06) * Math.PI * 2;
    /** Chỗ hai vạt áo chồng lên nhau. */
    const slit = 0.63;
    let knownV = -1;
    let [backX, backY, frontX, frontY] = [0, 0, 0, 0];
    painter.cloth(
      (u, v) => {
        // cả hàng dùng chung hai mép áo
        if (v !== knownV) {
          knownV = v;
          [backX, backY] = curveAt(back, v);
          [frontX, frontY] = curveAt(front, v);
        }
        const wave = v * v * (0.55 * Math.cos(u * foldAngle + 0.7) - 0.3);
        const sag = v * v * Math.sin(u * Math.PI) * 0.8;
        return this.at(lerp(backX, frontX, u), Math.min(-0.9, lerp(backY, frontY, u) + wave + sag));
      },
      (u, v) => {
        const fold = Math.cos(u * foldAngle + 0.7 + v * 0.5);
        const sharpFold = Math.sign(fold) * Math.sqrt(Math.abs(fold)) * 0.17 * (0.35 + v * 0.75);
        const crease = u > slit - 0.05 && u < slit ? 0.3 : 0;
        const underBelt = v < 0.12 ? 0.16 : 0;
        return 0.5 + sharpFold + (u - 0.45) * 0.34 - v * 0.05 - crease - underBelt;
      },
      (u, v) => (v > 0.925 || (u > slit && u < slit + 0.055) ? outfit.trim : outfit.robe),
      spread + 3,
      14,
    );
    painter.endPart();
    for (const u of [0.12, 0.35, 0.64, 0.87]) {
      const [x, y] = mixSpots(curveAt(back, 0.78), curveAt(front, 0.78), u);
      this.stitchCloud(this.at(x, y));
    }
  }
  /** Áo thụng: từ đai lưng rủ thẳng xuống đất, gấu xòe nhẹ ra sau, nếp dọc dài và đều. */
  private drawGown() {
    const { painter, outfit, soft } = this;
    const [hipX, hipY] = this.hip;
    const drift = Math.max(-5, Math.min(1, (this.toBody(soft.robeTail[3])[0] - hipX + 4) * 0.7));
    const slit = 0.66;
    // chỉ mũi giày ló ra dưới gấu
    for (const x of [-1.6, 3]) {
      painter.capsule(...this.at(hipX + x, -1.1), 1.2, ...this.at(hipX + x + 2.2, -1), 0.95, outfit.boot).endPart(1, 1);
    }
    painter.cloth(
      (u, v) => {
        const left = lerp(hipX - 3.4, hipX - 4.4 + drift, v ** 1.5);
        const right = lerp(hipX + 3.4, hipX + 3.9 + drift * 0.15, v);
        const hem = -1.2 + Math.sin(u * Math.PI) * 0.5 + (u < 0.3 ? (0.3 - u) * drift * -0.3 : 0);
        return this.at(lerp(left, right, u), Math.min(-0.5, lerp(hipY - 0.6, hem, v)));
      },
      (u, v) => {
        const fold = Math.cos(u * 21 + v * 0.9) * 0.15 * (0.4 + v * 0.7);
        const crease = u > slit - 0.04 && u < slit ? 0.26 : 0;
        return 0.54 + fold + (u - 0.45) * 0.3 - crease - (v < 0.08 ? 0.14 : 0);
      },
      (u, v) => (v > 0.94 || (u > slit && u < slit + 0.06) ? outfit.trim : outfit.robe),
      13,
      15,
    );
    painter.endPart();
    for (const u of [0.16, 0.42, 0.82]) {
      this.stitchCloud(this.at(lerp(hipX - 5 + drift * 0.8, hipX + 4.4, u), -2.6));
    }
  }
  private stitchCloud([x, y]: Spot) {
    const { painter, outfit } = this;
    const px = Math.round(x * painter.density);
    const py = Math.round(y * painter.density);
    for (const [dx, dy] of CLOUD_STITCHES) {
      painter.dotPixel(px + dx, py + dy, toneColor(outfit.trim, dy < 0 ? 4 : 2));
    }
  }
  /** Ngồi xếp bằng: áo xòe thành vòng quanh người, hai đầu gối nhô ra, mũi giày lộ một chút. */
  private drawCrossedLegs() {
    const { painter, outfit } = this;
    const { hip } = this.joints;
    const groundY = this.originY - 0.6;
    painter
      .cloth(
        (u, v) => {
          const angle = Math.PI * (1 - u);
          const reach = 11.5 * (0.45 + 0.55 * v);
          return [hip.x + Math.cos(angle) * reach, lerp(hip.y - 1, groundY, v) - Math.sin(angle) * (1 - v) * 1.2];
        },
        (u, v) => 0.36 + Math.cos(u * 30) * 0.13 * v + (u - 0.5) * 0.2,
        (_, v) => (v > 0.88 ? outfit.trimBack : outfit.robeBack),
        24,
        8,
      )
      .endPart();
    painter.capsule(hip.x - 6.4, hip.y + 2.6, 2.7, hip.x + 5, hip.y + 2, 3.1, outfit.robe).endPart();
    painter.ellipse(hip.x - 5, hip.y + 4.2, 2.2, 1.4, outfit.boot).endPart();
    painter.capsule(hip.x + 7.4, hip.y + 2.4, 2.6, hip.x - 2, hip.y + 3.4, 2.4, outfit.robe).endPart();
  }

  // ---------- Thân ----------
  private drawTorso() {
    const { painter, outfit, wide } = this;
    const widen = 1 + wide * 0.12;
    painter
      .cloth(
        (u, v) => {
          const height = -1 + v * 11.6;
          return this.onSpine(height, (u * 2 - 1) * torsoHalfWidth(height) * widen);
        },
        (u, v) => {
          const pull = Math.sin(u * 15 + v * 5) * 0.09 * (1 - Math.abs(v - 0.35));
          return 0.3 + u * 0.4 + v * 0.12 - (u < 0.15 ? 0.12 : 0) + pull;
        },
        outfit.robe,
        9 * widen,
        12,
      )
      .endPart();
  }
  /** Cổ áo chéo: da, lót trắng, rồi viền ngoài; vạt bên này đè vạt bên kia. */
  private drawCollar() {
    const { painter, outfit } = this;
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
    this.painter.cloth(
      (u, v) => {
        const [height, forward] = mixSpots(from, to, v);
        return this.onSpine(height, forward + Math.sin(v * Math.PI) * 0.5 + (u - 0.5) * width);
      },
      (u, v) => brightness + (u - 0.5) * 0.24 - v * 0.1,
      tones,
      width,
      9,
    );
  }
  private drawBelt() {
    const { painter, outfit, wide } = this;
    const half = 3.75 + wide * 0.45;
    painter
      .cloth(
        (u, v) => this.onSpine(0.2 + v * 2.5, (u * 2 - 1) * half),
        (u, v) => 0.34 + u * 0.36 + (v > 0.5 ? 0.06 : -0.04),
        (_, v) => (v < 0.16 || v > 0.86 ? outfit.gold : outfit.sash),
        half * 2.1,
        2.5,
      )
      .endPart(2, 0);
    const [x, y] = this.onSpine(1.45, 1.1);
    painter.ellipse(x, y, 1.25, 1.25, outfit.gold).endPart(1);
    painter.ellipse(x, y, 0.6, 0.6, outfit.jade, 0, 0.1).endPart(0, 0);
  }
  /** Hai đầu đai buông trước bụng và ngọc bội bên hông. */
  private drawPendants() {
    const { painter, outfit } = this;
    const sash = toSpots(this.soft.sash);
    for (const shift of [-0.9, 0.7]) {
      const path = sash.map(([x, y], i): Spot => [x + shift * (0.4 + i * 0.28), y + (shift > 0 ? 0 : i * 0.5)]);
      painter.stroke(path, 0.6, 0.85, outfit.sash, (t, side) => 0.52 + side * 0.2 - t * 0.1).endPart(1, 0);
    }
    const [swingX, jadeY] = curveAt(sash, 0.62);
    const jadeX = swingX + 2.7;
    painter.stroke([this.onSpine(0.6, 2.7), [jadeX, jadeY - 1.4]], 0.25, 0.25, outfit.tassel, () => 0.5);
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
    const { painter, outfit, joints } = this;
    const [x, y] = this.onSpine(9.6, 0.3);
    const chinX = joints.head.x - 0.6 * this.cos - 4.4 * this.sin;
    const chinY = joints.head.y - 0.6 * this.sin + 4.4 * this.cos;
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
  return (painter: Painter, frame: number) => {
    const progress = frame / clip.frameCount;
    const pose = clip.pose(progress);
    const soft = softPartsByFrame[frame];
    new PersonPainter(painter, look, outfit, pose, soft, originX, originY, progress, style).paint();
  };
}
