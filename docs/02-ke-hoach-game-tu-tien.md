# Kế hoạch game tu tiên (tên tạm: Cửu Thiên Lộ)

Dựa trên [phân tích 2 game mẫu](01-phan-tich-2-game-mau.md). Mọi con số cân bằng là **giá trị khởi điểm**, sẽ chỉnh sau khi chơi thử.

Tài liệu này là bức tranh chung. Việc sắp làm nằm ở [kế hoạch 1](03-ke-hoach-1-sau-phai-va-kim-dan.md) (đủ sáu phái, chương Kim Đan), rồi [kế hoạch 2](04-ke-hoach-2-vat-pham-linh-thu-toa-ky-y-phuc.md) (vật phẩm, linh thú, tọa kỵ, y phục).

## 0. Tóm tắt

- **Game gì:** nhập vai 2D màn hình ngang, nhiều người chơi, chủ đề tu tiên. Giữ khung NSO: đi cảnh, chọn phái, cường hóa, săn boss, bang hội.
- **Khác biệt:** (1) Độ kiếp là màn chơi thật. (2) Ngự kiếm phi hành mở bản đồ theo chiều dọc. (3) Bế quan cho exp khi offline (chưa làm).
- **Cách làm:** demo một người chơi trước, rồi mới tới bản nhiều người chơi. Cả hai đã xong phần kỹ thuật, nhưng chưa có người ngoài chơi thử (mục 5).
- **Công nghệ:** TypeScript toàn bộ, Phaser 4 ở máy khách, Colyseus 0.18 ở máy chủ. Chạy trên trình duyệt, sau đó đóng gói Android/iOS.

**Giả định, hãy sửa nếu sai:** một người hoặc nhóm rất nhỏ, chưa có họa sĩ, ưu tiên có bản chơi được sớm, sau này có thể phát hành tại Việt Nam.

---

## 1. Chuyển đổi chủ đề

| Game mẫu         | Game tu tiên                     | Thay đổi về lối chơi                   |
| ---------------- | -------------------------------- | -------------------------------------- |
| Trường           | Tông môn                         | Có điểm cống hiến và nhiệm vụ tông môn |
| Phái theo vũ khí | Đạo tu (Kiếm Tu, Pháp Tu...)     | Giữ cặp cận chiến / tầm xa             |
| Cấp độ           | Cảnh giới và tầng                | Mỗi 10 cấp phải đột phá                |
| Chakra           | Linh lực                         | –                                      |
| Sách võ công     | Công pháp, ngọc giản             | –                                      |
| Tốc biến         | Thân pháp, sau đó là ngự kiếm    | Bay được từ Trúc Cơ                    |
| Hang động        | Bí cảnh                          | –                                      |
| Tà Thú           | Yêu thú trấn áp                  | –                                      |
| Hóa thân         | Pháp tướng                       | Để sau, dễ làm lệch cân bằng           |
| Đá cường hóa     | Tinh thạch, luyện khí            | Có mốc an toàn và may mắn cộng dồn     |
| Gia tộc          | Bang hội (động thiên)            | –                                      |
| Điểm hiếu chiến  | Nghiệp lực                       | Nghiệp cao thì thiên kiếp khó hơn      |
| Yên / Xu / Lượng | Linh Tệ / Linh Thạch / Tiên Ngọc | Khóa / giao dịch / nạp                 |

---

## 2. Ba điểm khác biệt

### 2.1 Độ kiếp

Cuối mỗi cảnh giới, nhân vật vào màn riêng 60–90 giây:

- Vệt sáng trên đất báo trước chỗ sét đánh khoảng 0,8 giây. Người chơi chạy, nhảy, né.
- Có 3 đợt, đợt cuối kèm tâm ma: bản sao của người chơi, đánh gần hay đánh xa tùy đạo tu.
- Đan dược và pháp bảo cho thêm lá chắn (chưa làm), nhưng không thể bỏ qua màn.
- **Thất bại:** mất 10% exp của tầng hiện tại, chờ 45 giây rồi thử lại (dự tính ban đầu là 5 phút). Không bao giờ tụt cảnh giới.
- Nghiệp lực cao thì thêm sét (làm cùng PK, chưa có).
- Hiện có một lần độ kiếp, ở cấp 10. Lần thứ hai, Kim Đan kiếp, nằm trong [kế hoạch 1](03-ke-hoach-1-sau-phai-va-kim-dan.md).

### 2.2 Ngự kiếm phi hành

Mở ở Trúc Cơ (cấp 11). Bay tốn linh lực, không đánh được khi đang bay. Hiện chỉ Vân Hải Nhai cho bay, với tầng mây và đảo nổi. Vùng biển ở [kế hoạch 1](03-ke-hoach-1-sau-phai-va-kim-dan.md) sẽ là nơi thứ hai cần bay.

### 2.3 Bế quan

Khi offline, nhân vật nhận khoảng 30% exp so với đánh tay, tối đa 8 giờ mỗi ngày, không rơi đồ. Cách này đáp lại nhu cầu auto offline mà không làm loạn kinh tế. **Chưa làm.**

---

## 3. Thiết kế hệ thống

### 3.1 Cảnh giới

| Cấp     | Cảnh giới                  | Mở khóa                                                                                     |
| ------- | -------------------------- | ------------------------------------------------------------------------------------------- |
| 1–10    | Luyện Khí                  | Di chuyển, trang bị, cường hóa, chọn đạo tu                                                 |
| 11–20   | Trúc Cơ                    | Ngự kiếm, bí cảnh, bế quan (bế quan chưa làm)                                               |
| 21–30   | Kim Đan                    | Vùng biển và chiêu thứ 7 (kế hoạch 1). Boss thế giới, chợ, PvP, bang hội làm sau kế hoạch 2 |
| 31–40   | Nguyên Anh                 | Chiến trường                                                                                |
| 41–50   | Hóa Thần                   | Luyện đan nâng cao (đan cơ bản ở cấp 20, kế hoạch 2)                                        |
| 51–60   | Luyện Hư                   | Nội dung cuối của bản đầu tiên                                                              |
| Sau này | Hợp Thể, Đại Thừa, Độ Kiếp | Bản mở rộng                                                                                 |

Hiện nay cấp cao nhất là 20.

**Thời gian lên cấp (mục tiêu):** cấp 1 mất 1,5 phút, mỗi cấp sau dài hơn 12% tới cấp 20, rồi 5%.

| Tới hết cấp     | 5   | 10  | 20   | 30   | 40   | 50   | 60   |
| --------------- | --- | --- | ---- | ---- | ---- | ---- | ---- |
| Phút cho cấp đó | 2,4 | 4,2 | 12,9 | 21,0 | 34,3 | 55,8 | 91,0 |
| Tổng giờ chơi   | 0,2 | 0,4 | 1,8  | 4,6  | 9,3  | 16,8 | 29,1 |

Con số này chỉ tính thời gian đánh quái liên tục, chưa gồm nhiệm vụ, di chuyển và độ kiếp. Bot chơi hết 36 nhiệm vụ, tới cấp 20, trong 68–83 phút; người thật sẽ lâu hơn vì còn đọc lời thoại và tìm đường. Trong code, số quái cần hạ tăng 19% mỗi cấp tới cấp 20, sau đó 5%.

### 3.2 Tông môn và đạo tu

| Tông môn        | Đạo tu        | Vũ khí     | Sát thương | Vai trò                          | Kỹ năng đặc trưng             |
| --------------- | ------------- | ---------- | ---------- | -------------------------------- | ----------------------------- |
| Thiên Kiếm Tông | **Kiếm Tu** ★ | Kiếm       | Ngoại, cận | Bền, né, phản đòn                | Kiếm khí, hộ thể kiếm trận    |
| Thiên Kiếm Tông | **Cầm Tu** ★  | Cổ cầm     | Nội, xa    | Hồi máu, tăng ích                | Hồi Xuân Khúc, Sát Âm         |
| Hồng Hoang Môn  | **Thể Tu** ★  | Đại rìu    | Ngoại, cận | HP cao, choáng, giữ quái         | Chấn Địa, Toàn Phong Phủ      |
| Hồng Hoang Môn  | **Cung Tu** ★ | Linh cung  | Nội, xa    | Dồn một mục tiêu, chí mạng       | Truy Hồn Tiễn, Xạ Nhật        |
| Vạn Pháp Cốc    | **Ảnh Tu** ★  | Nguyệt nha | Ngoại, cận | Cơ động, đánh sau lưng, kết liễu | Câu Hồn, Độn Ảnh              |
| Vạn Pháp Cốc    | **Pháp Tu** ★ | Trượng     | Nội, xa    | Diện rộng, khống chế             | Hỏa cầu, băng phược, lôi trận |

★ là đạo tu đã làm, nay đủ cả sáu. Nguyệt nha là hai lưỡi trăng khuyết cầm trước nắm tay, phóng ra được bằng xích.

