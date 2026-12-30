import { darkenRamp, mixColor, rgb } from '../drawing/colors';
import type { Ramp } from '../drawing/colors';
import { lerp } from '../drawing/math';
import type { Point } from '../drawing/math';
import { WHITE } from '../drawing/palette';
import type { PaintedRaster } from '../drawing/painted-raster';
import type { Pose, PoseClip } from './pose';
import { backWeaponAngle, solveJoints } from './skeleton';
import type { BodyLook, FullJoints } from './skeleton';
import { simulateSoftParts } from './soft-parts';
import type { SoftParts } from './soft-parts';
import type { WeaponArt } from './weapons/weapon-kit';
import { drawWeapon, WEAPON_ART } from './weapons/weapons';

/** Tay không thì coi như cầm vật dài chừng này. */
const BARE_HAND_REACH = 17;
const BLUSH = rgb('#f08070');
const LIPS = rgb('#c0685c');
const BUCKLE_GOLD = rgb('#e8bc54');

/**
 * Vẽ một người ở một thời điểm, từ lớp xa nhất tới lớp gần nhất.
 * Thứ tự các bước trong `paint` chính là thứ tự che nhau, đừng đổi chỗ.
 */
class BodyPainter {
  private joints: FullJoints;
  private extraWidth: number;
  private darkRobe: Ramp;
  private cos: number;
  private sin: number;
  private neck: Point;
  constructor(
    private raster: PaintedRaster,
    private look: BodyLook,
    private pose: Pose,
    private soft: SoftParts,
    private originX: number,
    private originY: number,
    /** Đang ở đâu trong đoạn hoạt ảnh, 0–1. */
    private progress: number,
  ) {
    const { weapon, robe, wide = 0 } = look;
    const reach = weapon ? WEAPON_ART[weapon.kind].reach(weapon.tier) : BARE_HAND_REACH;
    this.joints = solveJoints(pose, originX, originY, reach);
    this.extraWidth = wide;
    this.darkRobe = darkenRamp(robe, 0.74);
    this.cos = Math.cos(pose.spin);
    this.sin = Math.sin(pose.spin);
    this.neck = this.joints.at(pose.x + Math.sin(pose.lean) * 11, -12.2 + pose.y - Math.cos(pose.lean) * 11);
  }

  paint() {
    const { raster, look, pose, joints, darkRobe, progress } = this;
    look.behind?.(raster, joints, progress, pose);
    if (look.weapon && pose.weaponShown < 0.5 && pose.sit) {
      const { floating, isPaired } = WEAPON_ART[look.weapon.kind];
      this.drawFloatingWeapon(floating, -12);
      if (isPaired) {
        this.drawFloatingWeapon({ ...floating, angle: Math.PI - floating.angle }, 12);
      }
    }
    if (!look.bald) {
      this.drawLongHair();
    }
    if (look.knot !== false) {
      this.drawRibbon();
    }
    if (look.weapon && WEAPON_ART[look.weapon.kind].isPaired && !pose.sit) {
      const angle = backWeaponAngle(pose);
      drawWeapon(raster.painter, look, joints.backHand, {
        angle,
        lift: pose.glow,
        pull: pose.pull,
        otherHand: joints.hand,
        progress,
      });
    }
    this.drawSleeve(joints.backShoulder, joints.backElbow, joints.backHand, darkRobe);
    if (pose.sit) {
      this.drawCrossedLegs();
    } else if (!look.legless) {
      this.drawRobeTail();
      this.drawBackLeg();
      this.drawFrontLeg();
    }
    this.drawTorso();
    if (!pose.sit) {
      this.drawSash();
    }
    this.drawHead();
    look.face?.(raster, joints, progress, pose);
    if (look.weapon && pose.weaponShown >= 0.5) {
      drawWeapon(raster.painter, look, joints.hand, {
        progress,
        angle: pose.weaponAngle + pose.spin,
        lift: pose.glow,
        pull: pose.pull,
        otherHand: joints.backHand,
      });
    }
    this.drawSleeve(joints.frontShoulder, joints.elbow, joints.hand, look.robe);
    look.front?.(raster, joints, progress, pose);
  }

