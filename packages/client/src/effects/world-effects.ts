import { PHYSICS } from '@ctl/shared';
import type { WorldEffectName } from '@ctl/shared';
import type { Point } from '../art/drawing/math';
import { randomAngle } from '../scene/scene-kit';
import { AMBER, ICE, LEAF, SKY, TEAL } from './colors';
import { CORE_SKILL_EFFECTS } from './core-skill-effects';
import { MUSIC_EFFECTS } from './music-effects';
import { SHADOW_EFFECTS } from './shadow-effects';
import type { SpellEffects } from './spell-effects';

/**
 * Hình của các sự kiện 'effect' do luật chơi báo ra: vùng nổ của chiêu, đòn của quái và trùm.
 * Thêm hiệu ứng mới: thêm tên vào WorldEffectName rồi thêm một dòng vào WORLD_EFFECTS.
 */
type WorldEffect = (spells: SpellEffects, x: number, y: number, radius: number, from?: Point) => void;
const UPWARD = -Math.PI / 2;

export const WORLD_EFFECTS: Record<WorldEffectName, WorldEffect> = {
  boom: explodeFire,
  blast() {}, // con quái tự nổ đã báo kèm 'boom'
  puff({ stage: { effects } }, x, y) {
    effects.play('hit', x, y, { tint: 0xd8c8ff, scale: 0.6 });
    effects.burst('dot', x, y, 4, 70, { tint: 0xd8c8ff, duration: 0.3, scale: 0.6 });
  },
  ice: freezeGround,
  thunder: (spells, x, y) => strikeLightning(spells, x, y, OWN_THUNDER),
  bolt: (spells, x, y, radius) => strikeLightning(spells, x, y, { ...HOSTILE_BOLT, zapScale: radius / 17 }),
  swords: rainSwords,
  slam(spells, x, y, radius) {
    const { effects, shake } = spells.stage;
    shake(radius > 42 ? 0.85 : 0.5);
    effects.play('groundSlam', x, y + 2, { depth: 27, scale: radius / 46 });
    spells.wave(x, y, radius * 2.2, 0xe8d8ff, 0.5);
    spells.spray(x, y, 4, 60);
  },
  shadowSwing: ({ stage }, x, y, direction) =>
    stage.effects.play('swordSweep', x, y, { scaleX: direction, tint: 0xff4a6a, scale: 0.7 }),

  // chiêu từ cấp 12
  domain: raiseSwordDomain,
  tornado: sendTornado,
  blink: openRift,
  field(spells, x, y, radius) {
    const { effects, shake } = spells.stage;
    effects.play('lightningField', x, y + 2, { depth: 36, scale: radius / 60 });
    spells.glow(x, y - 16, 2.2, 0xb090ff, 0.35);
    shake(0.3);
    effects.burst('spark', x, y - 16, 16, 200, { tint: 0xe8dcff, additive: true, gravity: 0, duration: 0.5 });
  },
  meteor: callMeteor,
  impact: hitMeteor,

  // rìu và cung
  quake: breakGround,
  cleave: cleaveSky,
  arrows: rainArrows,

  // đàn và nguyệt nha
  ...MUSIC_EFFECTS,
  ...SHADOW_EFFECTS,

  // thần thông Kim Đan
  ...CORE_SKILL_EFFECTS,

  // quái, thủ lĩnh, trùm
  guard({ stage: { effects } }, x, y, direction) {
    effects.play('shieldBlock', x, y, { scaleX: Math.sign(direction) || 1, depth: 36, scale: 0.8 });
    effects.burst('spark', x, y, 6, 150, {
      tint: 0xffe4a0,
      additive: true,
      direction: direction > 0 ? 0 : Math.PI,
      spread: 1.6,
      lift: 10,
      gravity: 160,
      duration: 0.3,
    });
  },
  smoke({ stage: { effects } }, x, y) {
    effects.play('smoke', x, y, { depth: 36, scale: 0.72, tint: 0xffd8e8 });
    effects.burst('dot', x, y, 6, 60, { tint: 0xffb0cc, gravity: -20, duration: 0.6, scale: 0.6 });
  },
  omen({ stage }, x, y) {
    stage.effects.play('attackOmen', x, y - 14, { depth: 47 });
    stage.shake(0.16);
  },
  spike: raiseSpike,
  blood({ stage }, x, y, radius) {
    const height = stage.findHazard('blood', x)?.h ?? 70;
    stage.effects.play('bloodSpout', x, y + 2, { depth: 36, scaleX: radius / 24, scaleY: height / 138 });
    stage.effects.burst('dot', x, y - 10, 5, 140, {
      tint: 0xd02040,
      duration: 0.5,
      gravity: 300,
      scale: 0.6,
      lift: 60,
    });
    stage.shake(0.18);
  },
  sword: dropAncientSword,
  fire: igniteGround,
  flood({ stage }, x, y, radius) {
    stage.shake(0.8);
    for (let drop = 0; drop < 40 * stage.effects.amount; drop++) {
      stage.effects.sprite('dot', x + (Math.random() * 2 - 1) * radius, y - 30, {
        tint: 0xc8f4ff,
        vy: -80 - Math.random() * 120,
        vx: (Math.random() - 0.5) * 60,
        gravity: 340,
        duration: 0.9,
        scale: 0.7,
        depth: 46,
      });
    }
  },
};