| Mở ở cấp      | Kiếm Tu             | Pháp Tu              | Thể Tu              | Cung Tu          | Cầm Tu            | Ảnh Tu              |
| ------------- | ------------------- | -------------------- | ------------------- | ---------------- | ----------------- | ------------------- |
| 2             | Kiếm Khí Trảm       | Hỏa Cầu Thuật        | Khai Sơn Phủ        | Truy Hồn Tiễn    | Sát Âm            | Câu Hồn             |
| 5             | Hộ Thể Kiếm Trận    | Băng Phược           | Huyền Thiết Thân    | Định Thân Tiễn   | Hồi Xuân Khúc     | Độn Ảnh             |
| 8             | Vạn Kiếm Quy Tông   | Thiên Lôi Trận       | Chấn Địa            | Xuyên Vân Tiễn   | Thất Huyền        | Nguyệt Nha Vũ       |
| 10 (tâm pháp) | Kiếm Tâm Thông Minh | Tụ Linh Quyết        | Huyền Cốt           | Ưng Nhãn         | Tri Âm            | Vô Ảnh Tâm          |
| 12            | Truy Ảnh Kiếm Bộ    | Long Quyển Phong     | Man Ngưu Xung       | Hồi Yến Bộ       | Lăng Ba           | Di Hình Hoán Vị     |
| 14 (tâm pháp) | Kim Cang Kiếm Cốt   | Nguyên Thần Ngưng Tụ | Huyết Nộ            | Phong Thể        | Thanh Tâm         | Sát Ý               |
| 15            | Ngự Kiếm Thuật      | Thuấn Di             | Toàn Phong Phủ      | Lạc Tinh Tiễn Vũ | Trấn Hồn Khúc     | Tỏa Hồn Liên        |
| 18            | Kiếm Vực            | Thiên Hỏa Lưu Tinh   | Khai Thiên Nhất Phủ | Xạ Nhật          | Cửu Tiêu Hoàn Bội | Vô Thường Đoạt Mệnh |

**Linh căn:** chọn một trong ngũ hành khi tạo nhân vật (không quay ngẫu nhiên, tránh cảnh tạo lại nhân vật nhiều lần). Kim khắc Mộc, Mộc khắc Thổ, Thổ khắc Thủy, Thủy khắc Hỏa, Hỏa khắc Kim. Khắc hệ tăng 15% sát thương, tính cả lửa cháy; không có chiều bị khắc ngược. Dấu hệ hiện cạnh tên quái đang nhắm, sáng lên khi mình khắc nó. Mỗi linh căn có một nét riêng: Kim chí mạng khoảng +5%, Mộc hồi 1% máu mỗi 5 giây kể cả khi đang đánh, Thổ phòng thủ +5%, Thủy linh lực +5%, Hỏa sức đánh +3%.

### 3.3 Chỉ số và công thức

Mỗi cấp cho 10 điểm tiềm năng vào 4 chỉ số: **Căn Cốt** (ngoại công), **Linh Lực** (nội công, MP), **Thể Phách** (HP), **Thân Pháp** (né, chính xác, chí mạng). Mỗi cấp thêm 1 điểm kỹ năng.

```
Giảm thương   = Thủ / (Thủ + 100 + 20 × cấp người đánh)     tối đa 75%
Tỉ lệ chí mạng = Chí / (Chí + 300)                          tối đa 60%
Tỉ lệ né      = Né / (Né + Chính xác người đánh + 100)      tối đa 40%
Sát thương    = Công × hệ số chiêu × (1 − Giảm thương)
                × (1,15 nếu khắc hệ) × (1,5 nếu chí mạng) × ngẫu nhiên 0,95–1,05
```

Mọi chỉ số đều có trần, nên không lặp lại tình trạng phải cắt chỉ số sau khi ra mắt. Không có "sát thương chuẩn" bỏ qua phòng thủ.

### 3.4 Trang bị và cường hóa

- **8 ô:** vũ khí, mũ, áo, quần, giày, nhẫn, ngọc bội, pháp bảo.
- **5 phẩm chất:** Phàm, Linh, Huyền, Địa, Thiên. Phẩm quyết định số dòng phụ.
- **Mốc +4, +8, +12, +16** mở dòng ẩn. Thất bại từ +5 tụt 1 cấp, nhưng **không tụt qua mốc 4, 8, 12, 14**.
- **May mắn:** mỗi lần thất bại ở một cấp, tỉ lệ cấp đó tăng thêm 20% giá trị gốc cho tới khi thành công.

| Lên cấp       | +1–4   | +5  | +6  | +7  | +8  | +9  | +10 | +11 | +12 | +13 | +14 | +15 | +16 |
| ------------- | ------ | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Tỉ lệ gốc (%) | 100–85 | 75  | 65  | 55  | 45  | 40  | 35  | 30  | 25  | 20  | 16  | 12  | 10  |

Mô phỏng 20.000 lượt, số lần ép trung bình từ +0 (trong ngoặc: 10% người xui nhất cần nhiều hơn mức này):

| Đích | Không mốc, không may mắn | Có mốc    | **Có mốc + may mắn (chọn)** |
| ---- | ------------------------ | --------- | --------------------------- |
| +8   | 18 (32)                  | 18 (32)   | **15 (23)**                 |
| +12  | 316 (705)                | 116 (238) | **59 (102)**                |
| +14  | 5.300 (12.062)           | 153 (284) | **78 (124)**                |
| +16  | trên 140.000             | 249 (430) | **114 (171)**               |

**Trong game hiện nay** (mở tới +12): đúng bảng trên. Chạy chính mã của game thì tới +8 mất 15 lần (23), tới +12 mất **59 lần (102)**. Bản v0.4 từng mất 134 lần (282), vì khi tụt cấp thì may mắn dồn ở cấp cũ bị mất; nay may mắn được nhớ riêng cho từng cấp.

Mốc và may mắn vừa giảm số lần ép, vừa kéo người xui lại gần mức trung bình, mà cảm giác hồi hộp vẫn còn. Cột đầu là tỉ lệ của ta khi bỏ hết bảo vệ, không phải số liệu của NSO.

### 3.5 Kinh tế

| Tiền       | Trong game | Nguồn                                              | Chi                           | Giao dịch      |
| ---------- | ---------- | -------------------------------------------------- | ----------------------------- | -------------- |
| Linh Tệ    | Có         | Quái, nhiệm vụ, treo thưởng, bán đồ                | Cường hóa, đan dược, tẩy điểm | Không          |
| Tinh thạch | Có         | Quái, nhiệm vụ, treo thưởng, bí cảnh, phân giải đồ | Cường hóa                     | Không          |
| Linh Thạch | Chưa       | Bí cảnh, boss, bán đồ                              | Chợ, luyện đá không khóa      | Có, phí chợ 5% |
| Tiên Ngọc  | Chưa       | Nạp, một ít từ thành tựu                           | Thời trang, tiện ích          | Không          |

Học kỹ năng chỉ tốn điểm kỹ năng, không tốn tiền. Tẩy điểm tiềm năng hoặc điểm kỹ năng tốn 100 vàng mỗi cấp cho mỗi lần.

**Giá ép từng cấp** (vàng nhân với giá của bậc: 15, 30, 45, 60, 80, 105):

| Lên cấp     | +1  | +2  | +3  | +4  | +5  | +6  | +7  | +8  | +9  | +10 | +11 | +12 |
| ----------- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Tinh thạch  | 1   | 1   | 2   | 2   | 3   | 4   | 5   | 6   | 15  | 20  | 26  | 34  |
| Vàng (phần) | 1   | 2   | 3   | 4   | 5   | 6   | 7   | 8   | 17  | 22  | 28  | 33  |

Từ +9 giá nhảy hẳn lên. Cả tám món cấp 18 lên +12 tốn trung bình 7.400 tinh thạch và 870.000 vàng, tức khoảng 15 giờ treo máy với Kiếm Tu và 20 giờ với Pháp Tu.

**Khi mở chợ (chưa làm):**

- Vật phẩm có cờ khóa giao dịch. Đồ từ nhiệm vụ luôn khóa.
- Mỗi vật phẩm có mã riêng, mọi giao dịch ghi sổ để dò lỗi nhân đồ.
- Theo dõi hằng ngày tổng Linh Thạch sinh ra và mất đi.

**Khi mở nạp tiền (chưa làm):**

- **Bán gì:** thời trang không chỉ số, ô hành trang, vé tháng tiện ích. **Không bán:** đá, trang bị, tỉ lệ ép đồ, hay bất cứ thứ gì có chỉ số.
- Y phục **kiếm trong game** thì có chỉ số nhỏ, nằm trong trần chung 12% của linh thú, tọa kỵ và y phục ([kế hoạch 2](04-ke-hoach-2-vat-pham-linh-thu-toa-ky-y-phuc.md)).

### 3.6 Nội dung và xã hội

| Hoạt động               | Trong game      | Nhịp         | Luật chính                                                                      |
| ----------------------- | --------------- | ------------ | ------------------------------------------------------------------------------- |
| Nhiệm vụ chính          | Có, 36 nhiệm vụ | Theo cấp     | Mỗi hệ thống mới có một nhiệm vụ dạy                                            |
| Lệnh treo thưởng        | Có              | Liên tục     | Mỗi lúc một lệnh: săn quái hợp cấp hoặc một thủ lĩnh                            |
| Bí cảnh                 | Có              | 2 lượt/ngày  | 1–6 người, 3 phòng và boss                                                      |
| Nhiệm vụ tông môn       | Chưa            | 10 lượt/ngày | Khoảng 20 phút là xong                                                          |
| Boss thế giới           | Chưa            | 4 lần/ngày   | 1 chủ thân, 4 phân thân ở khu khác. Quà theo đóng góp, không chỉ người kết liễu |
| Chiến trường Chính – Ma | Chưa            | 2 lần/tuần   | Điểm theo hạ gục, giữ trận nhãn, hỗ trợ                                         |
| Bang hội                | Chưa            | Liên tục     | Kho, kỹ năng bang, boss bang                                                    |
| PK và nghiệp lực        | Chưa            | Từ cấp 21    | Giết người +1, trên 14 điểm không dùng được đan dược. Bản đồ dưới cấp 20 cấm PK |
| Sự kiện                 | Chưa            | Hằng tháng   | Khuôn chung: nhặt, ghép, mốc quà, boss, mốc toàn server                         |

Mốc quà cuối của sự kiện đặt ở mức chơi khoảng 45 phút mỗi ngày là đạt mà không cần nạp.

---

## 4. Công nghệ

