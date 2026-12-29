# Cửu Thiên Lộ

Game nhập vai màn hình ngang chủ đề tu tiên, chạy trên trình duyệt. Hiện có 6 phái, cấp 1 đến 30, 60 nhiệm vụ chính tuyến trong 9 chương, 12 vùng đất, bốn nơi vượt ải cho 1 đến 6 người và 9 thủ lĩnh. Chơi một mình hoặc chơi mạng: tài khoản, thấy nhau trong khu, trò chuyện, tổ đội 6 người. Mỗi tài khoản có 6 nhân vật; chơi một mình cũng có 6 ô lưu trên trình duyệt.

## Chạy thử

Cần Node.js 24 trở lên.

```
npm install
npm run dev
```

Lệnh này bật cả trang web (cổng 5173) lẫn máy chủ game (cổng 2567). Mở http://localhost:5173 rồi chọn **Chơi mạng** hoặc **Chơi một mình**. Muốn thử hai người trên một máy, mở thêm một cửa sổ ẩn danh. Để chơi trên điện thoại, mở địa chỉ "Network" mà lệnh trên in ra khi hai máy cùng Wi-Fi.

| Phím         | Việc                                                 |
| ------------ | ---------------------------------------------------- |
| A D          | Di chuyển                                            |
| W hoặc Space | Nhảy, bấm hai lần khi có Khinh Công                  |
| J            | Đánh thường                                          |
| U I O, 7 8 9 | Sáu kỹ năng (hoặc phím 1 tới 6)                      |
| Y hoặc 0     | Thần thông thứ bảy, học được từ Kim Đan              |
| L            | Lướt né đòn                                          |
| E            | Nói chuyện, tương tác                                |
| G            | Tự chạy theo nhiệm vụ                                |
| T            | Bật, tắt treo máy                                    |
| Q R          | Đan dược                                             |
| F            | Ngự kiếm                                             |
| Enter        | Trò chuyện (chơi mạng)                               |
| P            | Đạo hữu: tổ đội, người ở gần, chuyển khu (chơi mạng) |

Sửa code trong `packages/server` hoặc `packages/shared` thì phải tắt và chạy lại `npm run dev`, vì máy chủ không tự nạp lại.

## Sáu phái

| Phái    | Tông môn        | Vũ khí     | Lối chơi                                                                                                                                                        |
| ------- | --------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kiếm Tu | Thiên Kiếm Tông | Kiếm       | Cận chiến, bền, đánh nhanh                                                                                                                                      |
| Cầm Tu  | Thiên Kiếm Tông | Cổ cầm     | Tầm xa, hồi máu và tăng công cho cả tổ đội, ru ngủ quái. Đòn thường trúng tích Nốt Nhạc, đủ 3 thì chiêu kế ngân lại lần nữa                                     |
| Pháp Tu | Vạn Pháp Cốc    | Trượng     | Tầm xa, đánh vùng rộng, đóng băng                                                                                                                               |
| Ảnh Tu  | Vạn Pháp Cốc    | Nguyệt nha | Cận chiến, nhanh, da mỏng. Hai lưỡi trăng khuyết có xích. Đòn thường khắc Hồn Ấn, từ sau lưng khắc gấp đôi, đủ 5 ấn thì chiêu kế là nhát kết liễu. Ẩn thân được |
| Thể Tu  | Hồng Hoang Môn  | Đại rìu    | Cận chiến, máu dày, gom và làm choáng quái. Mỗi lần trúng đòn tích một điểm Huyết Khí, đủ 5 thì chiêu kế mạnh hẳn                                               |
| Cung Tu | Hồng Hoang Môn  | Linh cung  | Bắn rất xa, chí mạng cao, máu mỏng. Càng xa càng đau; đòn thường trúng từ xa tích Tiễn Ý, chiêu kế dùng hết                                                     |

