# Cửu Thiên Lộ

Game nhập vai màn hình ngang chủ đề tu tiên, chạy trên trình duyệt. Hiện có cấp 1 đến 20, 36 nhiệm vụ chính tuyến trong 6 chương, 8 vùng đất, bí cảnh cho 1 đến 6 người và 6 thủ lĩnh. Chơi một mình hoặc chơi mạng: tài khoản, thấy nhau trong khu, trò chuyện, tổ đội 6 người.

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
| J | Đánh thường |
| U I O, 7 8 9 | Sáu kỹ năng (hoặc phím 1 tới 6) |
| L | Lướt né đòn |
| E | Nói chuyện, tương tác |
| G | Tự chạy theo nhiệm vụ |
| T | Bật, tắt treo máy |
| Q R | Đan dược |
| F | Ngự kiếm |
| Enter | Trò chuyện (chơi mạng) |
| P | Đạo hữu: tổ đội, người ở gần, chuyển khu (chơi mạng) |

Sửa code trong `packages/server` hoặc `packages/shared` thì phải tắt và chạy lại `npm run dev`, vì máy chủ không tự nạp lại.

## Bí cảnh và thủ lĩnh

Từ nhiệm vụ 27, gặp Lâm Tịch ở Hội Tiên Phong để vào Kiếm Trủng Bí Cảnh: ba phòng quái rồi tới trùm, 15 phút, ngã ba lần thì phải ra, mỗi ngày hai lượt. Tổ đội vào sau sẽ nhập vào lượt đang mở; quái mạnh theo cấp và số người.

Sáu vùng đất có một thủ lĩnh đứng ở chỗ cố định, hạ rồi ba phút sau mới hiện lại. Mỗi con có vài đòn riêng, đều báo trước bằng vòng đỏ hoặc động tác vung tay.

## Treo máy

Bấm T hoặc ô kiếm xoay ở cuối thanh chiêu để nhân vật tự săn quái (kể cả trên bục cao và đảo bay), nhặt đồ, uống đan và mặc đồ tốt hơn. Bảng Treo máy chọn được săn quái nào, phạm vi, chiêu được dùng, mức máu cần uống đan. Tự bấm phím thì bạn điều khiển ngay, buông ra khoảng một giây máy làm tiếp. Chuyển sang thẻ khác game vẫn chạy và tiêu đề thẻ báo số exp; đóng thẻ thì dừng.

Bí cảnh phải tự tay đánh, không treo máy được. Treo máy chỉ bấm phím thay người chơi nên không đánh nhanh hơn hay mạnh hơn, và chạy như nhau khi chơi một mình lẫn chơi mạng.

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
| `node tools/run.mjs netdeaths 75 40 kiem` | Như trên, in từng lần ngã và nguyên nhân |
| `node tools/run.mjs dun kiem 15` | Đo độ khó bí cảnh với nhân vật cấp 15 |
| `node tools/run.mjs lead kiem 2` | Đo thời gian hạ từng thủ lĩnh và trùm khi hơn chúng 2 cấp |
| `node tools/run.mjs farm kiem 0 van_hai` | Treo máy có tới và hạ được quái ở từng ổ không; thay `0` bằng `5` để đo số quái, exp, vàng mỗi giờ |
| `node tools/run.mjs mapcheck` | Tìm quái kẹt trong tường và khe hẹp trên mọi bản đồ |
| `node tools/run.mjs ascii hac_phong` | In bản đồ ra chữ để xem địa hình và chỗ quái đứng |
| `node tools/run.mjs netui` | Bấm qua mọi bảng khi chơi mạng bằng Edge ẩn (cần `npm run build` trước) |

Thêm `?lag=150` vào địa chỉ trang để tự thử chơi với độ trễ 150 ms.

## Cấu trúc

- `packages/shared`: luật chơi, công thức, nội dung. Không phụ thuộc phần hiển thị.
- `packages/client`: hình, tiếng, giao diện (Phaser 4). Toàn bộ hình và âm thanh do code tạo ra; chữ dùng hai phông mã nguồn mở Grenze và Charm. `art` vẽ nhân vật, yêu thú, cảnh, hiệu ứng; `view` cho chúng cử động; `ui/skin.ts` vẽ khung gỗ, giấy, nút và biểu tượng của giao diện, `style.css` chỉ xếp chỗ.
- `packages/server`: máy chủ (Colyseus). `zone.ts` là một khu, không biết gì về mạng; `room.ts` nối khu với người chơi; `hub.ts` lo vào ra, tổ đội, trò chuyện; `accounts.ts` lo tài khoản.
- `docs`: phân tích hai game mẫu và kế hoạch.