  // ---------- Vũ khí ----------
  /** Ngồi thiền thì vũ khí lơ lửng sau lưng; vũ khí đôi thì mỗi bên một chiếc. */
  private drawFloatingWeapon({ height, angle }: WeaponArt['floating'], besideX: number) {
    const bob = Math.sin(this.progress * 6.283) * 1.5;
    const hand = { x: this.originX + besideX, y: this.originY - height + bob };
    const { progress } = this;
    drawWeapon(this.raster.painter, this.look, hand, { angle, lift: 0, pull: 0, otherHand: hand, progress });
  }

  // ---------- Tóc dài và dải lụa ----------
  private drawLongHair() {
    const { raster, look, soft } = this;
    const { hair } = soft;
    const rootWidth = 2.7 + (look.loose ?? 0);
    const widthAt = (i: number) => lerp(rootWidth, 0.9, i / (hair.length - 1));
    raster.beginPart();
    for (let i = 1; i < hair.length; i++) {
      const [from, to] = [hair[i - 1], hair[i]];
      raster.capsule(from.x, from.y, widthAt(i - 1), to.x, to.y, widthAt(i), look.hair);
    }
  }
  private drawRibbon() {
    const { sash } = this.look;
    const { ribbon } = this.soft;
    for (let i = 1; i < ribbon.length; i++) {
      const [from, to] = [ribbon[i - 1], ribbon[i]];
      this.raster.line(from.x, from.y, to.x, to.y, i < 3 ? sash[1] : sash[2], i === 2 ? 2 : 1);
    }
  }

  // ---------- Tay áo ----------
  /** Ống tay rủ xuống ở cổ tay, tay nằm ngang thì rủ nhiều nhất. */
  private drawSleeve(shoulder: Point, elbow: Point, hand: Point, ramp: Ramp) {
    const { raster, look, extraWidth } = this;
    const angle = Math.atan2(hand.y - elbow.y, hand.x - elbow.x);
    const cuffX = lerp(elbow.x, hand.x, 0.72);
    const cuffY = lerp(elbow.y, hand.y, 0.72);
    const droop = Math.abs(Math.cos(angle));
    const normalX = -Math.sin(angle);
    const normalY = Math.cos(angle);
    const side = normalY < 0 ? -1 : 1;
    raster
      .beginPart()
      .capsule(shoulder.x, shoulder.y, 2.1 + extraWidth * 0.2, elbow.x, elbow.y, 2, ramp)
      .capsule(elbow.x, elbow.y, 2, cuffX, cuffY, 2.3, ramp);
    raster.polygon(
      [
        ...[elbow.x, elbow.y],
        ...[cuffX, cuffY],
        ...[cuffX + normalX * side * 2.6, cuffY + normalY * side * 2.6 + droop * 2.2],
        ...[
          lerp(elbow.x, cuffX, 0.3) + normalX * side * 1.6,
          lerp(elbow.y, cuffY, 0.3) + normalY * side * 1.6 + droop * 1.2,
        ],
      ],
      ramp,
      1,
    );
    raster.ellipse(hand.x, hand.y, 1.5, 1.5, look.skin);
  }