| Phần      | Chọn                                                                                                 | Lý do                                                                                         |
| --------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Ngôn ngữ  | TypeScript                                                                                           | Máy khách và máy chủ dùng chung công thức chiến đấu                                           |
| Máy khách | Phaser 4 (4.3.0, MIT) + Vite                                                                         | Hợp game 2D, mở trình duyệt là chơi                                                           |
| Máy chủ   | Colyseus 0.18 (0.18.30, MIT)                                                                         | Có sẵn phòng, đồng bộ, dự đoán di chuyển                                                      |
| Dữ liệu   | PostgreSQL. Khi phát triển: PGlite (PostgreSQL nhúng)                                                | Giao dịch vật phẩm cần an toàn tuyệt đối; PGlite dùng chung câu lệnh SQL mà không phải cài gì |
| Bản đồ    | Module TypeScript trong `packages/shared/src/content/maps`                                           | Còn ít map nên viết thẳng, có test kiểm tra mọi chỗ đều tới được. Chưa cần Tiled              |
| Nội dung  | Module TypeScript trong `packages/shared/src/content`. Khi có trang quản trị: JSON kiểm tra bằng Zod | Trình biên dịch bắt lỗi sai tên ngay khi sửa                                                  |
| Di động   | Capacitor                                                                                            | Đóng gói bản web thành app                                                                    |

**Phương án khác:** Unity mạnh hơn về hiệu ứng và công cụ di động, nhưng phải viết C# riêng và khó thử nhanh. Nên chuyển sang Unity nếu bạn đã quen Unity hoặc nhắm thẳng tới cửa hàng ứng dụng.

```
demo-game/
├── docs/              tài liệu
├── packages/
│   ├── shared/        công thức, luật di chuyển, nội dung game: quái, vật phẩm, nhiệm vụ, bản đồ (không phụ thuộc Phaser)
│   ├── client/        Phaser: cảnh, giao diện, âm thanh
│   └── server/        Colyseus: tài khoản, phòng, lưu trữ
└── tools/             bot chơi thử, đo cân bằng, thử tải
```

Chi tiết từng thư mục và quy chuẩn viết code nằm trong [rule.md](../rule.md).

**Nguyên tắc bắt buộc**

1. Máy chủ quyết định mọi thứ: máy khách chỉ gửi phím bấm, không gửi sát thương hay vị trí cuối.
2. Mỗi **khu** của bản đồ là một phòng Colyseus, tối đa 30 người, mỗi bản đồ tối đa 20 khu.
3. `shared` không phụ thuộc Phaser, nên bản demo offline chuyển lên máy chủ mà không phải viết lại luật.
4. Đổi đồ, tiền trong một giao dịch cơ sở dữ liệu duy nhất.

Tài liệu Colyseus nêu mức tham khảo 1.000–2.000 kết nối cho máy chủ 1 vCPU, 1 GB RAM với game **đơn giản**. Game này nặng hơn, nên đã tự đo ở M2 (mục 5).

**Cách đồng bộ đã làm ở M2**

- Máy khách gửi phím bấm, tự dự đoán chuyển động của mình rồi đối chiếu với máy chủ. Quái và người khác được vẽ trễ khoảng 0,1 giây cho mượt.
- Máy chủ chạy 60 nhịp mỗi giây, gửi 20 ảnh chụp mỗi giây, mỗi người chỉ nhận những gì ở gần. Tự viết ảnh chụp thay cho Schema của Colyseus để lọc theo tầm nhìn và theo nhiệm vụ của từng người.
- Phím chỉ được xử lý theo thời gian thực, nên gửi nhanh hơn không giúp chạy nhanh hơn.
- Nhân vật được lưu nguyên khối (jsonb). Trước khi có chợ phải tách đồ và tiền ra bảng riêng, có sổ giao dịch.
- Tổ đội và chat nằm trong bộ nhớ của một tiến trình. Muốn chạy nhiều tiến trình thì cần thêm Redis.

---

## 5. Lộ trình

Mỗi mốc có điều kiện qua. Chưa đạt thì chưa sang mốc sau.

**Tiến độ tới 30/12/2026**

| Mốc                                   | Trạng thái                                                                                     | Còn thiếu                                                                                                                                     |
| ------------------------------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| M0. Khung dự án                       | Xong                                                                                           |                                                                                                                                               |
| M1. Demo một người chơi               | Làm xong                                                                                       | 5 người ngoài chơi thử                                                                                                                        |
| M2. Nhiều người chơi                  | Làm xong phần kỹ thuật                                                                         | Người thật chơi cùng nhau, điện thoại thật, PostgreSQL cài riêng, lấy lại mật khẩu                                                            |
| M2.5. Hình ảnh, giao diện, treo máy   | Xong                                                                                           |                                                                                                                                               |
| Đại tu hình ảnh (làm xen, 30/12/2026) | Đang làm ở nhánh `dai-tu-hinh-anh`: xong giai đoạn 0, 1, làm xong giai đoạn 2 trên 8 giai đoạn | Nghiệm thu giai đoạn 2; giao diện, 19 nơi còn lại, quái và trùm, tổng duyệt. Chi tiết ở [mục 14 của kế hoạch](06-ke-hoach-dai-tu-hinh-anh.md) |
| M3. Lõi MMO                           | Đang làm. Kế hoạch 1 làm xong cả 7 giai đoạn, chương 8 và 9 chưa có người chơi thử             | Kế hoạch 2, bế quan, nhiệm vụ tông môn, boss thế giới, chợ, PK, cường hóa tới +16                                                             |
| M4, M5                                | Chưa bắt đầu                                                                                   |                                                                                                                                               |

**Chơi được tới đâu:** đủ 6 phái, 60 nhiệm vụ trong 9 chương, cấp 1–30, 12 bản đồ (9 vùng hoang, 3 nơi an toàn), 9 thủ lĩnh, 2 lần thiên kiếp, 4 nơi vượt ải hằng ngày.

**Việc còn cần làm trong kế hoạch 1**

| Việc                                 | Gồm những gì      | Tình trạng           |
| ------------------------------------ | ----------------- | -------------------- |
| Chương 8 (cấp 22–26, nhiệm vụ 44–52) | Chơi thử và góp ý | Đã gộp, chờ chơi thử |
| Chương 9 (cấp 26–30, nhiệm vụ 53–60) | Chơi thử và góp ý | Đã gộp, chờ chơi thử |

**Việc cần người thật, máy không làm thay được**

- 2–3 người ngoài chơi thử từ chương 1. Đáng xem nhất là Hắc Phong Lang Vương ở nhiệm vụ 16, nơi bot từng ngã nhiều nhất, và Trư Đại Vương, khi ngang cấp vẫn quá sức với mọi phái.
- Mở trên điện thoại thật. Tới nay mới thử bằng trình duyệt giả cỡ màn hình điện thoại.
- Nhiều người thật chơi cùng một khu.

**Thứ tự cho phần còn lại của M3**

Kế hoạch 1 và 2 chốt ngày 26/12/2026, đại tu hình ảnh chốt ngày 30/12/2026, hai bước cuối là đề xuất.

1. [Kế hoạch 1](03-ke-hoach-1-sau-phai-va-kim-dan.md): chỉ còn phần chơi thử như bảng trên.
2. [Đại tu hình ảnh](06-ke-hoach-dai-tu-hinh-anh.md): chủ repo chốt ngày 30/12/2026 là dồn hết vào việc này trước, kế hoạch 2 lùi lại.
3. [Kế hoạch 2](04-ke-hoach-2-vat-pham-linh-thu-toa-ky-y-phuc.md), sáu giai đoạn: nền và tẩy luyện, đan và linh văn, linh thú, tọa kỵ, y phục, cân lại.
4. Nhiệm vụ tông môn hằng ngày và bế quan, để ngày nào vào cũng có việc.
5. Tách đồ và tiền ra bảng riêng có sổ giao dịch, rồi mới mở chợ, boss thế giới và PK.

### M0. Khung dự án

- Git, cấu trúc thư mục, Vite + Phaser, test tự động.
- Nhân vật là khối màu, chạy nhảy trên bản đồ thử.
- **Qua khi:** gõ một lệnh là chạy; di chuyển mượt 60 FPS trên máy bạn.

### M1. Demo một người chơi (cấp 1–12)

| #   | Việc                                                      | Đạt khi                                      |
| --- | --------------------------------------------------------- | -------------------------------------------- |
| 1   | Di chuyển: chạy, nhảy, bục một chiều (đã bỏ thang)        | Không kẹt tường, không rơi khỏi map          |
| 2   | Chiến đấu: chọn mục tiêu, đánh thường, 3 kỹ năng mỗi phái | Hai phái cho cảm giác khác nhau rõ           |
| 3   | 5 loại quái, 1 boss (Hắc Phong Lang Vương)                | Boss có 2 chiêu báo trước, né được           |
| 4   | 3 bản đồ: Thanh Vân Thôn, Trúc Lâm, Hắc Phong Động        | Nối nhau bằng cổng                           |
| 5   | Lên cấp, tiềm năng, kỹ năng                               | Công thức có test                            |
| 6   | Hành trang, 8 ô trang bị, đồ rơi                          | Lưu và tải lại đúng                          |
| 7   | Cường hóa tới +8, có may mắn                              | Kết quả khớp mô phỏng                        |
| 8   | 21 nhiệm vụ chính tuyến, 4 chương                         | Người mới tự chơi được, không cần giải thích |
| 9   | **Độ kiếp** ở cấp 10                                      | Có thể thua, thua vẫn muốn thử lại           |
| 10  | Ngự kiếm, thử ở cấp 11–12                                 | Có 1 vùng chỉ bay mới tới                    |
| 11  | Điều khiển cảm ứng                                        | Chơi được trên trình duyệt điện thoại        |

