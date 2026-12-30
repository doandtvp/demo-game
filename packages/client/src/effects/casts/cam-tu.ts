import { LEAF, ROSE, VIOLET } from '../colors';
import { scatterPetals } from '../music-effects';
import type { SpellEffects } from '../spell-effects';
import { forwardAngle } from './cast-kit';
import type { Cast, CastStyles } from './cast-kit';

/** Năm dây đàn sáng căng ngang người rồi bật rung: dấu mở chiêu của Cầm Tu. */
const sign = 'stringSign';
export const CAM_TU_CASTS: CastStyles = {
  sat_am: { color: 0xffc4dc, circle: 'small', sign, play: castSoundBlade },
  hoi_xuan: { color: 0xc8ffc0, circle: 'big', sign, play: castSpring },
  that_huyen: { color: 0xffc4dc, circle: 'big', sign, play: castSevenStrings },
  lang_ba: { color: ROSE, play: castGlide },
  tran_hon: { color: 0xdcc8ff, circle: 'big', sign, play: castLullaby },
  cuu_tieu: { color: 0xffd4e4, circle: 'huge', sign, play: castCelestialMusic },
  phuong_minh: { color: 0xffd0a0, circle: 'huge', sign, play: castPhoenixSong },
};

/** Giật mạnh một dây: vòng sóng dựng đứng bật ra, cánh hoa cuốn theo lưỡi sóng. */
function castSoundBlade(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, after, kick } = spells.stage;
  effects.play('hit', face * 14, -17, { follow: at, tint: ROSE, scale: 0.6, delay: 0.1, alpha });
  for (let i = 0; i < 3; i++) {
    effects.play('shockwave', face * (16 + i * 9), -17, {
      follow: at,
      tint: i ? 0xffe0ee : ROSE,
      rotation: Math.PI / 2,
      scale: 0.46 - i * 0.1,
      duration: 0.3,
      delay: 0.12 + i * 0.05,
      alpha,
    });
  }
  after(120, () => {
    const { x, y } = at();
    kick(face * 2, 0);
    scatterPetals(spells, x + face * 18, y - 10, 5, face, alpha);
    effects.burst('spark', x + face * 18, y - 17, 10, 190, {
      tint: 0xffe0ee,
      additive: true,
      direction: forwardAngle(face),
      spread: 1,
      lift: 0,
      gravity: 0,
      duration: 0.3,
      alpha,
    });
  });
}

/** Tiếng đàn gọi xuân: cỏ hoa nhú lên quanh chỗ đứng, đom đóm xanh bay lên. */
function castSpring(spells: SpellEffects, { at, alpha }: Cast) {
  const { effects } = spells.stage;
  const { x, y } = at();
  effects.play('springGrass', x, y + 2, { scale: 1.2, depth: 28, alpha });
  for (let i = 0; i < 16 * effects.amount; i++) {
    effects.sprite('glow', x + (Math.random() - 0.5) * 110, y - 2, {
      tint: i % 3 ? LEAF : 0xffe8a0,
      additive: true,
      scale: 0.12,
      vx: (Math.random() - 0.5) * 20,
      vy: -40 - Math.random() * 40,
      duration: 1.1,
      delay: Math.random() * 0.3,
      alpha,
    });
  }
}

/** Bảy nốt lần lượt bay vút từ mặt đàn lên trời, kéo bảy dây căng ra. */
function castSevenStrings(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, after, dim } = spells.stage;
  dim(0.42, 1.2, 0x2a1030);
  for (let i = 0; i < 7; i++) {
    after(i * 40, () => {
      const { x, y } = at();
      effects.play('musicNote', x + face * (4 + i * 2), y - 20, {
        scale: 0.7,
        scaleX: face,
        vx: face * (40 + i * 20),
        vy: -230 + i * 8,
        duration: 0.42,
        fade: 'late',
        depth: 41,
        alpha,
      });
    });
  }
}