/** Bụi đổi bên theo tọa độ để một dãy gai không tung bụi cùng một phía. */
const alternateSide = (x: number) => (x % 2 ? 1 : -1);

// ---------- Hỏa, băng, lôi ----------
function explodeFire(spells: SpellEffects, x: number, y: number, radius: number) {
  const { effects, shake } = spells.stage;
  effects.play('explosion', x, y, { scale: radius / 44 });
  spells.glow(x, y, 2.6, 0xff9040, 0.35);
  effects.burst('spark', x, y, 14, 210, { tint: 0xffc060, additive: true, duration: 0.55, gravity: 260 });
  shake(0.34);
}

function freezeGround(spells: SpellEffects, x: number, y: number) {
  const { effects, shake, after } = spells.stage;
  effects.play('iceSpikes', x, y + 1, { depth: 27 });
  effects.play('runeCircle', x, y, { tint: ICE, duration: 1.1, fade: 'in', depth: 26 });
  spells.glow(x, y - 14, 2.4, 0x80d0ff, 0.4, 0.8);
  effects.burst('spark', x, y - 16, 18, 130, { tint: 0xe0f8ff, additive: true, duration: 0.7, gravity: 90 });
  shake(0.26);
  // băng vỡ vụn khi hết tác dụng
  after(900, () =>
    effects.burst('dot', x, y - 14, 14, 110, { tint: 0xc8f0ff, duration: 0.6, gravity: 260, scale: 0.7 }),
  );
}

interface LightningStyle {
  boltScale: number;
  boltTime: number;
  zapScale: number;
  glowScale: number;
  waveRadius: number;
  shake: number;
  flash: number;
}
const OWN_THUNDER: LightningStyle = {
  boltScale: 0.85,
  boltTime: 0.26,
  zapScale: 0.9,
  glowScale: 1.8,
  waveRadius: 34,
  shake: 0.24,
  flash: 0.06,
};
const HOSTILE_BOLT: LightningStyle = {
  boltScale: 1.15,
  boltTime: 0.34,
  zapScale: 1,
  glowScale: 2.8,
  waveRadius: 50,
  shake: 0.42,
  flash: 0.16,
};
/** Tấm hình sét có ba dáng, mỗi dáng chín khung. */
const BOLT_SHAPES = 3;
const BOLT_FRAMES = 9;