  // ---------- Chân và vạt áo ----------
  private drawRobeTail() {
    const { hip } = this.joints;
    const [, middle, , end] = this.soft.robeTail;
    this.raster
      .beginPart()
      .polygon(
        [
          ...[hip.x + 2, hip.y - 1.5],
          ...[hip.x - 4.2 - this.extraWidth * 0.4, hip.y - 1.5],
          ...[middle.x - 1.8, middle.y],
          ...[end.x - 1.6, end.y],
          ...[end.x + 3, end.y + 0.6],
          ...[middle.x + 4, middle.y],
        ],
        this.darkRobe,
        1.2,
      );
  }
  private drawCrossedLegs() {
    const { raster, look, darkRobe } = this;
    const { hip } = this.joints;
    raster
      .beginPart()
      .ellipse(hip.x, hip.y + 2.2, 9.5, 3.6, darkRobe)
      .beginPart()
      .capsule(hip.x - 6, hip.y + 2.6, 2.6, hip.x + 5, hip.y + 2, 3, look.robe)
      .beginPart()
      .capsule(hip.x + 7, hip.y + 2.4, 2.4, hip.x - 2, hip.y + 3.4, 2.2, look.robe)
      .ellipse(hip.x - 4, hip.y + 4, 2, 1.4, look.boot);
  }
  private drawBackLeg() {
    const { joints, look, pose, darkRobe } = this;
    const { hip, backKnee, backFoot } = joints;
    const boot = darkenRamp(look.boot, 0.75);
    this.drawLeg({ x: hip.x - 1, y: hip.y + 0.5 }, backKnee, backFoot, pose.backFootY, darkRobe, boot, 0.6);
  }
  private drawFrontLeg() {
    const { joints, look, pose } = this;
    const { hip, frontKnee, frontFoot } = joints;
    this.drawLeg({ x: hip.x + 0.8, y: hip.y + 0.5 }, frontKnee, frontFoot, pose.frontFootY, look.robe, look.boot, 0);
  }
  /** Một chân: quần, giày, rồi tà áo phủ từ hông xuống quá gối. */
  private drawLeg(top: Point, knee: Point, foot: Point, footHeight: number, robe: Ramp, boot: Ramp, robeShift: number) {
    const { raster, look, pose, extraWidth } = this;
    const isOnGround = footHeight > -0.6;
    const toeAngle = isOnGround ? pose.spin + 0.02 : Math.atan2(foot.y - knee.y, foot.x - knee.x) - 1.5;
    const toeX = foot.x + Math.cos(toeAngle) * 2.6;
    const toeY = foot.y + Math.sin(toeAngle) * 2.6 + 0.4;
    raster
      .beginPart()
      .capsule(top.x, top.y, 2.4, knee.x, knee.y, 2, look.pants)
      .capsule(knee.x, knee.y, 2, foot.x, foot.y, 1.5, look.pants);
    raster
      .beginPart()
      .capsule(lerp(knee.x, foot.x, 0.62), lerp(knee.y, foot.y, 0.62), 1.7, foot.x, foot.y, 1.6, boot)
      .capsule(foot.x, foot.y + 0.3, 1.5, toeX, toeY, 1.2, boot);
    const hem = { x: lerp(top.x, knee.x, 0.92), y: lerp(top.y, knee.y, 0.92) };
    raster
      .beginPart()
      .capsule(top.x - robeShift, top.y - 0.5, 3.4 + extraWidth * 0.3, hem.x, hem.y, 3.1, robe)
      .capsule(knee.x, knee.y, 3, lerp(knee.x, foot.x, 0.34), lerp(knee.y, foot.y, 0.34), 3, robe);
    raster.line(top.x + 1.6, top.y, knee.x + 1.4, knee.y + 1.4, robe[2]);
  }

  // ---------- Thân ----------
  private drawTorso() {
    const { raster, look, pose, neck, extraWidth } = this;
    const { hip, chest } = this.joints;
    raster
      .beginPart()
      .capsule(hip.x, hip.y - 0.5, 3.8 + extraWidth * 0.5, chest.x, chest.y + 0.6, 4.1 + extraWidth * 0.6, look.robe);
    const waistX = hip.x - 1.5 * this.cos;
    const waistY = hip.y - 2.4;
    raster
      .line(neck.x + 1.8, neck.y + 0.4, waistX, waistY, look.collar, 1)
      .line(neck.x + 2.8, neck.y + 0.8, waistX + 1.4, waistY, look.robe[2], 1);
    const beltX = Math.cos(pose.lean + pose.spin) * (4 + extraWidth * 0.5);
    const beltY = Math.sin(pose.lean + pose.spin) * (4 + extraWidth * 0.5);
    raster
      .beginPart()
      .capsule(hip.x - beltX, hip.y - beltY - 1.2, 1.05, hip.x + beltX, hip.y + beltY - 1.2, 1.05, look.sash);
  }
  /** Đầu dải thắt lưng bay trước bụng. */
  private drawSash() {
    const { sash } = this.soft;
    for (let i = 1; i < sash.length; i++) {
      const [from, to] = [sash[i - 1], sash[i]];
      const isKnot = i === 1;
      this.raster.line(from.x, from.y, to.x, to.y, this.look.sash[isKnot ? 0 : 1], isKnot ? 1 : 2);
    }
  }

