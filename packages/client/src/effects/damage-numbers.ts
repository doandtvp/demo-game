/** Con số nảy lên khi trúng đòn, hồi máu, nhận exp. */
import * as Phaser from 'phaser';

/** Chữ số vẽ tay theo ô vuông cho hợp nét pixel; các ký tự khác dùng phông chữ. */
const DIGIT_GLYPHS: Record<string, string[]> = Object.fromEntries(
  Object.entries({
    0: '.###. ##.## ##.## ##.## ##.## ##.## ##.## .###.',
    1: '..##. .###. ####. ..##. ..##. ..##. ..##. .####',
    2: '.###. ##.## ...## ..### .###. ###.. ##... #####',
    3: '####. ...## ...## .###. ...## ...## ##.## .###.',
    4: '...## ..### .#### ##.## ##### ##### ...## ...##',
    5: '##### ##... ####. ##.## ...## ...## ##.## .###.',
    6: '.###. ##... ##... ####. ##.## ##.## ##.## .###.',
    7: '##### ##### ...## ..### ..##. .###. .##.. .##..',
    8: '.###. ##.## ##.## .###. ##.## ##.## ##.## .###.',
    9: '.###. ##.## ##.## ##.## .#### ...## ...## .###.',
    '-': '.... .... .... #### #### .... .... ....',
    '+': '..... ..#.. ..#.. ##### ##### ..#.. ..#.. .....',
  }).map(([character, rows]) => [character, rows.split(' ')]),
);
const EXTRA_CHARACTERS = '.,% !exphạtHụNéThoátBCíđỡ';
const CHARACTERS = [...new Set('0123456789+-' + EXTRA_CHARACTERS)];
const MAX_NUMBERS = 40;

export interface DamageNumberStyle {
  size: number;
  /** Màu nửa trên và nửa dưới của chữ, bỏ trống bottom thì một màu. */
  top: number;
  bottom?: number;
  duration?: number;
  /** Lúc bật ra chữ to gấp mấy lần cỡ thường. */
  peakScale?: number;
  /** Đứng riêng, không xếp so le với các con số vừa hiện. */
  isolated?: boolean;
}
interface FloatingNumber {
  label: Phaser.GameObjects.BitmapText;
  age: number;
  duration: number;
  x: number;
  y: number;
  vx: number;
  peakScale: number;
}

/** Chữ số sát thương: một tấm chữ dùng chung nên trăm con số cũng chỉ là một lượt vẽ. */
export class DamageNumbers {
  private active: FloatingNumber[] = [];
  private pool: Phaser.GameObjects.BitmapText[] = [];
  private fontKey = '';
  private lastAddedAt = 0;
  /** Các con số hiện liền nhau được xếp thành bậc thang cho khỏi đè lên nhau. */
  private row = 0;
  private time = 0;
  constructor(private scene: Phaser.Scene) {}

  /** Vẽ lại bảng chữ khi mức phóng đổi. */
  buildFont(zoom: number) {
    const key = 'num' + zoom;
    if (key === this.fontKey) return;
    this.fontKey = key;
    for (const label of [...this.active.map(number => number.label), ...this.pool]) {
      label.destroy();
    }
    this.active = [];
    this.pool = [];
    if (!this.scene.cache.bitmapFont.exists(key)) {
      this.registerFont(key, drawFontSheet(zoom));
    }
  }
  private registerFont(key: string, { canvas, xml }: ReturnType<typeof drawFontSheet>) {
    const texture = this.scene.textures.addCanvas(key, canvas)!;
    texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    const document = new DOMParser().parseFromString(xml, 'text/xml');
    this.scene.cache.bitmapFont.add(key, {
      data: Phaser.GameObjects.BitmapText.ParseXMLBitmapFont(document, texture.get()),
      texture: key,
      frame: null,
    });
  }

  add(text: string, x: number, y: number, style: DamageNumberStyle) {
    const { size, top, bottom = top, duration = 0.8, peakScale = 1.35, isolated = false } = style;
    if (this.active.length > MAX_NUMBERS) {
      this.hide(this.active.shift()!);
    }
    if (!isolated) {
      this.row = this.time - this.lastAddedAt < 0.2 ? (this.row + 1) % 6 : 0;
      this.lastAddedAt = this.time;
    }
    const row = isolated ? 0 : this.row;
    const side = row % 2 ? 1 : -1;
    const label = this.pool.pop() ?? this.scene.add.bitmapText(0, 0, this.fontKey, '').setOrigin(0.5, 0.6).setDepth(70);
    label
      .setText(text)
      .setFontSize(size)
      .setTint(top, top, bottom, bottom)
      .setVisible(true)
      .setAlpha(1)
      .setPosition(x, y);
    this.active.push({
      label,
      age: 0,
      duration,
      x: x + side * Math.ceil(row / 2) * 8,
      y: y - row * 6,
      vx: isolated ? 0 : side * (6 + Math.random() * 10),
      peakScale,
    });
  }
  private hide({ label }: FloatingNumber) {
    label.setVisible(false);
    this.pool.push(label);
  }
  update(dt: number) {
    this.time += dt;
    for (const number of this.active) {
      number.age += dt;
      if (number.age >= number.duration) {
        this.hide(number);
      } else {
        placeNumber(number);
      }
    }
    this.active = this.active.filter(number => number.age < number.duration);
  }
  clear() {
    for (const number of this.active) {
      this.hide(number);
    }
    this.active = [];
  }
}