function strikeLightning(spells: SpellEffects, x: number, y: number, style: LightningStyle) {
  const { effects, shake, flash } = spells.stage;
  const firstFrame = Math.floor(Math.random() * BOLT_SHAPES) * BOLT_FRAMES;
  effects.play('lightningBolt', x, y + 1, {
    fromFrame: firstFrame,
    toFrame: firstFrame + BOLT_FRAMES,
    depth: 43,
    scale: style.boltScale,
    scaleX: Math.random() < 0.5 ? 1 : -1,
    fade: 'none',
    duration: style.boltTime,
  });
  effects.play('lightningStrike', x, y + 2, { depth: 42, scale: style.zapScale });
  spells.glow(x, y - 8, style.glowScale, 0xa890ff, 0.3);
  spells.wave(x, y, style.waveRadius, 0xd8ccff, 0.35);
  effects.burst('spark', x, y - 4, 10, 190, {
    tint: 0xe8e0ff,
    additive: true,
    direction: UPWARD,
    spread: 2.4,
    lift: 0,
    duration: 0.45,
    gravity: 320,
  });
  // vết cháy trên đất
  effects.sprite('dot', x, y, { tint: 0x2a1c40, scaleX: 7, scaleY: 0.7, duration: 1.2, alpha: 0.5, depth: 9 });
  shake(style.shake);
  flash(style.flash, 0xd8ccff);
}

/** Sét đánh xuống rồi đất còn cháy một lúc: đừng đứng lại chỗ cũ. */
function igniteGround(spells: SpellEffects, x: number, y: number, radius: number) {
  const { effects, findHazard } = spells.stage;
  strikeLightning(spells, x, y, { ...HOSTILE_BOLT, zapScale: radius / 17, flash: 0.08, shake: 0.24 });
  effects.play('groundFire', x, y + 2, {
    duration: Math.max(0.6, findHazard('fire', x)?.linger ?? 0),
    fade: 'late',
    depth: 26,
    scaleX: radius / 76,
    scaleY: 0.9,
  });
}

function callMeteor(spells: SpellEffects, x: number, y: number, radius: number) {
  const { effects } = spells.stage;
  // báo trước điểm rơi rồi tảng đá mới lao chéo xuống
  const side = Math.random() < 0.5 ? 1 : -1;
  const fallTime = 0.72;
  const distanceX = 0.52 * 330;
  const distanceY = 0.854 * 330;
  effects.play('runeCircle', x, y, { tint: 0xff7a3a, duration: 1, fade: 'in', scale: radius / 57, depth: 26 });
  spells.wave(x, y, radius, 0xffb070, 0.9);
  effects.play('meteor', x - side * distanceX, y - distanceY, {
    scaleX: side,
    vx: (side * distanceX) / fallTime,
    vy: distanceY / fallTime,
    delay: 0.95 - fallTime,
    duration: fallTime,
    fade: 'none',
    depth: 41,
  });
  for (let i = 0; i < 10 * effects.amount; i++) {
    effects.sprite('glow', x + (Math.random() - 0.5) * radius * 1.6, y - 2, {
      tint: 0xff9040,
      additive: true,
      scale: 0.16,
      vy: -50 - Math.random() * 40,
      duration: 0.7,
      delay: Math.random() * 0.6,
    });
  }
}

function hitMeteor(spells: SpellEffects, x: number, y: number, radius: number) {
  const { effects, shake, flash } = spells.stage;
  effects.play('meteorImpact', x, y + 2, { depth: 40, scale: radius / 88 });
  effects.play('groundFire', x, y + 2, { depth: 26, duration: 1.7, fade: 'late' });
  spells.glow(x, y - 30, 4, 0xff9a40, 0.5);
  spells.wave(x, y, radius * 1.2, 0xffd8a0, 0.5);
  effects.burst('spark', x, y - 12, 30, 280, {
    tint: 0xffc060,
    additive: true,
    duration: 0.8,
    gravity: 300,
    direction: UPWARD,
    spread: 2.8,
  });
  spells.spray(x, y, 4, 80);
  shake(0.9);
  flash(0.32, 0xffd0a0);
}

// ---------- Kiếm ----------
function rainSwords(spells: SpellEffects, x: number, y: number) {
  const { effects, shake } = spells.stage;
  const fallHeight = 118;
  const fallTime = 0.13;
  for (let i = 0; i < 5; i++) {
    const swordX = x - 54 + (i + Math.random()) * 21.6;
    effects.play('spiritSword', swordX, y - fallHeight, {
      delay: Math.random() * 0.09,
      duration: fallTime,
      vy: fallHeight / fallTime,
      fade: 'none',
      depth: 41,
      onDone: () => {
        if (effects.count >= 380) return;
        effects.play('spiritSword', swordX, y + 5, { duration: 0.42, fade: 'late', depth: 26, alpha: 0.8 });
        effects.play('hit', swordX, y - 6, { tint: SKY, scale: 0.7 });
        spells.dust(swordX, y, 0, 0.7);
      },
    });
  }
  shake(0.2);
}