  // ---------- Đầu ----------
  /** Đổi tọa độ tính từ tâm đầu ra tọa độ trên bức vẽ, có tính lúc lộn người. */
  private onHead(x: number, y: number): [number, number] {
    const { head } = this.joints;
    return [head.x + x * this.cos - y * this.sin, head.y + x * this.sin + y * this.cos];
  }
  private headDot(x: number, y: number, color: number) {
    this.raster.dot(...this.onHead(x, y), color);
  }
  private drawHead() {
    const { raster, look, neck } = this;
    const { head } = this.joints;
    raster.beginPart().capsule(neck.x, neck.y + 0.5, 1.6, neck.x, neck.y - 1, 1.6, look.skin);
    raster.beginPart().ellipse(head.x, head.y, 6.2, 5.9, look.skin);
    if (!look.bald) {
      this.drawFringe();
      if (look.knot !== false) {
        this.drawTopknot();
      }
    }
    if (this.pose.blink === 1) {
      this.drawClosedEye();
    } else {
      this.drawOpenEyes();
    }
    if (look.glint) {
      this.drawBlushAndLips();
    }
  }
  private drawFringe() {
    const { raster, look } = this;
    raster
      .beginPart()
      .ellipse(...this.onHead(-1.5, -4), 6.1, 3.8, look.hair, this.pose.spin)
      .capsule(...this.onHead(-5, -2.5), 2.1, ...this.onHead(-4.8, 2.4), 1.5, look.hair)
      .capsule(...this.onHead(3.4, -4), 1.5, ...this.onHead(5.4, -2.4), 0.7, look.hair)
      .capsule(...this.onHead(-0.4, -4), 1.5, ...this.onHead(0.6, -2.8), 0.6, look.hair)
      .capsule(...this.onHead(-2.4, -1), 0.8, ...this.onHead(-2.2, 3.6), 0.6, look.hair);
    // vệt sáng trên đỉnh tóc
    for (let i = 0; i < 5; i++) {
      this.headDot(-3.4 + i, -6.2 + (i === 0 ? 1 : 0), look.hair[2]);
    }
  }
  private drawTopknot() {
    const { raster, look } = this;
    raster.beginPart().ellipse(...this.onHead(-2.4, -9), 2.6, 2.3, look.hair);
    raster.beginPart().capsule(...this.onHead(-4.4, -7.1), 0.8, ...this.onHead(-0.4, -7.3), 0.8, look.sash);
    this.headDot(-0.2, -9, BUCKLE_GOLD);
    this.headDot(0.8, -9.3, BUCKLE_GOLD);
    this.headDot(-5.2, -8.4, BUCKLE_GOLD);
    this.headDot(-2.6, -10.4, look.hair[2]);
  }
  private drawClosedEye() {
    const { eye } = this.look;
    this.headDot(0.4, 0.6, eye);
    this.headDot(1.4, 1, eye);
    this.headDot(2.4, 0.6, eye);
    this.headDot(4, 0.6, eye);
    this.headDot(5, 0.8, eye);
  }
  private drawOpenEyes() {
    const { eye, glint } = this.look;
    const drawEye = (x: number, width: number) => {
      for (let column = 0; column < width; column++) {
        for (let y = -1; y < 2; y++) {
          this.headDot(x + column, y + 0.7, eye);
        }
      }
    };
    drawEye(1, 2);
    if (glint) {
      this.headDot(1, -0.3, WHITE);
    }
    drawEye(4.4, 1);
    if (this.pose.blink === 2) {
      this.drawAngryBrows();
    }
  }
  private drawAngryBrows() {
    const { eye } = this.look;
    this.headDot(0.4, -2, eye);
    this.headDot(1.4, -1.8, eye);
    this.headDot(2.4, -1.6, eye);
    this.headDot(4.4, -1.8, eye);
    this.headDot(5.2, -2, eye);
  }
  private drawBlushAndLips() {
    const blush = mixColor(this.look.skin[1], BLUSH, 0.5);
    this.headDot(-0.6, 2, blush);
    this.headDot(0.4, 2, blush);
    this.headDot(3, 3, LIPS);
    if (this.pose.blink === 2) {
      this.headDot(4, 3, LIPS);
    }
  }
}

/** Vẽ cả đoạn: trả về hàm vẽ khung thứ i. */
export function clipPainter(clip: PoseClip, look: BodyLook, originX: number, originY: number) {
  const softPartsByFrame = simulateSoftParts(clip, originX, originY);
  return (raster: PaintedRaster, frame: number) => {
    const progress = frame / clip.frameCount;
    new BodyPainter(raster, look, clip.pose(progress), softPartsByFrame[frame], originX, originY, progress).paint();
  };
}
