import { LEAF, ROSE, VIOLET } from '../colors';
import type { SpellEffects } from '../spell-effects';
import { drawBeam, forwardAngle } from './cast-kit';
import type { Cast, CastStyles } from './cast-kit';

export const CAM_TU_CASTS: CastStyles = {
  sat_am: { color: ROSE, circle: 'small', play: castSoundBlade },
  hoi_xuan: { color: LEAF, circle: 'big' },
  that_huyen: { color: ROSE, circle: 'big', play: castSevenStrings },
  lang_ba: { color: ROSE, play: castGlide },
  tran_hon: { color: VIOLET, circle: 'big', play: (spells, cast) => drawBeam(spells, cast, VIOLET, 0.6, 1) },
  cuu_tieu: { color: ROSE, circle: 'huge', play: castCelestialMusic },
  phuong_minh: { color: 0xffb070, circle: 'huge', play: castPhoenixSong },
};

/** Dây đàn giật mạnh: một vòng sóng dựng đứng bật ra trước mặt. */
function castSoundBlade(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, after } = spells.stage;
  effects.play('hit', face * 14, -17, { follow: at, tint: ROSE, scale: 0.6, delay: 0.1, alpha });
  effects.play('shockwave', face * 18, -17, {
    follow: at,
    tint: ROSE,
    rotation: Math.PI / 2,
    scale: 0.42,
    duration: 0.3,
    delay: 0.12,
    alpha,
  });
  after(120, () => {
    const { x, y } = at();
    effects.burst('spark', x + face * 18, y - 17, 8, 170, {
      tint: 0xffe0ee,
      additive: true,
      direction: forwardAngle(face),
      spread: 1,
      lift: 0,
      gravity: 0,
      duration: 0.3,
    });
  });
}

/** Bảy nốt lần lượt bay vút từ mặt đàn lên trời. */
function castSevenStrings(spells: SpellEffects, { at, face, alpha }: Cast) {
  for (let i = 0; i < 7; i++) {
    spells.stage.after(i * 50, () => {
      const { x, y } = at();
      spells.stage.effects.play('musicNote', x + face * (4 + i * 2), y - 20, {
        scale: 0.6,
        scaleX: face,
        vx: face * (30 + i * 14),
        vy: -190,
        duration: 0.42,
        fade: 'late',
        depth: 41,
        alpha,
      });
    });
  }
}

/** Lướt như dẫm trên mặt nước: bọt nước và vạt sáng iéo sau gót. */
function castGlide(spells: SpellEffects, { at, face, alpha }: Cast) {
  const { effects, after } = spells.stage;
  const { x, y } = at();
  spells.dust(x - face * 6, y, -face, 0.9);
  for (let i = 0; i < 6; i++) {
    after(i * 45, () => {
      const { x: footX, y: footY } = at();
      effects.sprite('glow', footX - face * 6, footY - 6, {
        tint: ROSE,
        additive: true,
        scaleX: 0.7,
        scaleY: 0.2,
        duration: 0.4,
        alpha: 0.7 * alpha,
      });
      effects.burst('dot', footX, footY - 2, 2, 60, { tint: 0xffe0ee, gravity: 160, duration: 0.4, scale: 0.5 });
    });
  }
}

/** Tiếng nhạc từ chín tầng trời rót xuống theo cột sáng. */
function castCelestialMusic(spells: SpellEffects, cast: Cast) {
  const { effects } = spells.stage;
  drawBeam(spells, { ...cast, alpha: 0.8 * cast.alpha }, ROSE, 1.1, 1.3);
  for (let i = 0; i < 9 * effects.amount; i++) {
    effects.play('musicNote', (Math.random() - 0.5) * 60, -100 - Math.random() * 30, {
      follow: cast.at,
      scale: 0.6,
      vy: 90,
      duration: 0.9,
      delay: Math.random() * 0.5,
      fade: 'late',
      alpha: cast.alpha,
    });
  }
}

/** Lửa ấm tụ quanh đàn trước khi phượng hoàng bay ra. */
function castPhoenixSong(spells: SpellEffects, cast: Cast) {
  const { at, alpha } = cast;
  const { effects } = spells.stage;
  drawBeam(spells, { ...cast, alpha: 0.6 * alpha }, 0xffb070, 1, 0.6);
  for (let i = 0; i < 20 * effects.amount; i++) {
    effects.sprite('glow', (Math.random() - 0.5) * 60, -2 - Math.random() * 12, {
      follow: at,
      tint: i % 2 ? 0xff8a60 : 0xffe0a0,
      additive: true,
      scale: 0.14,
      vy: -80 - Math.random() * 50,
      duration: 0.5,
      delay: Math.random() * 0.3,
      alpha,
    });
  }
}