/** Kiếm trận đứng yên sáu giây, thanh kiếm lớn trấn giữa, cứ 0,6 giây lại tỏa một vòng. */
function raiseSwordDomain(spells: SpellEffects, x: number, y: number, radius: number) {
  const { effects, shake, after } = spells.stage;
  effects.play('swordDomain', x, y, { duration: 6, fade: 'late', depth: 8, scale: radius / 100 });
  effects.play('swordPillar', x, y + 2, {
    depth: 17,
    fade: 'none',
    delay: 0.22,
    duration: 0.42,
    onDone: () =>
      effects.play('swordPillar', x, y + 2, { depth: 17, fromFrame: 13, duration: 5.3, fade: 'late', alpha: 0.92 }),
  });
  after(360, () => {
    shake(0.5);
    spells.wave(x, y, radius * 1.1, 0xdff4ff, 0.6);
    spells.spray(x, y, 3, 50);
    effects.burst('spark', x, y - 10, 22, 190, {
      tint: 0xd8f6ff,
      additive: true,
      direction: UPWARD,
      spread: 2.6,
      lift: 0,
      duration: 0.6,
      gravity: 220,
    });
  });
  for (let pulse = 1; pulse <= 9; pulse++) {
    after(600 * pulse, () => {
      spells.wave(x, y, radius * 0.96, SKY, 0.5);
      for (let i = 0; i < 5 * effects.amount; i++) {
        effects.sprite('spark', x + (Math.random() - 0.5) * radius * 1.8, y - 2, {
          tint: 0xc8f0ff,
          additive: true,
          vy: -40 - Math.random() * 50,
          duration: 0.7,
        });
      }
    });
  }
}

function dropAncientSword(spells: SpellEffects, x: number, y: number) {
  const { effects, shake } = spells.stage;
  effects.play('fallingSword', x, y + 2, { depth: 27, duration: 0.6 });
  spells.dust(x, y, alternateSide(x), 1);
  spells.wave(x, y, 34, TEAL, 0.35);
  effects.burst('spark', x, y - 6, 6, 160, {
    tint: 0xc8fff4,
    additive: true,
    direction: UPWARD,
    spread: 2,
    lift: 0,
    gravity: 260,
    duration: 0.4,
  });
  shake(0.22);
}

// ---------- Phong, không gian, thổ ----------
/** Lốc đi từ sát người ra xa, cuốn lá và bụi theo. */
function sendTornado(spells: SpellEffects, x: number, y: number, direction: number) {
  const { effects, shake, after } = spells.stage;
  const speed = direction * 104;
  effects.play('tornado', x + direction * 16, y + 2, {
    vx: speed,
    delay: 0.1,
    duration: 1.75,
    fade: 'late',
    depth: 36,
    alpha: 0.94,
  });
  for (let step = 0; step < 8; step++) {
    after(140 + step * 190, () => {
      const centerX = x + direction * (18 + step * 19);
      spells.dust(centerX, y, step % 2 ? 1 : -1, 1.1);
      for (let i = 0; i < 3 * effects.amount; i++) {
        const angle = randomAngle();
        effects.sprite('leaf', centerX + Math.cos(angle) * 30, y - 10 - Math.random() * 80, {
          tint: i % 2 ? 0x9fe070 : 0xe8c878,
          vx: speed - Math.cos(angle) * 90,
          vy: -40,
          spin: 10,
          duration: 0.6,
        });
      }
    });
  }
  shake(0.2);
}

