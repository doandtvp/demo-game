/** Một người trên màn hình, là chính mình hoặc người chơi khác. */
import type * as Phaser from 'phaser';
import { CLASSES } from '@ctl/shared';
import type { ClassId } from '@ctl/shared';
import { HERO_FRAME } from '../art/characters/hero/hero-atlas';
import { heroClipTiming, heroFrameAt, runCycleLength } from '../art/characters/hero/hero-clips';
import type { ClipName } from '../art/characters/hero/hero-clips';
import type { HeroLook } from '../art/characters/hero/hero-look';
import { TRAIL_FRAME, trailFramesOf } from '../art/characters/hero/weapon-trails';
import type { SceneImage } from './scene-kit';
import { particleTexture } from './texture-keys';
import { trailTexture } from './wardrobe';
import type { Wardrobe } from './wardrobe';

/** Những gì cần biết về thân người để chọn động tác. */
export interface ActorState {
  dead: boolean;
  dashing: boolean;
  hurt: boolean;
  flying: boolean;
  onGround: boolean;
  vx: number;
  vy: number;
  calm: boolean;
  /** Đang giao chiến hay có trùm gần đó: đứng thế thủ. */
  alert?: boolean;
  /** Máu gần cạn: đứng gập người thở dốc. */
  weak?: boolean;
  /** Ngồi xuống ngay, không đợi đứng yên đủ lâu: đang ngồi đối diện với chính mình trong ký ức. */
  seated?: boolean;
}

type ClipChoice = [clip: ClipName, time: number];
const VANISHING_SKILLS = new Set(['thuan_di']);
/** Đứng yên lâu hơn ngần này giây thì ngồi xuống tọa thiền. */
const SECONDS_UNTIL_SEATED = 14;
/** Rảnh rỗi thì cứ chừng này giây lại làm trò một lần. */
const SECONDS_BETWEEN_FLAIRS = 5.4;
/** Rơi nhanh hơn mức này thì đáp nặng. */
const HARD_LANDING_SPEED = 380;
/** Những đoạn chỉ diễn khi đứng: vừa cất bước là bỏ ngay, không bắt người chơi chờ. */
const STANDING_ACTIONS = new Set<ClipName>(['land', 'landHard', 'brake', 'flair']);
/** Những đoạn chỉ diễn khi chạy. */
const RUNNING_ACTIONS = new Set<ClipName>(['start', 'turn']);
const MAX_SQUASH = 0.16;
const HOLD_COOLDOWN = 0.2;
const TRAIL_ORIGIN = [TRAIL_FRAME.anchorX / TRAIL_FRAME.w, TRAIL_FRAME.anchorY / TRAIL_FRAME.h] as const;
const HERO_ORIGIN = [HERO_FRAME.anchorX / HERO_FRAME.w, HERO_FRAME.anchorY / HERO_FRAME.h] as const;

/** Máy trạng thái chọn đoạn hoạt ảnh, co giãn thân, quay người và vệt kiếm. */
export class Actor {
  readonly sprite: SceneImage;
  private readonly trail: SceneImage;
  clip: ClipName = 'idle';
  private clipTime = 0;
  /** Bộ đồ đang mặc, rỗng khi chưa mặc gì. */
  private outfit = '';
  /** Động tác diễn một lần đang chạy: chém, tung chiêu, lộn vòng, đáp đất. */
  private action: ClipName | null = null;
  private actionTime = 0;
  private combo = 0;
  private squashOffset = 0;
  private squashSpeed = 0;
  private facing = 1;
  private restTime = 0;
  private isAirborne = false;
  private fallSpeed = 0;
  private wasRunning = false;
  /** Lúc chạy gần nhất quay mặt về đâu. */
  private runFace = 1;
  /** Đã làm trò mấy lần từ lúc đứng yên. */
  private flairCount = 0;
  /** Còn phải đứng khựng bao lâu, và đã bao lâu từ lần khựng trước. */
  private holdSeconds = 0;
  private sinceHold = HOLD_COOLDOWN;
  private runCycle = Math.random();
  constructor(
    scene: Phaser.Scene,
    private wardrobe: Wardrobe,
    private classId: ClassId,
    depth: number,
  ) {
    this.sprite = scene.add
      .image(0, 0, particleTexture('dot'))
      .setDepth(depth)
      .setOrigin(...HERO_ORIGIN)
      .setVisible(false);
    wardrobe.prepareTrail(classId);
    this.trail = scene.add
      .image(0, 0, particleTexture('dot'))
      .setDepth(depth + 0.6)
      .setVisible(false);
  }
  destroy() {
    this.sprite.destroy();
    this.trail.destroy();
  }
  /** Ô của chiêu thân pháp, chiêu duy nhất vừa lướt vừa có động tác riêng. */
  private get dashSkill() {
    return CLASSES[this.classId].skills.findIndex(skill => skill.dashTime);
  }
  /** Chiêu thân pháp của phái này là tan vào hư không, không phải lao người đi. */
  get vanishesInDash() {
    return VANISHING_SKILLS.has(CLASSES[this.classId].skills[this.dashSkill].id);
  }
  /** Đang lướt bằng chiêu tan vào hư không thì gần như không thấy người. */
  isVanished(isDashing: boolean) {
    return isDashing && this.clip === `cast${this.dashSkill}` && this.vanishesInDash;
  }
  get isDressed() {
    return this.outfit !== '';
  }
  get isSeated() {
    return this.clip === 'sit';
  }

