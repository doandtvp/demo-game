const HASH_START = 2166136261;
const HASH_FACTOR = 16777619;

export function hashPixels(bytes: ArrayBufferLike): string {
  let hash = HASH_START;
  for (const pixel of new Uint32Array(bytes)) {
    hash = Math.imul(hash ^ pixel, HASH_FACTOR);
  }
  return (hash >>> 0).toString(16);
}
export function hashText(text: string): string {
  let hash = HASH_START;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), HASH_FACTOR);
  }
  return (hash >>> 0).toString(16);
}
export function hashCanvas(canvas: HTMLCanvasElement): string {
  const { width, height } = canvas;
  const { data } = canvas.getContext('2d')!.getImageData(0, 0, width, height);
  return `${width}x${height}:${hashPixels(data.buffer)}`;
}
/** Đọc hình đang có trên canvas WebGL của game. */
export function hashGameCanvas(canvas: HTMLCanvasElement): string {
  const gl = (canvas.getContext('webgl2') ?? canvas.getContext('webgl')) as WebGLRenderingContext;
  const pixels = new Uint8Array(canvas.width * canvas.height * 4);
  gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  return hashPixels(pixels.buffer);
}