- **Ngoài phạm vi M1:** online, chợ, bang, nạp tiền, 4 đạo tu còn lại.
- **Qua khi:** 5 người ngoài nhóm chơi thử, ít nhất 3 người tự chơi hết và muốn chơi tiếp. Nếu không, sửa cảm giác đánh trước.
- **Trạng thái:** bản demo đã xong, nhưng chưa có người ngoài chơi thử nên điều kiện này chưa đạt. M2 được làm trước theo yêu cầu.

### M2. Nhiều người chơi

- Tài khoản, lưu trên PostgreSQL, chuyển khu, chat, nhóm 6 người. **Đã làm xong phần kỹ thuật (25/12/2026).**
- **Qua khi:** 30 bot trong một khu vẫn ổn; chơi được với độ trễ giả lập 150 ms; sửa máy khách không tạo được đồ hay sát thương.

| Điều kiện      | Kết quả đo trên máy phát triển                                                                    |
| -------------- | ------------------------------------------------------------------------------------------------- |
| 30 bot một khu | 60 giây, không ai rớt; máy chủ dùng khoảng 31–34% một nhân CPU, 13–14 KB/giây mỗi người           |
| Độ trễ 150 ms  | Bot chơi hết 21 nhiệm vụ trong khoảng 26 phút, không lần nào bị giật lại vị trí                   |
| Sửa máy khách  | Có kiểm thử: đổi số trên máy khách, gửi lệnh giả, gửi phím nhanh gấp 10 lần đều không có tác dụng |

- **Chưa kiểm chứng:** người thật chơi cùng nhau, mạng di động thật, điện thoại thật, PostgreSQL cài riêng (mới chạy với PGlite), chạy liên tục nhiều giờ.
- **Còn thiếu:** lấy lại mật khẩu, chặn từ xấu, báo cáo người chơi.

### M2.5. Hình ảnh, giao diện, treo máy (làm thêm theo yêu cầu, 25/12/2026)

- **Hoạt ảnh:** vẽ lại nhân vật, yêu thú, trùm và người trong thôn theo khung xương có nhiều khung hình cho từng động tác; đồ đang mặc hiện ngay trên người.
- **Chiêu thức:** hiệu ứng vẽ tay từng khung thay cho hình phát sáng chồng nhau, có mức "Nhẹ máy" trong Cài đặt.
- **Giao diện:** bộ da gỗ sơn, đồng, giấy dó, mực; menu chỉ còn biểu tượng; bản đồ vẽ tay; thẻ thưởng dạng cuộn giấy.
- **Treo máy (phím T):** tự săn, nhặt, uống đan, mặc đồ, chạy tiếp khi ẩn thẻ. Chỉ đưa ra phím bấm nên máy chủ kiểm tra như người chơi thường.

| Kiểm tra                                    | Kết quả đo trên máy phát triển                |
| ------------------------------------------- | --------------------------------------------- |
| Treo máy 4 phút giả lập, 2 đạo tu, 4 bản đồ | Hạ 56–189 con, không lần nào chết             |
| Bot chơi hết 21 nhiệm vụ trên giao diện mới | Cả hai đạo tu đều xong, không lỗi trình duyệt |
| Khung hình khi treo máy (Edge ẩn, 1280×720) | Trung vị 16,7 ms, 99% dưới 34 ms              |

- **Cần để ý ở M3:** treo máy làm vàng và đồ vào nền kinh tế nhanh hơn, nên phải tính lại nguồn thu trước khi mở chợ. Người treo máy vẫn chiếm chỗ trong khu 30 người.

### M3 phần đầu. Chương 5–6, bí cảnh, thủ lĩnh (25/12/2026)

- **Truyện cấp 12–20:** 15 nhiệm vụ mới, ba vùng Hội Tiên Phong, Huyết Phong Lâm, Cổ Chiến Trường, kết bằng trận Huyết Nguyệt Hộ Pháp.
- **Bí cảnh:** Kiếm Trủng, 1–6 người, ba phòng và trùm Thủ Kiếm Giao Long, hai lượt mỗi ngày.
- **Kỹ năng:** mỗi đạo tu có 6 chiêu chủ động và 2 tâm pháp, vẽ lại toàn bộ biểu tượng. Từ Kim Đan có thêm chiêu thứ bảy (chương 7).
- **Thủ lĩnh:** 6 con, đứng chỗ cố định, có đòn riêng, có lệnh treo thưởng riêng; thêm Thiên Công Khôi Lỗi chỉ gặp trong bí cảnh.
- **Yêu thú:** thêm 6 loài cấp 13–18 và 2 trùm, vẽ nhiều chi tiết và động tác hơn; thủ lĩnh có hình riêng chứ không phóng to quái thường.
- **Khi ngã:** màn hình nhắc một việc nên làm nhất (mua đan, cộng điểm, cường hóa, hoặc mẹo với con vừa hạ mình).
- **Nhịp chơi:** lên cấp chậm hơn, quái đau hơn, đan dược hồi 8 giây. Cường hóa mở tới +12.
- **Bù trễ khi chơi mạng:** quái vung tay lâu thêm bằng độ trễ của người bị nhắm, tối đa 0,35 giây. Khi làm PK không được dùng số liệu này, vì máy khách tự khai.

| Kiểm tra                                           | Kết quả đo trên máy phát triển                                      |
| -------------------------------------------------- | ------------------------------------------------------------------- |
| Bot chơi hết 36 nhiệm vụ, 2 đạo tu, mỗi bên 2 lượt | 101–111 phút, ngã 5–9 lần (trước: 21 nhiệm vụ trong khoảng 25 phút) |
| Bí cảnh một mình, cấp 15 và 20, 24 lượt            | Thắng 21, mỗi lượt khoảng 3 phút                                    |
| Hạ thủ lĩnh khi hơn 2 cấp                          | 22–37 giây, riêng Cự Nham Tướng 47–234 giây                         |
| 40 phút đầu qua mạng giả lập, trễ khứ hồi 0–150 ms | Ngã 2–8 lần, ngang chơi một mình                                    |
| 30 bot nối thật, trễ 150 ms                        | 30% một nhân CPU, không ai rớt                                      |
| Khung hình ở ba cảnh nặng nhất (Edge ẩn, 1280×720) | Trung vị 16,7 ms, 99% dưới 18 ms                                    |

- **Chưa làm trong đợt này:** nhiệm vụ tông môn hằng ngày, bế quan, tính lại nguồn thu của treo máy, 4 đạo tu còn lại.
- **Chưa kiểm chứng:** độ khó mới đo bằng bot, chưa có người thật chơi hết chương 5–6.

### M3, mở rộng bản đồ và sửa treo máy (25/12/2026)

- **Bản đồ:** sáu vùng hoang dài thêm 30–41%, chèn thêm gò, hầm, bục cao và 6 cơ duyên mới ở giữa đường, không chỉ kéo dài đoạn bằng phẳng.
- **Yêu thú:** đông khoảng gấp đôi, từ 19–23 lên 39–48 con mỗi vùng.
- **Không còn quái kẹt trong tường:** quái bay và quái nhảy nay có va chạm với địa hình; quái to hiện ra cạnh vách thì nhích ra cho lọt thân. Bỏ hết khe hẹp dưới 5 ô giữa hai vách.
- **Treo máy:** viết lại phần tìm đường tới quái ở bục cao và đảo bay, chọn con tới được nhanh nhất, không bỏ dở giữa cú nhảy.
- **Hắc Phong Lang Vương:** giảm máu 23 → 21 và công 1,25 → 1,15 (hệ số). Ở bản đồ cũ, bầy sói cạnh cửa kéo người chơi vào đánh ở mép sân, nơi trùm khó vồ tới, nên trận dễ hơn dự tính. Bản đồ mới không còn chỗ lợi đó.

| Vùng            | Dài (ô)   | Số quái | Treo máy, con/phút: Kiếm Tu | Pháp Tu |
| --------------- | --------- | ------- | --------------------------- | ------- |
| Linh Điền       | 178 → 240 | 19 → 39 | 37 → 63                     | 42 → 61 |
| U Minh Trúc Lâm | 176 → 240 | 22 → 43 | 40 → 51                     | 37 → 35 |
| Hắc Phong Động  | 160 → 224 | 19 → 45 | 20 → 46                     | 28 → 45 |
| Vân Hải Nhai    | 142 → 200 | 19 → 48 | 12 → 32                     | 19 → 27 |
| Huyết Phong Lâm | 178 → 242 | 23 → 47 | 31 → 44                     | 27 → 36 |
| Cổ Chiến Trường | 192 → 250 | 23 → 43 | 29 → 31                     | 23 → 25 |

| Kiểm tra                                                               | Kết quả đo trên máy phát triển                                                               |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Treo máy, mỗi ổ quái thường chỉ để lại một con, 6 lượt mỗi ổ, 2 đạo tu | Hạ được 6/6 ở mọi ổ (bản cũ có ổ trên cao không bao giờ hạ được)                             |
| Thủ lĩnh khi ngang cấp, giới hạn 90 giây                               | Trư Đại Vương 1–3/6, Cự Nham Tướng 0–2/6, bốn con còn lại 6/6. Nên săn khi hơn chúng 1–2 cấp |
| Bot chơi hết 36 nhiệm vụ, 2 đạo tu, mỗi bên 3 lượt                     | 82–103 phút, ngã 1–11 lần. Nhanh hơn trước một phần vì bot nay biết độn thổ quay lại         |
| Hạ thủ lĩnh khi hơn 1 cấp                                              | Phần lớn 26–65 giây; Âm Tướng Quân và Cự Nham Tướng có lượt tới gần 2 phút                   |
| 20 người cùng treo máy một khu                                         | 0,31–0,44 → 0,37–0,46 ms mỗi nhịp máy chủ; dữ liệu mỗi người tăng 0–16%                      |
| Khung hình lúc treo máy (Edge ẩn, 1280×720)                            | Trung vị 16,7 ms, 99% dưới 18 ms                                                             |