/** Bật to ra trong tích tắc, co lại cỡ thường, bay lên rồi mờ đi. */
function placeNumber({ label, age, duration, x, y, vx, peakScale }: FloatingNumber) {
  const progress = age / duration;
  const popTime = 0.09;
  const scale =
    age < popTime ? 0.4 + (peakScale - 0.4) * (age / popTime) : 1 + (peakScale - 1) * Math.exp(-(age - popTime) * 14);
  label
    .setPosition(x + vx * progress, y - 24 * (1 - (1 - progress) ** 3))
    .setScale(scale)
    .setAlpha(progress > 0.65 ? (1 - progress) / 0.35 : 1);
}

/** Vẽ mọi ký tự lên một tấm rồi mô tả vị trí từng chữ theo định dạng BMFont. */
function drawFontSheet(zoom: number) {
  const size = 16 * zoom;
  const padding = Math.ceil(zoom * 2.4);
  const dot = Math.max(1, Math.round(zoom * 1.55));
  const baseline = padding + size * 1.12;
  const lineHeight = Math.ceil(size * 1.5) + padding * 2;
  const font = `700 ${size * 1.12}px Grenze, serif`;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d')!;
  context.font = font;
  const widths = CHARACTERS.map(character => {
    const glyph = DIGIT_GLYPHS[character];
    return glyph ? (glyph[0].length + 0.6) * dot : Math.ceil(context.measureText(character).width);
  });
  canvas.width = widths.reduce((sum, width) => sum + width + padding * 2, 0);
  canvas.height = lineHeight;
  // đổi cỡ canvas làm mất mọi thiết lập nên phải đặt lại
  context.font = font;
  context.textBaseline = 'alphabetic';
  context.lineJoin = 'round';
  const gradient = context.createLinearGradient(0, lineHeight * 0.25, 0, lineHeight * 0.8);
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(0.55, '#ffffff');
  gradient.addColorStop(1, '#c4c4c4');

  let x = 0;
  const entries = CHARACTERS.map((character, i) => {
    const glyph = DIGIT_GLYPHS[character];
    if (glyph) {
      drawGlyph(context, glyph, Math.round(x + padding), Math.round(baseline - 8 * dot), dot, gradient);
    } else {
      context.lineWidth = zoom * 2.6;
      context.strokeStyle = '#1a1220';
      context.strokeText(character, x + padding, baseline + zoom * 0.5);
      context.fillStyle = gradient;
      context.fillText(character, x + padding, baseline);
    }
    const width = widths[i] + padding * 2;
    const entry = `<char id="${character.charCodeAt(0)}" x="${x}" y="0" width="${width}" height="${lineHeight}" xoffset="0" yoffset="0" xadvance="${widths[i] + zoom * 0.4}"/>`;
    x += width;
    return entry;
  });
  const header = `<info face="n" size="${size}"/><common lineHeight="${lineHeight}"/>`;
  const xml = `<font>${header}<chars count="${CHARACTERS.length}">${entries.join('')}</chars></font>`;
  return { canvas, xml };
}

/** Vẽ một chữ số bằng các ô vuông: hai lớp viền tối rồi tới lớp sáng. */
function drawGlyph(
  context: CanvasRenderingContext2D,
  glyph: string[],
  left: number,
  top: number,
  dot: number,
  fill: CanvasGradient,
) {
  const outline = dot * 0.75;
  const drawDots = (offsetY: number, grow: number) =>
    glyph.forEach((line, row) =>
      [...line].forEach((cell, column) => {
        if (cell !== '#') return;
        const x = left + column * dot - grow;
        const y = top + row * dot + offsetY - grow;
        context.fillRect(x, y, dot + grow * 2, dot + grow * 2);
      }),
    );
  context.fillStyle = '#1c0f0a';
  drawDots(0, outline);
  drawDots(dot * 0.7, outline);
  context.fillStyle = fill;
  drawDots(0, 0);
}