Chấm nhỏ dưới chân nhân vật là số điểm đang tích. Nhân vật đã tạo thì không đổi phái được.

Cộng nhầm điểm thì tẩy được ở bảng Nhân vật (tiềm năng) và bảng Kỹ năng, giá 100 vàng mỗi cấp. Ở Thanh Vân, Hội Tiên Phong và Vọng Hải Trấn, bảng Hành trang có thêm kho 40 ô; đồ trong kho không bị dọn hay bán.

## Bí cảnh và thủ lĩnh

Từ nhiệm vụ 27, gặp Lâm Tịch ở Hội Tiên Phong để vào Kiếm Trủng Bí Cảnh: ba phòng quái rồi tới trùm, 15 phút, ngã ba lần thì phải ra. Tổ đội vào sau sẽ nhập vào lượt đang mở; quái theo cấp của người mở cửa, càng đông người máu càng dày. Chơi mạng mà cả nhóm cùng rớt mạng thì trận đứng chờ tối đa ba phút.

Ba nơi khác mở theo truyện. Hai nơi đầu gặp ông lão giữ đèn ở Dạ Minh Đảo, nơi thứ ba gặp Lăng Vân dưới Trầm Thiên Cung:

- **Giữ hải đăng** (từ nhiệm vụ 50): năm đợt quái kéo tới ngọn đèn. Để chúng vây đèn lâu quá thì đèn tắt.
- **Ngư Tinh** (từ nhiệm vụ 52): ba phòng. Lấy sắt nung trong lò ném vào miệng cá, phá đường ra khỏi bụng cá, rồi giữ hải đăng sáng khi nó hóa gà trắng gáy giả.
- **Thận Lâu** (từ nhiệm vụ 59): trùm Huyết Nguyệt Tả Sứ biến sân đấu thành những nơi từng đánh trùm cũ rồi trốn thành một món đồ. Món nào không có bóng dưới chân là hắn.

Mỗi ngày được hai lượt, tính chung cho cả bốn nơi. Lượt vào vì nhiệm vụ thì không tính.

Chín vùng đất có một thủ lĩnh đứng ở chỗ cố định, hạ rồi ba phút sau mới hiện lại. Mỗi con có vài đòn riêng, đều báo trước bằng vòng đỏ hoặc động tác vung tay. Màu tên cho biết có nên đánh không: đỏ là nó hơn cấp bạn, vàng là ngang sức, xanh là đã dễ.

Trong một ngày, ba lần đầu hạ cùng một thủ lĩnh hoặc trùm được đủ thưởng, ba lần sau được một nửa, từ lần thứ bảy còn 20%.

## Ngũ hành

Lúc tạo nhân vật bạn chọn một linh căn. Đánh trúng con quái bị linh căn của mình khắc thì mạnh thêm 15%; dấu hệ cạnh tên quái đang nhắm sáng lên khi đó. Không có chiều bị khắc ngược.

| Linh căn | Khắc | Nét riêng                                  |
| -------- | ---- | ------------------------------------------ |
| Kim      | Mộc  | Chí mạng khoảng +5%                        |
| Mộc      | Thổ  | Mỗi 5 giây hồi 1% máu, kể cả khi đang đánh |
| Thổ      | Thủy | Phòng thủ +5%                              |
| Thủy     | Hỏa  | Linh lực +5%                               |
| Hỏa      | Kim  | Sức đánh +3%                               |

## Treo máy

Bấm T hoặc ô kiếm xoay ở cuối thanh chiêu để nhân vật tự săn quái (kể cả trên bục cao và đảo bay), nhặt đồ, uống đan và mặc đồ tốt hơn. Bảng Treo máy chọn được săn quái nào, phạm vi, chiêu được dùng, mức máu cần uống đan. Tự bấm phím thì bạn điều khiển ngay, buông ra khoảng một giây máy làm tiếp. Chuyển sang thẻ khác game vẫn chạy và tiêu đề thẻ báo số exp; đóng thẻ thì dừng.

