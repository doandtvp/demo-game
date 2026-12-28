/** Cảnh xa ngoài khơi: mặt nước lấp loáng, đảo, rạn đá và những mảnh sao cắm dưới biển. */
import { hexWithAlpha, mixHex } from '../drawing/colors';
import type { FarScene } from './far-scenery';

/** Hình nào cũng đứng cách hai mép chừng này để dải nền ghép lặp không bị cắt đôi. */
const EDGE = 70;

export function drawHarborHorizon(scene: FarScene) {
  const { layer, pixels } = scene;
  paintGlints(scene);
  if (layer === 0) {
    drawIsland(scene, 130, 74, 26, true);
    drawIsland(scene, 330, 44, 14, false);
    drawIsland(scene, 600, 96, 34, true);
    drawLighthouse(scene, 612, 32);
  } else {
    for (const share of [0.22, 0.58, 0.84]) {
      drawReef(scene, pixels.w * share, 12 + layer * 8);
    }
  }
}

export function drawSeaHorizon(scene: FarScene) {
  const { layer, pixels, random } = scene;
  paintGlints(scene);
  if (layer === 0) {
    drawIsland(scene, 520, 60, 20, false);
    drawLighthouse(scene, 526, 19);
  }
  const count = [5, 4, 3][layer];
  for (let k = 0; k < count; k++) {
    const x = EDGE + ((k + 0.2 + random() * 0.6) * (pixels.w - EDGE * 2)) / count;
    drawFallenStar(scene, x, (34 + random() * 40) * (0.7 + layer * 0.34));
  }
  if (layer > 0) {
    drawMast(scene, pixels.w * (layer === 1 ? 0.36 : 0.7));
  }
}

/** Nhìn từ Dạ Minh Đảo: biển tối, lác đác cột buồm của những con thuyền đã tắt đèn. */
export function drawIsleHorizon(scene: FarScene) {
  const { layer, pixels } = scene;
  paintGlints(scene);
  if (layer === 0) {
    drawIsland(scene, 210, 58, 16, false);
    drawIsland(scene, 560, 84, 24, true);
    return;
  }
  for (const share of layer === 1 ? [0.2, 0.44, 0.78] : [0.32, 0.66]) {
    drawMast(scene, pixels.w * share);
  }
  drawReef(scene, pixels.w * (layer === 1 ? 0.6 : 0.86), 12 + layer * 6);
}

/** Nắng vỡ thành vệt trên mặt nước, càng gần người nhìn vệt càng dài. */
function paintGlints({ pixels, random, layer, ridgeAt, color }: FarScene) {
  const foam = mixHex(color, '#ffffff', 0.62);
  for (let x = 0; x < pixels.w; x++) {
    pixels.rect(x, ridgeAt(x), 1, 1, hexWithAlpha(foam, 0.5 + layer * 0.12));
  }
  for (let k = 0; k < 130; k++) {
    const depth = random() ** 1.7;
    const x = random() * pixels.w;
    const y = ridgeAt(x) + 3 + depth * 80;
    const length = 3 + depth * 22 * (0.6 + layer * 0.3);
    const tint = random() < 0.62 ? foam : mixHex(color, '#0a2038', 0.4);
    pixels.rect(x, y, length, 1, hexWithAlpha(tint, 0.42 - depth * 0.22));
  }
}

/** Đảo xa: lưng thoai thoải, rìa có bọt trắng. */
function drawIsland(
  { pixels, color, ridgeAt }: FarScene,
  x: number,
  halfWidth: number,
  height: number,
  isWooded: boolean,
) {
  const rock = mixHex(color, '#24465e', 0.34);
  const lit = mixHex(rock, '#ffffff', 0.2);
  for (let i = -halfWidth; i <= halfWidth; i++) {
    const share = i / halfWidth;
    const bump = Math.abs(Math.sin(i * 0.11 + x)) * 0.22 + Math.abs(Math.sin(i * 0.31)) * 0.08;
    const top = height * Math.max(0, (1 - share * share) * (0.78 + bump));
    const y = ridgeAt(x + i) - top;
    pixels.rect(x + i, y, 1, top + 1, hexWithAlpha(share < -0.1 ? lit : rock, 0.95));
    if (isWooded && i % 3 === 0 && top > 6) {
      pixels.rect(x + i - 1, y - 2, 3, 3, hexWithAlpha(mixHex(rock, '#1c5a48', 0.5), 0.95));
    }
  }
  pixels.rect(x - halfWidth - 3, ridgeAt(x), halfWidth * 2 + 6, 1, hexWithAlpha('#ffffff', 0.55));
}

