/** Lỗi nói thẳng cho người chơi đọc. Mọi lỗi khác chỉ ghi vào nhật ký, không lộ ra ngoài. */
export class UserError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
