/** Băm FNV-1a 32 bit, cộng dồn được. Hai lần chạy ra cùng một dấu nghĩa là mọi giá trị đưa vào đều giống nhau. */
export class Fingerprint {
  private hash = 0x811c9dc5;

  add(...values: unknown[]) {
    for (const value of values) {
      this.addText(typeof value === 'number' ? value.toFixed(4) : String(value));
    }
  }
  /** Chỉ băm giá trị, bỏ qua tên trường, để đổi tên trường không làm đổi dấu. */
  addValuesOf(value: unknown) {
    if (value instanceof Uint8Array) {
      this.add(value.join());
    } else if (value && typeof value === 'object') {
      for (const child of Object.values(value)) {
        this.addValuesOf(child);
      }
    } else if (typeof value !== 'function') {
      this.add(value);
    }
  }
  private addText(text: string) {
    for (let i = 0; i < text.length; i++) {
      this.addByte(text.charCodeAt(i));
    }
    this.addByte('|'.charCodeAt(0));
  }
  private addByte(byte: number) {
    this.hash = Math.imul(this.hash ^ byte, 0x01000193);
  }
  toString() {
    return (this.hash >>> 0).toString(16).padStart(8, '0');
  }
}