/** Hải đăng Dạ Minh Đảo: nhìn từ đâu ngoài khơi cũng thấy. */
function drawLighthouse({ pixels, color, ridgeAt }: FarScene, x: number, height: number) {
  const base = ridgeAt(x) - height;
  const wall = hexWithAlpha(mixHex(color, '#ffffff', 0.5), 0.95);
  const shade = hexWithAlpha(mixHex(color, '#24465e', 0.45), 0.95);
  pixels
    .rect(x - 3, base - 22, 6, 24, wall)
    .rect(x + 1, base - 22, 2, 24, shade)
    .rect(x - 4, base - 24, 8, 2, shade)
    .rect(x - 2, base - 29, 4, 5, '#ffe9a4')
    .triangle(x - 5, base - 29, x + 5, base - 29, x, base - 35, shade)
    .ellipse(x, base - 27, 11, 8, 'rgba(255,232,160,.2)')
    .ellipse(x, base - 27, 6, 5, 'rgba(255,240,190,.3)');
}

function drawReef({ pixels, random, color, ridgeAt }: FarScene, x: number, size: number) {
  const rock = mixHex(color, '#1c3850', 0.42);
  for (let k = 0; k < 4; k++) {
    const offset = (k - 1.5) * size * 0.8;
    const height = size * (0.5 + random() * 0.9);
    const y = ridgeAt(x) + 3;
    pixels
      .triangle(x + offset - size * 0.6, y, x + offset + size * 0.6, y, x + offset - 2, y - height, rock)
      .triangle(
        x + offset - size * 0.5,
        y,
        x + offset - 2,
        y,
        x + offset - 2,
        y - height,
        mixHex(rock, '#ffffff', 0.16),
      );
  }
  pixels.rect(x - size * 2.2, ridgeAt(x) + 3, size * 4.4, 1, hexWithAlpha('#ffffff', 0.6));
}

/** Mảnh sao vỡ cắm nghiêng dưới biển, cạnh còn sáng. */
function drawFallenStar({ pixels, random, color, ridgeAt }: FarScene, x: number, height: number) {
  const rock = mixHex(color, '#1c2450', 0.5);
  const lean = (random() - 0.5) * height * 0.8;
  const halfWidth = height * (0.2 + random() * 0.12);
  const y = ridgeAt(x) + 4;
  const tipX = x + lean;
  const tipY = y - height;
  const kneeX = x + lean * 0.5 + halfWidth * 0.9;
  const kneeY = y - height * 0.52;
  pixels
    .triangle(x - halfWidth, y, x + halfWidth, y, tipX, tipY, rock)
    .triangle(x + halfWidth, y, kneeX, kneeY, tipX, tipY, rock)
    .triangle(x - halfWidth, y, x - halfWidth * 0.2, y, tipX, tipY, mixHex(rock, '#a8c8ff', 0.34))
    .line(tipX, tipY, x + halfWidth * 0.1, y - height * 0.3, hexWithAlpha('#a8f4ff', 0.6))
    .line(x + halfWidth * 0.1, y - height * 0.3, x + halfWidth * 0.5, y - 3, hexWithAlpha('#a8f4ff', 0.4))
    .ellipse(tipX, tipY + 2, 5, 5, 'rgba(170,240,255,.18)')
    .rect(x - halfWidth - 5, y - 1, halfWidth * 2 + 10, 1, hexWithAlpha('#e8fbff', 0.7));
}

/** Cột buồm của thuyền đã chìm, còn chìa lên mặt nước. */
function drawMast({ pixels, color, ridgeAt, layer }: FarScene, x: number) {
  const wood = mixHex(color, '#20161c', 0.6);
  const height = 34 + layer * 16;
  const y = ridgeAt(x) + 4;
  const tipX = x + height * 0.34;
  pixels
    .line(x, y, tipX, y - height, wood, 1 + layer)
    .line(x + height * 0.06, y - height * 0.56, x + height * 0.52, y - height * 0.66, wood, layer)
    .triangle(
      ...([x + height * 0.2, y - height * 0.6] as const),
      ...([x + height * 0.5, y - height * 0.66] as const),
      ...([x + height * 0.36, y - height * 0.2] as const),
      hexWithAlpha(mixHex(color, '#e8d8c0', 0.34), 0.9),
    )
    .rect(x - 8, y - 1, 18, 1, hexWithAlpha('#e8fbff', 0.6));
}