- **Chưa kiểm chứng:** độ khó mới vẫn chỉ đo bằng bot; chưa thử trên điện thoại thật.

### M3, phần nền cho sáu phái (28/12/2026)

Giai đoạn 1 của [kế hoạch 1](03-ke-hoach-1-sau-phai-va-kim-dan.md). Chưa có phái hay chương mới, chỉ dọn chỗ cho chúng và sửa lỗi cũ.

- **Truyện:** Tô Linh và Lăng Vân rời thôn đúng lúc nên nhiệm vụ 24–36 chỉ đường đúng chỗ; Mộc Lão bán đan thay ở thôn. Vá bảy chỗ hở lời thoại; người quen nói câu khác theo từng chương.
- **Đồ đạc:** khóa được từng món; bán hoặc phân giải đồ quý thì phải bấm lần nữa.
- **Trùm và thủ lĩnh:** Hộ Pháp và Hồ Cơ đánh lâu hơn, tên đổi màu theo cấp, chỉ treo thưởng thủ lĩnh khi đã đủ cấp, thưởng giảm dần theo số lần hạ trong ngày.
- **Ngũ hành và tiền:** xem mục 3.2 và 3.5.
- **Trong code:** phái, vũ khí, tông môn, cảnh giới, độ kiếp, bí cảnh đều là bảng, thêm mới là thêm dòng. Sáu nhân vật mỗi tài khoản, sáu ô lưu khi chơi một mình. Hình trang phục không ai mặc hai phút thì xóa khỏi bộ nhớ.

| Kiểm tra                                    | Trước                       | Nay                                                             |
| ------------------------------------------- | --------------------------- | --------------------------------------------------------------- |
| Bot Kiếm Tu chơi hết 36 nhiệm vụ, 3 lượt    | 83 phút, ngã 1 lần (1 lượt) | 68–72 phút, ngã 2–3 lần. Nhanh hơn vì bớt đi lại từ nhiệm vụ 24 |
| Bot Pháp Tu, 5 lượt                         | 97 phút, ngã 9 lần (1 lượt) | 79–83 phút, ngã 3–10 lần                                        |
| Hạ Hộ Pháp khi ngang cấp                    | 34–43 giây                  | 57–68 giây                                                      |
| Hạ Hồ Cơ khi ngang cấp                      | 26–34 giây                  | 46–57 giây                                                      |
| Treo máy cấp 18, mỗi giờ, Kiếm Tu / Pháp Tu | 95.000 / 72.000 vàng        | 58.000 / 43.000 vàng                                            |
| Cả bộ +12 tính theo vàng, Kiếm Tu / Pháp Tu | 4,6 / 6 giờ                 | 15 / 20 giờ                                                     |
| 37 bộ trang phục đi qua một khu             | Giữ cả 37 hình              | Còn 1 hình sau hai phút                                         |

- **Chưa giải quyết:** Trư Đại Vương và Cự Nham Tướng vẫn quá sức khi đánh một mình ở đúng cấp của chúng, như trước. Hơn 1 cấp thì ổn: Trư Đại Vương khoảng 30 giây, Cự Nham Tướng 35–91 giây, không lần nào ngã.
- **Chưa kiểm chứng:** mọi số trên đo bằng bot; chưa thử điện thoại thật.

### M3, Thể Tu và Cung Tu (28/12/2026)

Giai đoạn 2 của [kế hoạch 1](03-ke-hoach-1-sau-phai-va-kim-dan.md).

- **Thể Tu:** đại rìu, nhát nào cũng trúng cả đám, nhịp thứ ba bổ đất và gây chảy máu. Trúng đòn tích Huyết Khí, đủ 5 điểm thì chiêu kế mạnh thêm 60%.
- **Cung Tu:** linh cung, bắn càng xa càng đau (tới +30%). Đòn thường trúng từ xa tích Tiễn Ý, mỗi điểm cho chiêu kế thêm 8%, tối đa 6 điểm.
- **Hồng Hoang Môn:** đỉnh thứ ba ở Hội Tiên Phong, có điện và sư tôn. Lời thoại đổi thành ba tông.
- **Trùm** không bị choáng hay ghim, thay vào đó giảm thủ một lúc. Thủ lĩnh vẫn bị giữ nhưng ngắn hơn quái thường.
- **Tiện ích:** tẩy điểm bằng vàng; kho 40 ô ở nơi an toàn; nút phân giải hỏi dọn nốt đồ Huyền kém hơn đồ đang mặc.
- **Lỗi cũ đã sửa:** học tâm pháp xong chỉ số không tăng ngay.

Số quái bot hạ mỗi phút khi treo máy 8 phút, ba lượt mỗi ô. Trong ngoặc là độ lệch so với trung bình Kiếm Tu và Pháp Tu; mức cho phép là 15%.

| Bản đồ, cấp         | Kiếm Tu | Pháp Tu | Thể Tu    | Cung Tu   |
| ------------------- | ------- | ------- | --------- | --------- |
| Linh Điền, 3        | 63      | 62      | 62 (−1%)  | 61 (−2%)  |
| U Minh Trúc Lâm, 7  | 50      | 38      | 45 (+2%)  | 39 (−10%) |
| Hắc Phong Động, 10  | 43      | 43      | 41 (−4%)  | 45 (+5%)  |
| Vân Hải Nhai, 12    | 29      | 27      | 28 (+1%)  | 31 (+11%) |
| Huyết Phong Lâm, 15 | 45      | 37      | 38 (−6%)  | 37 (−10%) |
| Cổ Chiến Trường, 18 | 31      | 26      | 24 (−14%) | 28 (−1%)  |

| Kiểm tra                         | Thể Tu                   | Cung Tu                  |
| -------------------------------- | ------------------------ | ------------------------ |
| Bot chơi hết 36 nhiệm vụ, 3 lượt | 80–85 phút, ngã 0–3 lần  | 83–85 phút, ngã 3–7 lần  |
| Hạ Hộ Pháp khi ngang cấp         | 58–70 giây               | 55–68 giây               |
| Hạ Hồ Cơ khi ngang cấp           | 56–68 giây               | 44–70 giây               |
| Bí cảnh cấp 15 một mình, 6 lượt  | Thắng cả 6, 181–204 giây | Thắng cả 6, 159–179 giây |

- **Chưa giải quyết:** Cự Nham Tướng khi ngang cấp vẫn khó cho phái đánh xa. Đảo của nó nhỏ, đứng sát mép thì bị hất xuống mây, trong lúc leo lên nó hồi đầy máu: bot Cung Tu và Pháp Tu cùng thua 3 trên 6 lượt. Trư Đại Vương khi ngang cấp cũng vẫn quá sức. Hơn 1 cấp thì cả hai phái mới đều thắng hết, dưới một phút.
- **Chưa kiểm chứng:** mọi số trên đo bằng bot; chưa có người chơi thử, chưa thử điện thoại thật.

### M3, Cầm Tu (28/12/2026)

Giai đoạn 3 của [kế hoạch 1](03-ke-hoach-1-sau-phai-va-kim-dan.md).

- **Cầm Tu:** cổ cầm, bắn nốt nhạc từ xa, thuộc Thiên Kiếm Tông. Đòn thường trúng tích Nốt Nhạc; đủ 3 nốt thì chiêu kế ngân lại sau 0,7 giây với một nửa sức, hồi máu cũng ngân.
- **Cho tổ đội:** Hồi Xuân Khúc hồi 16–24% máu, Cửu Tiêu Hoàn Bội dựng một vùng tám giây vừa hồi máu vừa tăng công. Chỉ mình và đồng đội đứng gần được hưởng. Hai người cùng tăng công thì lấy mức cao hơn, không cộng dồn.
- **Trấn Hồn Khúc:** ru ngủ 5 giây. Đòn đánh thức đau gấp 1,6 lần, tỉnh dậy còn chậm chân 2 giây. Trùm không ngủ mà bị giảm thủ.
- **Lời riêng:** Kiếm Tôn Vô Trần có sáu câu dành cho đệ tử cầm đàn.
- **Lỗi nặng đã sửa:** từ giai đoạn 1, người chơi không nói chuyện được với sư tôn nên phái nào cũng kẹt ở nhiệm vụ 22, chơi một mình hay chơi mạng đều vậy. Bot không phát hiện vì nó gọi thẳng vào luật, không đi qua lệnh của giao diện. Nay bot dùng đúng các lệnh đó, và công cụ chạy trên trình duyệt báo hỏng khi bot đứng im.
- **Lỗi nhỏ đã sửa:** chơi mạng, lúc sắp hồi sinh máy người chơi được báo tỉnh sớm một nhịp nên bấm chiêu hụt. Bảng Kỹ năng bị tràn nút ở mép phải.

Số quái bot hạ mỗi phút, đo như bảng trên. Mức cho phép của Cầm Tu là thấp hơn 20%.

| Bản đồ, cấp         | Cầm Tu    |
| ------------------- | --------- |
| Linh Điền, 3        | 63 (0%)   |
| U Minh Trúc Lâm, 7  | 41 (−6%)  |
| Hắc Phong Động, 10  | 46 (+8%)  |
| Vân Hải Nhai, 12    | 29 (+5%)  |
| Huyết Phong Lâm, 15 | 35 (−15%) |
| Cổ Chiến Trường, 18 | 29 (+3%)  |

| Kiểm tra                         | Cầm Tu                   |
| -------------------------------- | ------------------------ |
| Bot chơi hết 36 nhiệm vụ, 3 lượt | 77–84 phút, ngã 2–8 lần  |
| Hạ Hộ Pháp khi ngang cấp         | 59–63 giây               |
| Hạ Hồ Cơ khi ngang cấp           | 56–64 giây               |
| Hạ Cự Nham Tướng khi ngang cấp   | 77–152 giây, thắng cả 6  |
| Bí cảnh cấp 15 một mình, 6 lượt  | Thắng cả 6, 171–197 giây |