  /** Mặc trang phục. Hình chưa vẽ xong thì giữ bộ cũ. isMine: vẽ sẵn đủ mọi động tác. */
  dress(look: HeroLook, isMine = false) {
    const { classId } = look;
    if (classId !== this.classId) {
      this.classId = classId;
      this.wardrobe.prepareTrail(classId);
    }
    const outfit = this.wardrobe.wear(look, isMine);
    if (!this.outfit || this.wardrobe.isReady(outfit)) {
      this.outfit = outfit;
      this.sprite.setVisible(true);
    }
    this.wardrobe.markWorn(this.outfit);
  }

  // ---------- Động tác ----------
  swing(combo: number) {
    this.combo = combo;
    this.startAction(`atk${combo}` as ClipName);
    this.rest();
  }
  cast(skill: number) {
    this.startAction(`cast${skill}` as ClipName);
    this.rest();
  }
  flip() {
    this.startAction('flip');
  }
  /** Đòn vừa trúng: động tác khựng lại một nhịp. Đánh dồn dập thì chỉ khựng lần đầu, kẻo người như bị giật. */
  holdForImpact(seconds: number) {
    if (this.sinceHold < HOLD_COOLDOWN) return;
    this.holdSeconds = seconds;
    this.sinceHold = 0;
  }
  /** Nhún theo lực: dương là vươn ra, âm là lún xuống. */
  squash(force: number) {
    this.squashSpeed += force;
  }
  private startAction(clip: ClipName) {
    this.action = clip;
    this.actionTime = 0;
  }

  // ---------- Chọn đoạn hoạt ảnh ----------
  private chooseClip(pose: ActorState, face: number, dt: number): ClipChoice {
    if (pose.dead) {
      this.action = null;
      return this.continueClip('dead', dt);
    }
    if (pose.dashing && this.action !== `cast${this.dashSkill}`) {
      this.action = null;
      return this.continueClip('dash', dt);
    }
    if (this.action) {
      const choice = this.continueAction(this.action, pose, dt);
      if (choice) return choice;
    }
    if (pose.hurt) return this.continueClip('hurt', dt);
    if (pose.flying) return this.continueClip('fly', dt);
    if (!pose.onGround && Math.abs(pose.vy) > 12) {
      this.isAirborne = true;
      this.wasRunning = false;
      this.fallSpeed = Math.max(0, pose.vy);
      return this.continueClip(pose.vy < 40 ? 'jump' : 'fall', dt);
    }
    return this.chooseGroundClip(pose, face, dt);
  }
  /** Đang diễn đoạn này thì diễn tiếp, chưa thì bắt đầu từ đầu. */
  private continueClip(clip: ClipName, dt: number): ClipChoice {
    return [clip, this.clip === clip ? this.clipTime + dt : 0];
  }
  private continueAction(action: ClipName, pose: ActorState, dt: number): ClipChoice | null {
    this.actionTime += dt;
    const { duration } = heroClipTiming(this.classId, action);
    const isMoving = isRunning(pose);
    const canCutCast = this.actionTime > Math.min(0.34, duration * 0.7) && Math.abs(pose.vx) > 60;
    const isOver =
      this.actionTime >= duration ||
      (STANDING_ACTIONS.has(action) &&
        (isMoving || !pose.onGround || pose.hurt || (action === 'flair' && !pose.calm))) ||
      (RUNNING_ACTIONS.has(action) && (!isMoving || !pose.onGround)) ||
      (action === 'flip' && pose.onGround) ||
      (action.startsWith('cast') && canCutCast);
    if (isOver) {
      this.action = null;
      return null;
    }
    if (!action.startsWith('atk')) return [action, this.actionTime];
    // đòn chém có bản trên không và bản vừa chạy vừa chém
    const isInAir = !pose.onGround && !pose.flying;
    const clip = isInAir ? `atkA${this.combo}` : isMoving ? `atkR${this.combo}` : action;
    return [clip as ClipName, this.actionTime];
  }
  private chooseGroundClip(pose: ActorState, face: number, dt: number): ClipChoice {
    const isMoving = isRunning(pose);
    if (this.isAirborne) {
      this.isAirborne = false;
      if (!isMoving) return this.perform(this.fallSpeed > HARD_LANDING_SPEED ? 'landHard' : 'land');
    }
    if (isMoving) return this.chooseRunClip(pose, face, dt);
    if (this.wasRunning) {
      this.wasRunning = false;
      this.rest();
      return this.perform('brake');
    }
    if (!pose.calm || pose.weak || pose.alert) {
      this.rest();
      if (pose.weak) return this.continueClip('weary', dt);
      return this.continueClip(pose.alert ? 'guard' : 'idle', dt);
    }
    this.restTime += dt;
    if (pose.seated || this.restTime > SECONDS_UNTIL_SEATED) return this.continueClip('sit', dt);
    if (this.restTime > SECONDS_BETWEEN_FLAIRS * (this.flairCount + 1)) {
      this.flairCount++;
      return this.perform('flair');
    }
    return this.continueClip('idle', dt);
  }
  private chooseRunClip(pose: ActorState, face: number, dt: number): ClipChoice {
    const isTurning = this.wasRunning && face !== this.runFace;
    const isStarting = !this.wasRunning;
    this.wasRunning = true;
    this.runFace = face;
    this.rest();
    this.runCycle += (dt * Math.abs(pose.vx)) / runCycleLength(this.classId);
    if (isStarting || isTurning) return this.perform(isStarting ? 'start' : 'turn');
    return ['run', this.runCycle * heroClipTiming(this.classId, 'run').duration];
  }
  private perform(clip: ClipName): ClipChoice {
    this.startAction(clip);
    return [clip, 0];
  }
  /** Vừa động đậy: đếm lại từ đầu xem đã đứng yên bao lâu. */
  private rest() {
    this.restTime = 0;
    this.flairCount = 0;
  }

