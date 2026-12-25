# Cửu Thiên Lộ

Game nhập vai màn hình ngang chủ đề tu tiên, chạy trên trình duyệt. Bản demo có cấp 1 đến 12, 21 nhiệm vụ chính tuyến, 6 bản đồ. Chơi một mình hoặc chơi mạng: tài khoản, thấy nhau trong khu, trò chuyện, tổ đội 6 người.

## Chạy thử

Cần Node.js 24 trở lên.

```
npm install
npm run dev
```

Lệnh này bật cả trang web (cổng 5173) lẫn máy chủ game (cổng 2567). Mở http://localhost:5173 rồi chọn **Chơi mạng** hoặc **Chơi một mình**. Muốn thử hai người trên một máy, mở thêm một cửa sổ ẩn danh. Để chơi trên điện thoại, mở địa chỉ "Network" mà lệnh trên in ra khi hai máy cùng Wi-Fi.

| Phím | Việc |
|---|---|
| A D | Di chuyển |
| W hoặc Space | Nhảy, bấm hai lần khi có Khinh Công |
| J, U I O | Đánh, kỹ năng |
| L | Lướt né đòn |
| E | Nói chuyện, tương tác |
| G | Tự chạy theo nhiệm vụ |
| T | Bật, tắt treo máy |
| Q R | Đan dược |
| F | Ngự kiếm |
| Enter | Trò chuyện (chơi mạng) |
| P | Đạo hữu: tổ đội, người ở gần, chuyển khu (chơi mạng) |

Sửa code trong `packages/server` hoặc `packages/shared` thì phải tắt và chạy lại `npm run dev`, vì máy chủ không tự nạp lại.

## Treo máy

Bấm T hoặc ô kiếm xoay ở cuối thanh chiêu để nhân vật tự săn quái, nhặt đồ, uống đan và mặc đồ tốt hơn. Bảng Treo máy chọn được săn quái nào, phạm vi, chiêu được dùng, mức máu cần uống đan. Tự bấm phím thì bạn điều khiển ngay, buông ra khoảng một giây máy làm tiếp. Chuyển sang thẻ khác game vẫn chạy và tiêu đề thẻ báo số exp; đóng thẻ thì dừng.

Treo máy chỉ bấm phím thay người chơi nên không đánh nhanh hơn hay mạnh hơn, và chạy như nhau khi chơi một mình lẫn chơi mạng.

## Chạy máy chủ cho người khác vào

```
npm run build
npm start
```

Máy chủ phục vụ luôn trang web ở cổng 2567. Cấu hình bằng biến môi trường:

| Biến | Việc |
|---|---|
| `PORT` | Cổng, mặc định 2567 |
| `DATABASE_URL` | Địa chỉ PostgreSQL. Bỏ trống thì dùng PGlite, là PostgreSQL nhúng sẵn, lưu ở `packages/server/data` |
| `DB_DIR` | Thư mục khác cho PGlite |
| `TRUST_PROXY=1` | Bật khi máy chủ đứng sau một proxy, để giới hạn đăng nhập theo đúng địa chỉ người dùng |

Khi đưa lên Internet cần đặt sau một proxy có HTTPS, vì mật khẩu được gửi qua kết nối này. Tắt bằng Ctrl+C để máy chủ lưu mọi người chơi; nếu bị tắt ngang thì mất tối đa khoảng 20 giây tiến trình.

## Lệnh khác

| Lệnh | Việc |
|---|---|
| `npm test` | Kiểm tra luật chơi, nội dung, máy chủ, chống gian lận và để bot chơi hết chính tuyến |
| `npm run typecheck` | Kiểm tra kiểu |
| `npm run build` | Xuất bản tĩnh vào `packages/client/dist` |
| `node tools/run.mjs playthrough kiem 1` | In thời gian, cấp, số lần chết theo từng nhiệm vụ |
| `node tools/soak.mjs kiem 40` | Bot chơi trên giao diện thật bằng Edge ẩn (cần `npm run dev` đang chạy) |
| `node tools/run.mjs load 30 60 150` | Đo tải: 30 bot, 60 giây, độ trễ khứ hồi 150 ms |
| `node tools/run.mjs netsim 75 28 1` | Bot chơi hết chính tuyến qua mạng giả lập, độ trễ một chiều 75 ms |
| `node tools/run.mjs netui` | Bấm qua mọi bảng khi chơi mạng bằng Edge ẩn (cần `npm run build` trước) |

Thêm `?lag=150` vào địa chỉ trang để tự thử chơi với độ trễ 150 ms.

## Cấu trúc

- `packages/shared`: luật chơi, công thức, nội dung. Không phụ thuộc phần hiển thị.
- `packages/client`: hình, tiếng, giao diện (Phaser 4). Toàn bộ hình và âm thanh do code tạo ra; chữ dùng hai phông mã nguồn mở Grenze và Charm. `art` vẽ nhân vật, yêu thú, cảnh, hiệu ứng; `view` cho chúng cử động; `ui/skin.ts` vẽ khung gỗ, giấy, nút và biểu tượng của giao diện, `style.css` chỉ xếp chỗ.
- `packages/server`: máy chủ (Colyseus). `zone.ts` là một khu, không biết gì về mạng; `room.ts` nối khu với người chơi; `hub.ts` lo vào ra, tổ đội, trò chuyện; `accounts.ts` lo tài khoản.
- `docs`: phân tích hai game mẫu và kế hoạch.