- **Chưa giải quyết:** Trư Đại Vương khi ngang cấp vẫn quá sức, bot thắng 5 trên 6 lượt nhưng ngã 2–7 lần mỗi lượt. Âm Tướng Quân thắng cả 6, có lượt ngã 6 lần.
- **Chưa kiểm chứng:** mọi số trên đo bằng bot đánh một mình. Chưa đo tổ đội có Cầm Tu nhanh hơn bao nhiêu, chưa có người chơi thử, chưa thử điện thoại thật.

### M3, Ảnh Tu (28/12/2026)

Giai đoạn 4 của [kế hoạch 1](03-ke-hoach-1-sau-phai-va-kim-dan.md). Đủ sáu phái.

- **Ảnh Tu:** đôi nguyệt nha nối xích, đánh gần và nhanh, mỏng máu, thuộc Vạn Pháp Cốc. Đòn trúng tích Hồn Ấn lên quái, đánh từ sau lưng tích gấp đôi; đủ 5 thì chiêu kế là nhát kết liễu.
- **Luôn ở sau lưng địch:** Độn Ảnh tan vào bóng để quái mất dấu, Di Hình Hoán Vị đổi chỗ ra sau lưng, Câu Hồn phóng nguyệt nha kéo quái lại gần, Tỏa Hồn Liên xích cả đám.
- **Vũ khí đổi so với kế hoạch:** liềm xích lên hình không ổn nên thay bằng đôi nguyệt nha có xích. Chiêu thức và chỉ số giữ nguyên.
- **Mỗi bậc vũ khí một dáng:** kiếm, rìu, cung, đàn và nguyệt nha có sáu dáng riêng, bậc càng cao càng lớn và cầu kỳ, không chỉ đổi màu. Trượng của Pháp Tu giữ hình cũ. Biểu tượng trong túi vẽ theo đúng dáng đó.
- **Lỗi đã sửa:** đang lướt xuyên qua quái mà vẫn giữ nút đánh thì cú lướt bị quay ngược lại. Lỗi này phái nào cũng gặp.
- **Bot chơi truyện:** trước đây bot không đánh trả khi đi tới bảng treo thưởng, có lượt Cung Tu bị quái vây ở Cổ Chiến Trường tới hết giờ. Nay bot đánh trả trên đường đi như người chơi. Luật chơi không đổi.

Số quái bot hạ mỗi phút, trung bình 3 lượt, mỗi lượt 8 phút. Mức cho phép là lệch không quá 15% so với trung bình Kiếm Tu và Pháp Tu.

| Bản đồ, cấp         | Kiếm Tu | Pháp Tu | Ảnh Tu      |
| ------------------- | ------- | ------- | ----------- |
| Linh Điền, 3        | 63,4    | 61,7    | 54,4 (−13%) |
| U Minh Trúc Lâm, 7  | 49,5    | 38,1    | 43,3 (−1%)  |
| Hắc Phong Động, 10  | 42,5    | 42,6    | 42,8 (+1%)  |
| Vân Hải Nhai, 12    | 32,3    | 26,5    | 27,0 (−8%)  |
| Huyết Phong Lâm, 15 | 43,5    | 37,2    | 38,5 (−5%)  |
| Cổ Chiến Trường, 18 | 30,0    | 25,5    | 29,5 (+6%)  |

| Kiểm tra                              | Ảnh Tu                         |
| ------------------------------------- | ------------------------------ |
| Bot chơi hết 36 nhiệm vụ, 4 lượt      | 73–74 phút, ngã 2–5 lần        |
| Hạ Hộ Pháp khi ngang cấp              | 46–57 giây                     |
| Hạ Trư Đại Vương khi ngang cấp        | 57–65 giây, không ngã 3 trên 6 |
| Hạ các thủ lĩnh còn lại khi ngang cấp | 19–82 giây                     |
| Bí cảnh cấp 15 một mình, 6 lượt       | Thắng cả 6, 141–157 giây       |

Đo lại tiền khi đã đủ sáu phái, treo máy ở Cổ Chiến Trường cấp 18. Mục tiêu là cường hóa trọn bộ +12 mất 15–20 giờ.

| Phái    | Linh tệ mỗi giờ | Tinh thạch mỗi giờ | Giờ để đủ linh tệ +12 trọn bộ |
| ------- | --------------- | ------------------ | ----------------------------- |
| Kiếm Tu | 56.293          | 938                | 15,4                          |
| Pháp Tu | 42.600          | 813                | 20,4                          |
| Thể Tu  | 50.468          | 1.065              | 17,2                          |
| Cung Tu | 46.393          | 760                | 18,7                          |
| Cầm Tu  | 60.258          | 1.158              | 14,4                          |
| Ảnh Tu  | 50.610          | 875                | 17,2                          |

- **Giảm đòn kết liễu của Ảnh Tu:** từ +60% xuống +35%. Trước đó Ảnh Tu hạ trùm và đi bí cảnh nhanh hơn trung bình Kiếm Tu và Pháp Tu 18%; nay còn 12% với trùm và 16% trong bí cảnh. Các số của Ảnh Tu ở hai bảng đầu đã đo lại sau khi giảm; bảng tiền đo lại ở mục chương 9.
- **Kiếm Tu và Pháp Tu không có phần tích lực (`charge`):** không bị thiệt. Tích lực giúp bốn phái kia hạ trùm nhanh hơn 4–13%, còn Kiếm Tu đứng thứ hai và Pháp Tu đứng thứ tư về tốc độ hạ trùm.
- **Chưa giải quyết:** Trư Đại Vương khi ngang cấp vẫn quá sức với mọi phái. Về tiền, Cầm Tu nhanh hơn mục tiêu nửa giờ, Pháp Tu chậm hơn nửa giờ; để nguyên vì lệch ít.
- **Chưa kiểm chứng:** mọi số trên đo bằng bot đánh một mình. Chưa có người chơi thử, chưa thử điện thoại thật.

### M3, chương 7: Kết Đan (28/12/2026)

Giai đoạn 5 của [kế hoạch 1](03-ke-hoach-1-sau-phai-va-kim-dan.md). Đã gộp vào `master` ngày 28/12/2026.

- **Hai bản đồ biển:** Vọng Hải Trấn là cảng cá an toàn, có quán trọ bán đan và lò rèn. Toái Tinh Hải nửa trái là bãi cạn đi bộ được, nửa phải là nước sâu, phải tới Kim Đan mới ngự kiếm qua. Sét đánh xuống biển theo nhịp.
- **Bảy nhiệm vụ 37–43:** từ hải đồ của mẹ Tô Linh tới lần kết đan trên biển. Hai nhân vật mới là Hải Bà và Lò Tám.
- **Kim Đan kiếp:** sét để lại lửa trên đất, mưa lửa chừa vài bục đá, rồi tâm ma đánh lại bằng chiêu lướt và tuyệt kỹ của chính phái mình.
- **Thủ lĩnh Ngao Đảo:** hòn đảo có rương báu là lưng rùa. Mai không đánh thủng, chỉ đánh được đầu; nước dâng thì phải leo lên xác thuyền.
- **Chiêu thứ bảy** cho cả sáu phái, hai bậc trang bị mới (cấp 21 và 26) có hình riêng, và chuyển cấp cường hóa sang món mới cùng ô.
- **Lỗi cũ đã sửa:** hai cảnh kiểm tra hình (thiên kiếp, bí cảnh) đặt nhân vật xa chỗ cần đứng nên lâu nay không diễn gì. Nay lệnh không chạy thì công cụ báo lỗi.

| Kiểm tra                                           | Kết quả                                                                     |
| -------------------------------------------------- | --------------------------------------------------------------------------- |
| Bot chơi hết 43 nhiệm vụ, sáu phái mỗi phái 1 lượt | 76–95 phút, ngã 1–8 lần, vượt cả hai lần thiên kiếp ngay lần đầu            |
| Hạ Ngao Đảo khi hơn nó 1 cấp (cấp 21)              | 38–73 giây, trung bình từng phái 44–65 giây, không ngã. Mục tiêu 45–60 giây |
| Hạ Ngao Đảo khi kém nó 1 cấp (cấp 19)              | 52–97 giây, không ngã                                                       |
| Treo máy ở Toái Tinh Hải, cấp 21                   | 21–32 con mỗi phút, không ngã, tới được mọi ổ quái kể cả Ngao Đảo           |
| Chơi mạng, bấm qua mọi bảng                        | 29 bước đều đạt                                                             |

- **Lệch mục tiêu nhẹ:** Ảnh Tu hạ Ngao Đảo nhanh hơn mục tiêu 1 giây, Thể Tu chậm hơn 5 giây; để nguyên.
- **Chưa kiểm chứng:** số ở trên đo bằng bot. Chưa có người chơi thử, chưa thử điện thoại thật.

### M3, chương 8: Đảo không ngủ (28/12/2026)

Giai đoạn 6 của [kế hoạch 1](03-ke-hoach-1-sau-phai-va-kim-dan.md). Đã gộp vào `master` ngày 28/12/2026, chưa có người chơi thử.