Bí cảnh phải tự tay đánh, không treo máy được. Treo máy chỉ bấm phím thay người chơi nên không đánh nhanh hơn hay mạnh hơn, và chạy như nhau khi chơi một mình lẫn chơi mạng.

## Chạy máy chủ cho người khác vào

```
npm run build
npm start
```

Máy chủ phục vụ luôn trang web ở cổng 2567. Cấu hình bằng biến môi trường:

| Biến            | Việc                                                                                                |
| --------------- | --------------------------------------------------------------------------------------------------- |
| `PORT`          | Cổng, mặc định 2567                                                                                 |
| `DATABASE_URL`  | Địa chỉ PostgreSQL. Bỏ trống thì dùng PGlite, là PostgreSQL nhúng sẵn, lưu ở `packages/server/data` |
| `DB_DIR`        | Thư mục khác cho PGlite                                                                             |
| `TRUST_PROXY=1` | Bật khi máy chủ đứng sau một proxy, để giới hạn đăng nhập theo đúng địa chỉ người dùng              |

Khi đưa lên Internet cần đặt sau một proxy có HTTPS, vì mật khẩu được gửi qua kết nối này. Tắt bằng Ctrl+C để máy chủ lưu mọi người chơi; nếu bị tắt ngang thì mất tối đa khoảng 20 giây tiến trình.

## Đưa bản chơi một mình lên mạng

Bản này không cần máy chủ game: cả trang web lẫn chỗ lưu nhân vật nằm gọn trong gói miễn phí của Cloudflare. Không có chơi mạng, tổ đội và trò chuyện.

```
npm run build:solo
npm run tool -- check/solo-site
```

Lệnh đầu dựng trang vào `packages/client/dist-solo`, lệnh sau bấm thử trên bản vừa dựng. Đưa lên lần đầu, làm trên trang Cloudflare:

1. **Workers & Pages** → **Create application** → **GitHub**, chọn kho này.
2. Tên Worker để `cuu-thien-lo`, trùng với `wrangler.jsonc`, khác tên là dựng hỏng.
3. Lệnh dựng (build command): `npm run build:solo`. Lệnh đưa lên (deploy command): `npx wrangler deploy`.
4. **Save and Deploy**. Địa chỉ trang có dạng `cuu-thien-lo.<tên bạn đặt>.workers.dev`.

Từ đó mỗi lần đẩy lên `master` là trang tự cập nhật, nên `master` chỉ được đẩy khi chủ repo yêu cầu; việc đang làm nằm ở `develop`. Cơ sở dữ liệu tự tạo ở lần đầu, các lần sau dùng lại nhờ tên `database_name`: đừng đổi tên này, đổi là trang nối sang một kho trống.

- **Mã riêng:** mỗi nhân vật có một mã 12 chữ, hiện lúc tạo và trong Cài đặt. Sang máy khác thì chọn **Nhập mã riêng**. Ai có mã cũng lấy được nhân vật; cơ sở dữ liệu chỉ giữ dấu của mã nên mất mã thì chủ trang cũng không tìm lại được.
- **Lưu lúc nào:** trong trình duyệt như cũ, và gửi lên mạng ba phút một lần cùng lúc rời trang. Mất mạng vẫn chơi được, có mạng lại thì gửi tiếp.
- **Chơi trên nhiều máy:** tự lấy bản mới nhất. Chỉ hỏi khi hai máy đã chơi rẽ nhau, vì chọn bên nào cũng mất một đoạn.
- **Bản lưu do máy người chơi gửi lên** nên sửa được. Vì vậy nhân vật ở đây không mang sang chơi mạng.

## Phát triển

Đọc [rule.md](rule.md) trước khi sửa: cấu trúc thư mục, cách đặt tên, cách thêm quái, bản đồ, nhiệm vụ, và những gì phải chạy trước khi commit.

