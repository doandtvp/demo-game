# Cửu Thiên Lộ

Game nhập vai màn hình ngang chủ đề tu tiên, chạy trên trình duyệt. Đây là bản demo một người chơi: cấp 1 đến 12, 21 nhiệm vụ chính tuyến, 6 bản đồ.

## Chạy thử

Cần Node.js 24 trở lên.

```
npm install
npm run dev
```

Mở http://localhost:5173. Để chơi trên điện thoại, mở địa chỉ "Network" mà lệnh trên in ra khi hai máy cùng Wi-Fi.

| Phím | Việc |
|---|---|
| A D | Di chuyển |
| W hoặc Space | Nhảy, bấm hai lần khi có Khinh Công |
| J, U I O | Đánh, kỹ năng |
| L | Lướt né đòn |
| E | Nói chuyện, tương tác |
| G | Tự chạy theo nhiệm vụ |
| Q R | Đan dược |
| F | Ngự kiếm |

## Lệnh khác

| Lệnh | Việc |
|---|---|
| `npm test` | Kiểm tra luật chơi, nội dung và để bot chơi hết chính tuyến |
| `npm run typecheck` | Kiểm tra kiểu |
| `npm run build` | Xuất bản tĩnh vào `packages/client/dist` |
| `node tools/run.mjs playthrough kiem 1` | In thời gian, cấp, số lần chết theo từng nhiệm vụ |
| `node tools/soak.mjs kiem 40` | Bot chơi trên giao diện thật bằng Edge ẩn (cần `npm run dev` đang chạy) |

## Cấu trúc

- `packages/shared`: luật chơi, công thức, nội dung. Không phụ thuộc phần hiển thị.
- `packages/client`: hình, tiếng, giao diện (Phaser 4). Toàn bộ hình và âm thanh do code tạo ra, không dùng tài nguyên bên ngoài.
- `docs`: phân tích hai game mẫu và kế hoạch.