/** Khe không gian mở ở hai đầu quãng thuấn di. */
function openRift(spells: SpellEffects, x: number, y: number, direction: number) {
  const { effects, after, playerPosition } = spells.stage;
  const tear = (point: Point) => {
    effects.play('rift', point.x, point.y - 16, { depth: 33 });
    effects.burst('spark', point.x, point.y - 16, 12, 130, {
      tint: 0xd8b8ff,
      additive: true,
      gravity: 0,
      duration: 0.45,
    });
  };
  tear({ x, y });
  const me = playerPosition();
  const isMine = Math.abs(me.x - x) < 14 && Math.abs(me.y - y) < 14;
  after(300, () => tear(isMine ? playerPosition() : { x: x + direction * PHYSICS.dash * 0.34, y }));
}

function raiseSpike(spells: SpellEffects, x: number, y: number, radius: number) {
  const { effects, shake, findHazard } = spells.stage;
  const height = findHazard('spike', x)?.h ?? 50;
  effects.play('stoneSpikes', x, y + 2, { depth: 27, scaleX: radius / 20, scaleY: height / 52 });
  spells.dust(x, y, alternateSide(x), 1);
  effects.burst('dot', x, y - 6, 5, 130, { tint: 0xa89cb8, duration: 0.5, gravity: 320, scale: 0.7 });
  shake(0.16);
}

/** Rìu giáng xuống làm đất vỡ: càng rộng càng rung. */
function breakGround(spells: SpellEffects, x: number, y: number, radius: number) {
  const { effects, shake } = spells.stage;
  effects.play('groundSlam', x, y + 2, { depth: 27, scale: radius / 88, tint: 0xffd8b0 });
  spells.wave(x, y, radius * 1.1, AMBER, 0.42);
  spells.glow(x, y - 6, radius / 40, AMBER, 0.28);
  spells.spray(x, y, radius > 60 ? 4 : 2, 50);
  effects.burst('dot', x, y - 4, 8, 170, {
    tint: 0xb08860,
    direction: UPWARD,
    spread: 2.2,
    duration: 0.55,
    gravity: 420,
    scale: 0.8,
  });
  shake(radius > 60 ? 0.6 : 0.26);
}

/** Khai Thiên: một nhát bổ cao quá đầu, chạm đất thì vệt sáng chạy dài phía trước. */
function cleaveSky(spells: SpellEffects, x: number, y: number, face: number) {
  const { effects, shake, flash, after } = spells.stage;
  effects.play('axeCleave', x, y + 2, { scaleX: face, scale: 1.12, depth: 41 });
  after(130, () => {
    shake(0.85);
    flash(0.18, 0xffd8a0);
    spells.wave(x + face * 80, y, 70, AMBER, 0.45);
    for (let step = 0; step < 6; step++) {
      const groundX = x + face * (24 + step * 20);
      spells.dust(groundX, y, step % 2 ? 1 : -1, 1.1);
      effects.burst('spark', groundX, y - 4, 4, 200, {
        tint: 0xffe0a8,
        additive: true,
        direction: UPWARD,
        spread: 1,
        lift: 0,
        duration: 0.5,
        gravity: 260,
        delay: step * 0.02,
      });
    }
  });
}

/** Lạc Tinh Vũ: một loạt tên rơi chéo xuống, cắm lại trên đất một lúc. */
function rainArrows(spells: SpellEffects, x: number, y: number, radius: number) {
  const { effects, shake } = spells.stage;
  const fallTime = 0.15;
  const slant = 0.24;
  const height = 126;
  for (let i = 0; i < 5; i++) {
    const landX = x + (((i + Math.random()) / 5) * 2 - 1) * radius;
    const rotation = Math.PI / 2 - slant;
    effects.play('spiritArrow', landX - height * Math.tan(slant), y - height, {
      rotation,
      delay: Math.random() * 0.1,
      duration: fallTime,
      vx: (height * Math.tan(slant)) / fallTime,
      vy: height / fallTime,
      fade: 'none',
      depth: 41,
      onDone: () => {
        if (effects.count >= 380) return;
        effects.play('spiritArrow', landX, y + 3, { rotation, duration: 0.5, fade: 'late', depth: 26, alpha: 0.85 });
        effects.play('hit', landX, y - 5, { tint: LEAF, scale: 0.55 });
        spells.dust(landX, y, 0, 0.6);
      },
    });
  }
  shake(0.12);
}
