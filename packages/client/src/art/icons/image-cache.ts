const images = new Map<string, string>();

/** Hình nhỏ cho giao diện, vẽ một lần rồi lần sau lấy lại. Khóa bắt đầu bằng loại hình để không trùng nhau. */
export function cachedImage(key: string, paint: () => HTMLCanvasElement) {
  let image = images.get(key);
  if (!image) {
    image = paint().toDataURL();
    images.set(key, image);
  }
  return image;
}