/** Lướt như dẫm trên mặt nước: mỗi bước nở một vòng gợn, dải lụa sáng kéo dài sau gót. */
function castGlide(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, after } = spells.stage;
  const { x, y } = at();
  effects.play('waterStep', x, y + 2, { scale: 0.9, depth: 27, alpha });
  for (let i = 0; i < 7; i++) {
    after(i * 42, () => {
      const { x: footX, y: footY } = at();
      if (i % 2) effects.play('waterStep', footX - face * 4, footY + 2, { scale: 0.62, depth: 27, alpha });
      for (const height of [8, 18, 28]) {
        effects.sprite('glow', footX - face * 10, footY - height, {
          tint: height === 18 ? 0xffffff : ROSE,
          additive: true,
          scaleX: 0.9,
          scaleY: 0.1,
          duration: 0.42,
          alpha: 0.7 * alpha,
        });
      }
      scatterPetals(spells, footX, footY - 14, 1, -face, alpha);
    });
  }
}

/** Cảnh ngả tím dịu, tiếng đàn lan thành những vòng rất chậm. */
function castLullaby(spells: SpellEffects, { at, alpha }: Cast) {
  const { effects, dim } = spells.stage;
  dim(0.5, 1.8, 0x2c1c5c);
  for (let i = 0; i < 3; i++) {
    effects.play('shockwave', 0, -14, {
      follow: at,
      tint: VIOLET,
      scale: 0.7 + i * 0.4,
      duration: 0.8,
      delay: i * 0.16,
      depth: 27,
      alpha: alpha * (0.8 - i * 0.2),
    });
  }
}

/** Trời mở, hoa và nốt nhạc rơi theo tiếng đàn; màn chuỗi ngọc do sự kiện 'sanctum' thả xuống. */
function castCelestialMusic(spells: SpellEffects, { at, alpha }: Cast) {
  const { effects, dim } = spells.stage;
  dim(0.4, 1.4, 0x3c1838);
  for (let i = 0; i < 14 * effects.amount; i++) {
    effects.play(i % 3 ? 'plumPetal' : 'musicNote', (Math.random() - 0.5) * 120, -130 - Math.random() * 30, {
      follow: at,
      scale: 0.6 + Math.random() * 0.4,
      vx: (Math.random() - 0.5) * 24,
      vy: 90 + Math.random() * 40,
      spin: i % 3 ? 3 : 0,
      duration: 1.1,
      delay: Math.random() * 0.6,
      fade: 'late',
      depth: 41,
      alpha,
    });
  }
}

/** Lửa ấm xoáy quanh thân đàn, tụ thành quả cầu rồi phượng hoàng mới bay ra. */
function castPhoenixSong(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, dim } = spells.stage;
  dim(0.56, 1.3, 0x38101c);
  for (let i = 0; i < 9; i++) {
    effects.play('phoenixPlume', face * 8, -20, {
      follow: at,
      spin: 5,
      scale: 0.9,
      duration: 0.42,
      fade: 'late',
      depth: 33,
      alpha,
      orbit: { radiusX: 62, radiusY: 26, angle: (i / 9) * Math.PI * 2, speed: face * 8, shrink: 0.1 },
    });
  }
  effects.sprite('glow', face * 8, -20, {
    follow: at,
    tint: 0xffc080,
    additive: true,
    scale: 0.3,
    endScale: 7,
    duration: 0.42,
    fade: 'late',
    alpha: 0.8 * alpha,
  });
  for (let i = 0; i < 22 * effects.amount; i++) {
    effects.sprite('glow', (Math.random() - 0.5) * 70, -2 - Math.random() * 12, {
      follow: at,
      tint: i % 2 ? 0xff8a60 : 0xffe0a0,
      additive: true,
      scale: 0.15,
      vy: -90 - Math.random() * 60,
      duration: 0.5,
      delay: Math.random() * 0.3,
      alpha,
    });
  }
}