- **Dạ Minh Đảo:** leo dốc xoắn từ bến lên hải đăng, cao hơn là dài. Hang và rừng sâu thì tối, vòng báo đòn vẫn nhìn thấy.
- **Chín nhiệm vụ 44–52**, ba nhân vật mới: Thẩm Sương, ông lão giữ đèn, Cả Lộc.
- **Xuyên bão:** bay qua vùng sấm trong 100 giây, rơi giữa bão thì cá voi đỡ lên.
- **Giữ hải đăng:** năm đợt quái kéo tới ngọn đèn, vây lâu thì đèn tắt. Chơi lại hằng ngày, 1–6 người.
- **Thủ lĩnh Điệp Hậu:** thắp đèn mồi thì bà lao vào, cháy cánh rồi rơi xuống. Ba ngọn đèn thay nhau hồi.
- **Trùm Ngư Tinh**, ba phòng: ném sắt nung vào miệng cá, phá đường ra khỏi bụng cá, giữ hải đăng sáng khi nó hóa gà trắng gáy giả.
- **Cơ quan** (đèn mồi, lò, hải đăng) và **món cầm trên tay** là hai thứ mới của luật chơi. Ai bấm thì cả khu cùng thấy. Treo máy và bot đều biết dùng.
- **Quái mới:** Dạ Quang Điệp rắc phấn làm chậm từ trên cao; Thủy Thủ Mộng Du đi thành đàn, đánh ngã là tỉnh chứ không chết.

| Kiểm tra                                           | Kết quả                                                                                                  |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Bot chơi hết 52 nhiệm vụ, sáu phái mỗi phái 1 lượt | 125–155 phút, ngã 1–7 lần. Giữa hai nhiệm vụ của chương 8 hạ nhiều nhất 327 con                          |
| Hạ Điệp Hậu khi hơn nó 1 cấp (cấp 24)              | 29–79 giây, trung bình: Kiếm 47, Pháp 41, Thể 66, Cung 30, Cầm 45, Ảnh 43. Không ngã. Mục tiêu 45–60     |
| Hạ Điệp Hậu khi kém nó 1 cấp (cấp 22)              | 30–114 giây, 36 lượt ngã một lần                                                                         |
| Ngư Tinh đi một mình, cấp 26                       | Thắng cả 36 lượt, trung bình: Kiếm 97, Pháp 87, Thể 129, Cung 69, Cầm 113, Ảnh 106 giây. Mục tiêu 80–100 |
| Giữ hải đăng đi một mình, cấp 25                   | Thắng cả 36 lượt, 58–81 giây, không ngã                                                                  |
| Treo máy ở Dạ Minh Đảo, cấp 24                     | 32–38 con mỗi phút, không ngã, tới được mọi ổ quái                                                       |
| Bot bấm nút thật trên trình duyệt                  | Sáu phái đi hết chương 8, không kẹt, không lỗi trình duyệt                                               |
| Chơi mạng, bấm qua mọi bảng                        | 29 bước đều đạt                                                                                          |
| So với `master`                                    | Treo máy ở bảy vùng cũ và 942 hình cũ giống hệt                                                          |

- **Lệch mục tiêu:** Thể Tu lâu hơn mục tiêu ở cả hai trận (66 và 129 giây); đo mười thủ lĩnh và trùm thì phái này gần như trận nào cũng lâu nhất, nên để xem lại khi cân cấp 30 chứ không chỉnh ở trùm. Cung Tu hạ Điệp Hậu trong 30 giây, vì bà bay cao ngoài tầm kiếm mà tên vẫn bắn tới. Cầm Tu và Ảnh Tu quá mốc 100 giây một chút ở Ngư Tinh; để nguyên.
- **Lỗi đã sửa:** hộp thoại chỉ hiện một việc cho mỗi người, nên Lò Tám (vừa rèn vừa chở ra bão) và ông lão giữ đèn (mở hai nơi) làm người chơi kẹt ở nhiệm vụ 45 và 52. Test luật chơi không thấy vì bot không bấm nút thật; `check/browser-story` mới bắt được.
- **Treo máy ít lên cao:** quái ở bến đủ dày nên trong năm phút máy chỉ quanh quẩn tầng dưới cùng, giống ở Toái Tinh Hải. Muốn đánh tầng trên thì đứng ở đó rồi bật.
- **Chưa kiểm chứng:** số ở trên đo bằng bot. Chưa có người chơi thử, chưa thử điện thoại thật.

### M3, chương 9: Trời dưới đáy biển (29/12/2026)

Giai đoạn 7, giai đoạn cuối của [kế hoạch 1](03-ke-hoach-1-sau-phai-va-kim-dan.md). Đã gộp vào `master`, chưa có người chơi thử.

- **Trầm Thiên Cung:** một mảnh trời rơi xuống đáy biển, sáu tầng đi từ trên xuống. Năm cột bọt khí đẩy người chơi lên lại; tự chạy và treo máy đều biết dùng nên không phải thay bằng bục đá.
- **Tám nhiệm vụ 53–60**, nhân vật mới là Thành chủ. Đoàn thuyền ba trăm năm nằm ở đáy, nhà họ Tô đoàn tụ, Mộc Lão được về thăm.
- **Quái mới:** San Hô Vệ ngã xuống rồi mới bắn mảnh; Giao Nhân Nhạc Sư ngân thì đồng bọn lành vết thương, phải hạ trước.
- **Thủ lĩnh Giao Nhân Hậu:** bà khóc, lệ rơi vào vỏ sò đọng thành ngọc. Nhặt ngọc ném trả thì bà mất 6% máu và lặng đi một lúc.
- **Đấu Tâm Ma trong ký ức:** đánh nó đau bao nhiêu thì mình đau bấy nhiêu, thắng bằng cách đứng yên. Ngã hai lần thì sư tôn nói thẳng cách thắng. Trận này mỗi người vào riêng.
- **Trùm Huyết Nguyệt Tả Sứ:** cứ mất một phần tư máu là hắn đổi cảnh, gọi bóng một trùm cũ và giả làm một trong sáu món đồ. Món không có bóng dưới chân là hắn. Thanh máu và bản đồ nhỏ cũng giấu hắn đi.
- **Máu hai trận đã chỉnh sau khi đo:** lần đầu Tả Sứ chỉ trụ 33–59 giây và Giao Nhân Hậu 19–28 giây, bằng nửa mục tiêu.
- **Lỗi đã sửa:** tự chạy đứng giữa hai vật cần nhặt thì quay đi quay lại mãi, có lượt Cầm Tu kẹt ở nhiệm vụ 54. Điện thoại cầm dọc, từ khi có hàng nút chiêu thứ bảy, hàng nút trên cùng che mất chân nhân vật ở những vùng đất sát đáy; nay camera chừa đủ chỗ, và chữ trong nơi vượt ải không còn đè nhau.

| Kiểm tra                                           | Kết quả                                                                                                                                                    |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bot chơi hết 60 nhiệm vụ, sáu phái mỗi phái 1 lượt | 182–209 phút, lên cấp 30, ngã 2–7 lần. Giữa hai nhiệm vụ hạ nhiều nhất 329–360 con. Mục tiêu khoảng 355                                                    |
| Đoạn cấp 20–30                                     | Bot mất 118–130 phút. Mục tiêu 2,5–3 giờ                                                                                                                   |
| Hạ Giao Nhân Hậu khi hơn bà 1 cấp (cấp 28)         | 42–59 giây, trung bình: Kiếm 47, Pháp 46, Thể 51, Cung 45, Cầm 46, Ảnh 45. Không ngã. Mục tiêu 45–60                                                       |
| Hạ Giao Nhân Hậu khi kém bà 1 cấp (cấp 26)         | 44–63 giây, không ngã                                                                                                                                      |
| Tả Sứ đi một mình, cấp 30                          | Thắng cả 36 lượt, trung bình: Kiếm 84, Pháp 90, Thể 99, Cung 75, Cầm 92, Ảnh 76 giây. Thể Tu ngã một lần ở 2 lượt. Mục tiêu 80–100                         |
| Kiếm Trủng đi một mình, cấp 30                     | Thắng cả 36 lượt, 153–215 giây                                                                                                                             |
| Treo máy ở Trầm Thiên Cung, cấp 27 và 30           | 23–31 con mỗi phút, không ngã, tới được cả 14 ổ quái kể cả Giao Nhân Hậu                                                                                   |
| Bot bấm nút thật trên trình duyệt                  | Sáu phái đi hết chương 9, không kẹt, không lỗi trình duyệt                                                                                                 |
| Chơi mạng, bấm qua mọi bảng                        | 29 bước đều đạt                                                                                                                                            |
| Độ mượt                                            | Trầm Thiên Cung: giữa 16,7 ms, 99% dưới 17,1 ms. Tả Sứ đổi cảnh: khung dài nhất thường dưới 40 ms, trước khi vẽ sẵn là 90–110 ms                           |
| So với `master`                                    | 1.018 hình cũ và treo máy ở Cổ Chiến Trường giống hệt. Hình các cảnh cũ giống từng khung, trừ hai cảnh ở Dạ Minh Đảo vì có thêm cổng xuống Trầm Thiên Cung |

Đo lại tiền, treo máy ở Trầm Thiên Cung cấp 30. Mục tiêu là cường hóa trọn bộ +12 mất 15–20 giờ.

| Phái    | Linh tệ mỗi giờ | Tinh thạch mỗi giờ | Giờ để đủ linh tệ +12 trọn bộ |
| ------- | --------------- | ------------------ | ----------------------------- |
| Kiếm Tu | 80.808          | 1.200              | 17,4                          |
| Pháp Tu | 72.000          | 924                | 19,6                          |
| Thể Tu  | 79.972          | 1.336              | 17,6                          |
| Cung Tu | 82.592          | 1.376              | 17,0                          |
| Cầm Tu  | 70.976          | 988                | 19,8                          |
| Ảnh Tu  | 86.744          | 1.072              | 16,2                          |