  update(x: number, y: number, face: number, pose: ActorState, dt: number) {
    if (!this.outfit) return;
    this.sinceHold += dt;
    if (this.action && this.holdSeconds > 0) {
      this.holdSeconds -= dt;
      dt = 0;
    }
    [this.clip, this.clipTime] = this.chooseClip(pose, face, dt);
    const { key, isBorrowed } = this.wardrobe.textureFor(this.outfit, this.clip);
    const frame = isBorrowed ? 0 : heroFrameAt(this.classId, this.clip, this.clipTime);
    if (this.sprite.texture.key !== key) {
      this.sprite.setTexture(key, frame).setOrigin(...HERO_ORIGIN);
    }
    const squash = this.nextSquash(dt);
    const turn = this.nextTurn(face, pose.dashing, dt);
    this.sprite
      .setPosition(x, y)
      .setFrame(frame, false, false)
      .setScale(turn * (1 - squash * 0.8), 1 + squash);
    this.updateTrail(x, y, face, isBorrowed ? null : frame);
  }
  /** Lò xo: thân nhún rồi bật về dáng thường. */
  private nextSquash(dt: number) {
    this.squashSpeed += (-this.squashOffset * 420 - this.squashSpeed * 22) * dt;
    this.squashOffset += this.squashSpeed * dt;
    return Math.max(-MAX_SQUASH, Math.min(MAX_SQUASH, this.squashOffset));
  }
  /** Quay người mềm: thân hẹp lại giữa chừng thay vì lật ngay. */
  private nextTurn(face: number, isDashing: boolean, dt: number) {
    this.facing += (face - this.facing) * Math.min(1, dt * 26);
    if (Math.abs(face - this.facing) < 0.12 || isDashing) {
      this.facing = face;
    }
    return Math.abs(this.facing) < 0.3 ? 0.3 * Math.sign(this.facing || face) : this.facing;
  }
  /** frame là null khi đang mượn dáng đứng: người chưa vung thì đừng vẽ vệt. */
  private updateTrail(x: number, y: number, face: number, frame: number | null) {
    const firstFrame = trailFramesOf(this.classId)[this.clip];
    const key = trailTexture(this.classId);
    const isShown = firstFrame !== undefined && frame !== null && this.trail.scene.textures.exists(key);
    this.trail.setVisible(isShown);
    if (!isShown) return;
    if (this.trail.texture.key !== key) {
      this.trail.setTexture(key, 0).setOrigin(...TRAIL_ORIGIN);
    }
    this.trail
      .setFrame(firstFrame + frame, false, false)
      .setPosition(x, y)
      .setScale(face, 1);
  }
}

const isRunning = (pose: ActorState) => Math.abs(pose.vx) > 14;