| Lệnh                 | Việc                                                                                            |
| -------------------- | ----------------------------------------------------------------------------------------------- |
| `npm run check`      | Chạy hết các bước kiểm tra dưới đây, phải sạch trước khi commit                                 |
| `npm test`           | Luật chơi, nội dung, máy chủ, chống gian lận, và để bot chơi hết chính tuyến                    |
| `npm run typecheck`  | Kiểm tra kiểu                                                                                   |
| `npm run lint`       | Lỗi hay gặp, độ dài file và hàm, tên một chữ, luật phụ thuộc giữa các phần                      |
| `npm run format`     | Định dạng lại code. `npm run format:check` chỉ kiểm tra                                         |
| `npm run unused`     | Tìm file, hàm, thư viện không còn ai dùng                                                       |
| `npm run build`      | Xuất bản web vào `packages/client/dist`                                                         |
| `npm run build:solo` | Xuất bản chỉ chơi một mình vào `packages/client/dist-solo`                                      |
| `npm run tool`       | In danh sách công cụ kiểm tra, đo cân bằng, chụp hình, kèm tham số. Kết quả nằm trong `output/` |

Vài công cụ hay dùng:

| Lệnh                                                       | Việc                                                                |
| ---------------------------------------------------------- | ------------------------------------------------------------------- |
| `npm run tool -- check/rules`                              | Luật chơi có đổi so với mốc đã lưu không (`check/rules save`)       |
| `npm run tool -- check/visuals`                            | Hình có đổi so với mốc đã lưu không (`check/visuals save`)          |
| `npm run tool -- check/online-ui`                          | Bấm qua mọi bảng khi chơi mạng bằng Edge ẩn, cần dựng bản web trước |
| `npm run tool -- check/phone-screens`                      | Màn điện thoại 360 tới 844: không đè nhau, chạm đúng chỗ            |
| `npm run tool -- measure/story kiem 1`                     | Thời gian, cấp, số lần ngã theo từng nhiệm vụ                       |
| `npm run tool -- measure/leaders kiem 2`                   | Độ khó của thủ lĩnh và trùm khi hơn chúng 2 cấp                     |
| `npm run tool -- measure/farm kiem 5 van_hai`              | Treo máy được bao nhiêu quái, exp, vàng mỗi giờ, bao lâu đủ bộ +12  |
| `npm run tool -- measure/dungeon the 26 ngu_tinh`          | Độ khó của một nơi vượt ải, bỏ trống tên thì là Kiếm Trủng          |
| `npm run tool -- view/map-text hac_phong`                  | In bản đồ ra chữ để xem địa hình và chỗ quái đứng                   |
| `npm run tool -- view/art-sheet mob:ngu_tinh`              | Bày các khung hình của quái, nhân vật, hiệu ứng ra một tấm          |
| `npm run tool -- view/boss-moves kiem-q52+ ngu_tinh 0,1,2` | Chụp từng thế đánh của trùm trong lúc bot đang đánh                 |

Công cụ mở trình duyệt cần máy có Microsoft Edge. Thêm `?lag=150` vào địa chỉ trang để tự thử chơi với độ trễ 150 ms.

## Cấu trúc

- `packages/shared`: luật chơi, công thức, nội dung. Không phụ thuộc phần hiển thị.
- `packages/client`: hình, tiếng, giao diện (Phaser 4). Toàn bộ hình và âm thanh do code tạo ra; chữ dùng hai phông mã nguồn mở Grenze và Charm.
- `packages/server`: máy chủ (Colyseus), tài khoản, lưu trữ.
- `packages/solo-site`: chỗ lưu nhân vật cho bản chỉ chơi một mình, chạy trên Cloudflare.
- `tools`: công cụ kiểm tra và đo đạc.
- `docs`: phân tích hai game mẫu và kế hoạch.

Chi tiết từng thư mục con ở mục 2 của [rule.md](rule.md).