- **Bảng tiền cấp 18 ở mục Ảnh Tu đã cũ:** đo lại ở Cổ Chiến Trường thì Kiếm 12,5, Pháp 20,4, Thể 13,3, Cung 18,3, Cầm 14,7, Ảnh 13,3 giờ. Ba phái cận chiến nhanh hơn trước vì từ chương 7 máy treo né đòn gọn hơn. Để nguyên, vì cấp 18 nay chỉ là chặng giữa.
- **Lệch mục tiêu:** Cung Tu và Ảnh Tu hạ Tả Sứ nhanh hơn mốc 80 giây chừng 5 giây; để nguyên. Đoạn cấp 20–30 ngắn hơn mục tiêu khoảng 20–60 phút khi tính bằng bot; người thật đọc thoại và tìm đường nên sẽ lâu hơn, để chờ chơi thử rồi mới chỉnh, vì muốn dài thêm thì phải cày quá 355 con.
- **Chưa kiểm chứng:** số ở trên đo bằng bot, và bot biết sẵn cách thắng Tâm Ma lẫn cách tìm Tả Sứ. Người chơi thật có tìm ra món đồ không bóng hay không thì phải chơi thử mới biết. Chưa thử điện thoại thật, chưa thử nhiều người cùng đánh Tả Sứ.

### M3, dọn trước khi mời bạn bè chơi (29/12/2026)

Rà lại từ đầu tới cuối rồi sửa. Không thêm nội dung mới.

- **Điện thoại không còn bị đóng trang:** hình của vùng đã rời được trả lại, chỉ giữ hai vùng gần nhất.
- **Một lỗi nhỏ không kéo sập cả khu:** con quái bị lỗi thì biến mất rồi mọc lại, khu vẫn lưu nhân vật đều. Máy người chơi gặp lỗi khi vẽ thì ghi lại và chơi tiếp, không đứng hình.
- **Bí cảnh:** quái theo cấp người mở cửa, trước đây theo đồng đội cao nhất đang đứng quanh đó. Lời gọi ghi rõ cấp quái và nhắc khi quá sức. Cả nhóm cùng rớt mạng thì trận đứng chờ tối đa ba phút.
- **Chơi cùng nhau:** bảng Đạo hữu có danh sách mọi người đang chơi, mời được người ở bản đồ khác.
- **Giao diện:** nút của món đang chọn luôn trong tầm mắt ở mọi cỡ màn hình; sửa dược phòng, bản đồ thế giới, bảng treo máy, màn tạo nhân vật; báo khi túi đầy; chơi một mình có nút rời game; thẻ kết truyện nói đúng chương 9.

| Kiểm tra                                                    | Trước                                    | Nay                                          |
| ----------------------------------------------------------- | ---------------------------------------- | -------------------------------------------- |
| Hình trong bộ nhớ sau khi đi hết 12 vùng (`measure/memory`) | 607 MB, vùng nào cũng cộng thêm          | Cao nhất 215 MB                              |
| Bot cấp 15 vào Kiếm Trủng, có đồng đội cấp 30 đứng ngoài    | Quái cấp 30, ngã ba lần trong 44–60 giây | Quái cấp 15, không ngã, xong sau 87–104 giây |
| Khu có một con quái ném lỗi mỗi nhịp                        | Ngừng lưu, người rớt mạng nằm lại mãi    | Vẫn lưu, vẫn dọn được                        |

**Hắc Phong Lang Vương (nhiệm vụ 16).** Từng định đòi cấp 10 mới cho đánh, đo xong thì bỏ: 12 lượt chơi từ đầu truyện, sáu phái, ngã 10 lần khi nhận ở cấp 9 và 11 lần khi nhận ở cấp 10, mà phải cày thêm khoảng 2 phút. Thứ có tác dụng là giáp. Bot đánh riêng trận này ở cấp 9, vũ khí +4, tối đa 100 giây, ba lượt mỗi ô:

| Giáp | Kiếm Tu thắng | Ảnh Tu thắng | Bốn phái còn lại |
| ---- | ------------- | ------------ | ---------------- |
| +0   | 1/3           | 0/3          | 12/12            |
| +2   | 1/3           | 0/3          | 12/12            |
| +4   | 2/3           | 2/3          | 12/12            |

Vì vậy chỉ thêm một câu của Đại Ngưu nhắc ép cả áo mũ lên +4 lúc giao nhiệm vụ.

- **Chưa giải quyết:** trận này vẫn khó với Kiếm Tu và Ảnh Tu, cần người thật chơi thử rồi mới chỉnh số.
- **Chưa kiểm chứng:** chưa thử trên điện thoại thật; độ khó vẫn đo bằng bot.

### M3. Lõi MMO (cấp 1–30)

- Đủ 6 đạo tu và cấp 30 (kế hoạch 1), vật phẩm, linh thú, tọa kỵ, y phục (kế hoạch 2).
- Bí cảnh (đã có), boss thế giới, chợ, PK và nghiệp lực, bế quan, cường hóa tới +16.
- **Qua khi:** 100.000 giao dịch ngẫu nhiên không làm sai lệch tổng tiền và đồ; không đạo tu nào thắng quá 55% trong mô phỏng PvP.

### M4. Xã hội và vận hành (cấp 1–60)

- Bang hội, chiến trường, bộ máy sự kiện, trang quản trị, theo dõi kinh tế.
- **Qua khi:** tạo được một sự kiện mới chỉ bằng cấu hình.

### M5. Thử nghiệm kín và phát hành

- Đóng gói Android/iOS, tối ưu, thử tải, pháp lý, sau cùng mới tới nạp tiền.
- **Qua khi:** đủ giấy phép và tỉ lệ quay lại ngày 1, ngày 7 đạt mức bạn đặt ra.

---

## 6. Hình ảnh và âm thanh

- **Hiện tại:** toàn bộ hình là pixel do code vẽ, phong cách chibi, chưa dùng tài nguyên ngoài.
- **Sau này:** nếu thuê vẽ thì giữ khung xương và cỡ nhân vật đang có để thay dần từng phần.
- **Ghép lớp** thân, áo, vũ khí riêng để đổi trang bị thấy ngay mà không phải vẽ lại toàn bộ.
- Khối lượng lớn nhất là hoạt ảnh của 6 đạo tu. Đây là lý do bản đầu chỉ có 2; bốn đạo tu sau dùng chung khung xương để bớt việc.

## 7. Pháp lý tại Việt Nam

Game nhiều người chơi qua máy chủ thuộc nhóm G1. Theo các bài báo về Nghị định 147/2024 (tháng 11–12/2024):

- Cần giấy phép cung cấp dịch vụ G1. Chân trang NSO còn ghi một quyết định riêng cho trò chơi, nên nhiều khả năng cần cả hai loại.
- Xác thực tài khoản bằng số điện thoại; người dưới 16 tuổi cần phụ huynh đăng ký.
- Dưới 18 tuổi: tối đa 60 phút mỗi trò và 180 phút tổng mỗi ngày.

Vì vậy thiết kế hoạt động ngày gọn trong 60 phút. Tôi chưa đọc văn bản gốc và chưa kiểm tra sửa đổi sau 2024, nên **hãy hỏi luật sư trước khi mở cho công chúng hoặc thu tiền**.

## 8. Rủi ro

| Rủi ro                    | Mức        | Cách giảm                                             |
| ------------------------- | ---------- | ----------------------------------------------------- |
| Ôm quá nhiều tính năng    | Cao        | Chỉ làm đúng danh sách của từng mốc                   |
| Đánh không vui            | Cao        | Cho người ngoài chơi thử; việc này vẫn chưa làm       |
| Thiếu hình ảnh            | Cao        | Hình do code vẽ, khung xương chung, ghép lớp          |
| Nhân đồ, gian lận         | Cao        | Máy chủ quyết định, sổ giao dịch, test ngẫu nhiên     |
| Phaser 4 còn mới          | Trung bình | Luật chơi nằm ở `shared`, đổi bộ hiển thị được        |
| Lạm phát                  | Trung bình | Tiền khóa, phí chợ, đo tiền sau các giai đoạn 1, 4, 7 |
| Chỉ số cộng thêm phình to | Trung bình | Trần chung 12% ở kế hoạch 2, có test chặn             |
| Giấy phép                 | Trung bình | Hỏi sớm, trước M4                                     |

## 9. Các quyết định lớn

| Câu hỏi                                | Kết quả                                                     |
| -------------------------------------- | ----------------------------------------------------------- |
| Web + TypeScript hay Unity?            | Đã chọn Web + TypeScript                                    |
| Hai đạo tu đầu tiên?                   | Đã chọn Kiếm Tu, Pháp Tu                                    |
| Phong cách hình?                       | Đã chọn chibi pixel, giao diện vẽ tay, ít chữ               |
| Bốn đạo tu tiếp theo và cách ghép cặp? | Đã chốt 26/12/2026, xem mục 3.2                             |
| Y phục có chỉ số không?                | Đã chốt 26/12/2026: đồ kiếm trong game có, đồ bán thì không |
| Mục tiêu học tập hay kinh doanh?       | **Còn mở**, cần trả lời trước khi làm chợ và nạp tiền       |

## Nguồn

- Công nghệ: [Colyseus netcode](https://docs.colyseus.io/netcode), [mở rộng máy chủ](https://docs.colyseus.io/scalability), [FAQ](https://docs.colyseus.io/faq). Phiên bản lấy từ npm ngày 25/12/2026.
- Pháp lý: [Tạp chí Luật sư Việt Nam](https://lsvn.vn/nguoi-duoi-18-tuoi-khong-duoc-choi-mot-game-qua-60-phut-ngay-a149774.html), [Thư viện Nhà đất](https://thuviennhadat.vn/phap-luat/gioi-han-thoi-gian-choi-game-doi-voi-nguoi-duoi-18-tuoi-603044.html), [VietnamNet](https://vietnamnet.vn/en/vietnam-tightens-online-gaming-rules-bans-casino-style-and-card-based-games-2346909.html)
