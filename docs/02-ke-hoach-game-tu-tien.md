# Kế hoạch game tu tiên (tên tạm: Cửu Thiên Lộ)

Dựa trên [phân tích 2 game mẫu](01-phan-tich-2-game-mau.md). Mọi con số cân bằng là **giá trị khởi điểm**, sẽ chỉnh sau khi chơi thử.

## 0. Tóm tắt

- **Game gì:** nhập vai 2D màn hình ngang, nhiều người chơi, chủ đề tu tiên. Giữ khung NSO: đi cảnh, chọn phái, cường hóa, săn boss, bang hội.
- **Khác biệt:** (1) Độ kiếp là màn chơi thật. (2) Ngự kiếm phi hành mở bản đồ theo chiều dọc. (3) Bế quan cho exp khi offline.
- **Cách làm:** bản demo một người chơi trước. Nếu đánh quái và độ kiếp chưa vui thì chỉnh tiếp, chưa làm online.
- **Công nghệ:** TypeScript toàn bộ, Phaser 4 ở máy khách, Colyseus 0.18 ở máy chủ. Chạy trên trình duyệt, sau đó đóng gói Android/iOS.

**Giả định, hãy sửa nếu sai:** một người hoặc nhóm rất nhỏ, chưa có họa sĩ, ưu tiên có bản chơi được sớm, sau này có thể phát hành tại Việt Nam.

---

## 1. Chuyển đổi chủ đề

| Game mẫu | Game tu tiên | Thay đổi về lối chơi |
|---|---|---|
| Trường | Tông môn | Có điểm cống hiến và nhiệm vụ tông môn |
| Phái theo vũ khí | Đạo tu (Kiếm Tu, Pháp Tu...) | Giữ cặp cận chiến / tầm xa |
| Cấp độ | Cảnh giới và tầng | Mỗi 10 cấp phải đột phá |
| Chakra | Linh lực | – |
| Sách võ công | Công pháp, ngọc giản | – |
| Tốc biến | Thân pháp, sau đó là ngự kiếm | Bay được từ Trúc Cơ |
| Hang động | Bí cảnh | – |
| Tà Thú | Yêu thú trấn áp | – |
| Hóa thân | Pháp tướng | Để sau, dễ làm lệch cân bằng |
| Đá cường hóa | Linh tinh, luyện khí | Có mốc an toàn và may mắn cộng dồn |
| Gia tộc | Bang hội (động thiên) | – |
| Điểm hiếu chiến | Nghiệp lực | Nghiệp cao thì thiên kiếp khó hơn |
| Yên / Xu / Lượng | Linh Tệ / Linh Thạch / Tiên Ngọc | Khóa / giao dịch / nạp |

---

## 2. Ba điểm khác biệt

### 2.1 Độ kiếp
Cuối mỗi cảnh giới, nhân vật vào màn riêng 60–90 giây:
- Vệt sáng trên đất báo trước chỗ sét đánh khoảng 0,8 giây. Người chơi chạy, nhảy, né.
- Có 3 đợt, đợt cuối kèm tâm ma: bản sao dùng kỹ năng của chính người chơi.
- Đan dược và pháp bảo cho thêm lá chắn, nhưng không thể bỏ qua màn.
- **Thất bại:** mất 10% exp của tầng hiện tại, chờ 5 phút rồi thử lại (bản demo rút còn 45 giây). Không bao giờ tụt cảnh giới.
- Nghiệp lực cao thì thêm sét.

### 2.2 Ngự kiếm phi hành
Mở ở Trúc Cơ (cấp 11). Bay tốn linh lực, không đánh được khi đang bay. Bản đồ có tầng mây, đảo nổi, động ẩn. Bản đồ cũ vì vậy có lý do để quay lại.

### 2.3 Bế quan
Khi offline, nhân vật nhận khoảng 30% exp so với đánh tay, tối đa 8 giờ mỗi ngày, không rơi đồ. Cách này đáp lại nhu cầu auto offline mà không làm loạn kinh tế.

---

## 3. Thiết kế hệ thống

### 3.1 Cảnh giới

| Cấp | Cảnh giới | Mở khóa |
|---|---|---|
| 1–10 | Luyện Khí | Di chuyển, trang bị, cường hóa, chọn đạo tu |
| 11–20 | Trúc Cơ | Ngự kiếm, bí cảnh, bế quan |
| 21–30 | Kim Đan | Bang hội, chợ, PvP |
| 31–40 | Nguyên Anh | Chiến trường, boss thế giới |
| 41–50 | Hóa Thần | Luyện đan nâng cao |
| 51–60 | Luyện Hư | Nội dung cuối của bản đầu tiên |
| Sau này | Hợp Thể, Đại Thừa, Độ Kiếp | Bản mở rộng |

**Thời gian lên cấp:** cấp 1 mất 1,5 phút, mỗi cấp sau dài hơn 12% tới cấp 20, rồi 5%.

| Tới hết cấp | 5 | 10 | 20 | 30 | 40 | 50 | 60 |
|---|---|---|---|---|---|---|---|
| Phút cho cấp đó | 2,4 | 4,2 | 12,9 | 21,0 | 34,3 | 55,8 | 91,0 |
| Tổng giờ chơi | 0,2 | 0,4 | 1,8 | 4,6 | 9,3 | 16,8 | 29,1 |

Con số này chỉ tính thời gian đánh quái liên tục, chưa gồm nhiệm vụ, di chuyển và độ kiếp.

### 3.2 Tông môn và đạo tu

| Tông môn | Đạo tu | Sát thương | Vai trò | Kỹ năng đặc trưng |
|---|---|---|---|---|
| Thiên Kiếm Tông | **Kiếm Tu** ★ | Ngoại, cận | Bền, né, phản đòn | Kiếm khí, hộ thể kiếm trận |
| Thiên Kiếm Tông | Phi Kiếm Tu | Nội, xa | Tốc độ, chí mạng | Phi kiếm truy đuổi |
| Vạn Pháp Cốc | **Pháp Tu** ★ | Nội, xa | Diện rộng, khống chế | Hỏa cầu, băng phược, lôi trận |
| Vạn Pháp Cốc | Ảnh Tu | Ngoại, cận | Cơ động, khống chế | Độn thuật, tàn ảnh |
| Huyền Thể Môn | Thể Tu | Ngoại, cận | HP cao, choáng | Chấn địa, kim thân |
| Huyền Thể Môn | Cầm Tu | Nội, xa | Hồi máu, tăng ích | Khúc hồi xuân, sát âm |

★ là hai đạo tu trong bản demo: khác nhau nhiều nhất, nên thử được cả hai kiểu chơi.

**Linh căn:** chọn một trong ngũ hành khi tạo nhân vật (không quay ngẫu nhiên, tránh cảnh tạo lại nhân vật nhiều lần). Kim khắc Mộc, Mộc khắc Thổ, Thổ khắc Thủy, Thủy khắc Hỏa, Hỏa khắc Kim. Khắc hệ tăng 15% sát thương.

### 3.3 Chỉ số và công thức

Mỗi cấp cho 10 điểm tiềm năng vào 4 chỉ số: **Căn Cốt** (ngoại công), **Linh Lực** (nội công, MP), **Thể Phách** (HP), **Thân Pháp** (né, chính xác). Mỗi cấp thêm 1 điểm kỹ năng.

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

| Lên cấp | +1–4 | +5 | +6 | +7 | +8 | +9 | +10 | +11 | +12 | +13 | +14 | +15 | +16 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Tỉ lệ gốc (%) | 100–85 | 75 | 65 | 55 | 45 | 40 | 35 | 30 | 25 | 20 | 16 | 12 | 10 |

Mô phỏng 20.000 lượt, số lần ép trung bình từ +0 (trong ngoặc: 10% người xui nhất cần nhiều hơn mức này):

| Đích | Không mốc, không may mắn | Có mốc | **Có mốc + may mắn (chọn)** |
|---|---|---|---|
| +8 | 18 (32) | 18 (32) | **15 (23)** |
| +12 | 316 (705) | 116 (238) | **59 (102)** |
| +14 | 5.300 (12.062) | 153 (284) | **78 (124)** |
| +16 | trên 140.000 | 249 (430) | **114 (171)** |

Mốc và may mắn vừa giảm số lần ép, vừa kéo người xui lại gần mức trung bình, mà cảm giác hồi hộp vẫn còn. Cột đầu là tỉ lệ của ta khi bỏ hết bảo vệ, không phải số liệu của NSO.

### 3.5 Kinh tế

| Tiền | Nguồn | Chi | Giao dịch |
|---|---|---|---|
| Linh Tệ | Quái, nhiệm vụ | Cường hóa, thuốc, học kỹ năng | Không |
| Linh Thạch | Bí cảnh, boss, bán đồ | Chợ, luyện đá không khóa | Có, phí chợ 5% |
| Tiên Ngọc | Nạp, một ít từ thành tựu | Thời trang, tiện ích | Không |

- Vật phẩm có cờ khóa. Đồ từ nhiệm vụ luôn khóa.
- Mỗi vật phẩm có mã riêng, mọi giao dịch ghi sổ để dò lỗi nhân đồ.
- Theo dõi hằng ngày tổng Linh Thạch sinh ra và mất đi.
- **Bán gì:** thời trang không chỉ số, ô hành trang, vé tháng tiện ích. **Không bán:** đá, trang bị, tỉ lệ ép đồ.

### 3.6 Nội dung và xã hội

| Hoạt động | Nhịp | Luật chính |
|---|---|---|
| Nhiệm vụ chính | Theo cấp | Mỗi hệ thống mới có một nhiệm vụ dạy |
| Nhiệm vụ tông môn | 10 lượt/ngày | Khoảng 20 phút là xong |
| Bí cảnh | 2 lượt/ngày | 1–6 người, 3 phòng và boss |
| Boss thế giới | 4 lần/ngày | 1 chủ thân, 4 phân thân ở khu khác. Quà theo đóng góp, không chỉ người kết liễu |
| Chiến trường Chính – Ma | 2 lần/tuần | Điểm theo hạ gục, giữ trận nhãn, hỗ trợ |
| Bang hội | Liên tục | Kho, kỹ năng bang, boss bang |
| PK và nghiệp lực | Từ cấp 21 | Giết người +1, trên 14 điểm không dùng được đan dược. Bản đồ dưới cấp 20 cấm PK |
| Sự kiện | Hằng tháng | Khuôn chung: nhặt, ghép, mốc quà, boss, mốc toàn server |

Mốc quà cuối của sự kiện đặt ở mức chơi khoảng 45 phút mỗi ngày là đạt mà không cần nạp.

---

## 4. Công nghệ

| Phần | Chọn | Lý do |
|---|---|---|
| Ngôn ngữ | TypeScript | Máy khách và máy chủ dùng chung công thức chiến đấu |
| Máy khách | Phaser 4 (4.3.0, MIT) + Vite | Hợp game 2D, mở trình duyệt là chơi |
| Máy chủ | Colyseus 0.18 (0.18.12, MIT) | Có sẵn phòng, đồng bộ, dự đoán di chuyển |
| Dữ liệu | PostgreSQL. Khi phát triển: PGlite (PostgreSQL nhúng) | Giao dịch vật phẩm cần an toàn tuyệt đối; PGlite dùng chung câu lệnh SQL mà không phải cài gì |
| Bản đồ | Demo: module TypeScript. Từ M2: Tiled, xuất JSON | Demo ít map nên viết thẳng, có test kiểm tra mọi chỗ đều tới được |
| Nội dung | Demo: module TypeScript. Khi có trang quản trị: JSON kiểm tra bằng Zod | Trình biên dịch bắt lỗi sai tên ngay khi sửa |
| Di động | Capacitor | Đóng gói bản web thành app |

**Phương án khác:** Unity mạnh hơn về hiệu ứng và công cụ di động, nhưng phải viết C# riêng và khó thử nhanh. Nên chuyển sang Unity nếu bạn đã quen Unity hoặc nhắm thẳng tới cửa hàng ứng dụng.

```
demo-game/
├── docs/              tài liệu
├── packages/
│   ├── shared/        công thức, luật di chuyển, kiểu dữ liệu (không phụ thuộc Phaser)
│   ├── client/        Phaser: cảnh, giao diện, âm thanh
│   └── server/        Colyseus: phòng, lưu trữ, lịch boss (từ M2)
├── content/           quái, vật phẩm, kỹ năng, nhiệm vụ, bản đồ (JSON)
└── tools/             mô phỏng cân bằng, kiểm tra dữ liệu
```

**Nguyên tắc bắt buộc**
1. Máy chủ quyết định mọi thứ: máy khách chỉ gửi phím bấm, không gửi sát thương hay vị trí cuối.
2. Mỗi **khu** của bản đồ là một phòng Colyseus, khoảng 20–30 người.
3. `shared` không phụ thuộc Phaser, nên bản demo offline chuyển lên máy chủ mà không phải viết lại luật.
4. Đổi đồ, tiền trong một giao dịch cơ sở dữ liệu duy nhất.

Tài liệu Colyseus nêu mức tham khảo 1.000–2.000 kết nối cho máy chủ 1 vCPU, 1 GB RAM với game **đơn giản**. Game này nặng hơn, nên phải tự đo ở M2.

**Cách đồng bộ đã làm ở M2**
- Máy khách gửi phím bấm, tự dự đoán chuyển động của mình rồi đối chiếu với máy chủ. Quái và người khác được vẽ trễ khoảng 0,1 giây cho mượt.
- Máy chủ chạy 60 nhịp mỗi giây, gửi 20 ảnh chụp mỗi giây, mỗi người chỉ nhận những gì ở gần. Tự viết ảnh chụp thay cho Schema của Colyseus để lọc theo tầm nhìn và theo nhiệm vụ của từng người.
- Phím chỉ được xử lý theo thời gian thực, nên gửi nhanh hơn không giúp chạy nhanh hơn.
- Nhân vật được lưu nguyên khối (jsonb). Trước khi có chợ ở M3 phải tách đồ và tiền ra bảng riêng, có sổ giao dịch.
- Tổ đội và chat nằm trong bộ nhớ của một tiến trình. Muốn chạy nhiều tiến trình thì cần thêm Redis.

---

## 5. Lộ trình

Mỗi mốc có điều kiện qua. Chưa đạt thì chưa sang mốc sau.

### M0. Khung dự án
- Git, cấu trúc thư mục, Vite + Phaser, test tự động.
- Nhân vật là khối màu, chạy nhảy trên bản đồ thử.
- **Qua khi:** gõ một lệnh là chạy; di chuyển mượt 60 FPS trên máy bạn.

### M1. Demo một người chơi (cấp 1–12)

| # | Việc | Đạt khi |
|---|---|---|
| 1 | Di chuyển: chạy, nhảy, bục một chiều (đã bỏ thang) | Không kẹt tường, không rơi khỏi map |
| 2 | Chiến đấu: chọn mục tiêu, đánh thường, 3 kỹ năng mỗi phái | Hai phái cho cảm giác khác nhau rõ |
| 3 | 5 loại quái, 1 boss (Hắc Phong Lang Vương) | Boss có 2 chiêu báo trước, né được |
| 4 | 3 bản đồ: Thanh Vân Thôn, Trúc Lâm, Hắc Phong Động | Nối nhau bằng cổng |
| 5 | Lên cấp, tiềm năng, kỹ năng | Công thức có test |
| 6 | Hành trang, 8 ô trang bị, đồ rơi | Lưu và tải lại đúng |
| 7 | Cường hóa tới +8, có may mắn | Kết quả khớp mô phỏng |
| 8 | 21 nhiệm vụ chính tuyến, 4 chương | Người mới tự chơi được, không cần giải thích |
| 9 | **Độ kiếp** ở cấp 10 | Có thể thua, thua vẫn muốn thử lại |
| 10 | Ngự kiếm, thử ở cấp 11–12 | Có 1 vùng chỉ bay mới tới |
| 11 | Điều khiển cảm ứng | Chơi được trên trình duyệt điện thoại |

- **Chưa làm:** online, chợ, bang, nạp tiền, 4 đạo tu còn lại.
- **Qua khi:** 5 người ngoài nhóm chơi thử, ít nhất 3 người tự chơi hết và muốn chơi tiếp. Nếu không, sửa cảm giác đánh trước.
- **Trạng thái:** bản demo đã xong, nhưng chưa có người ngoài chơi thử nên điều kiện này chưa đạt. M2 được làm trước theo yêu cầu.

### M2. Nhiều người chơi
- Tài khoản, lưu trên PostgreSQL, chuyển khu, chat, nhóm 6 người. **Đã làm xong phần kỹ thuật (25/12/2026).**
- **Qua khi:** 30 bot trong một khu vẫn ổn; chơi được với độ trễ giả lập 150 ms; sửa máy khách không tạo được đồ hay sát thương.

| Điều kiện | Kết quả đo trên máy phát triển |
|---|---|
| 30 bot một khu | 60 giây, không ai rớt; máy chủ dùng khoảng 31–34% một nhân CPU, 13–14 KB/giây mỗi người |
| Độ trễ 150 ms | Bot chơi hết 21 nhiệm vụ trong khoảng 26 phút, không lần nào bị giật lại vị trí |
| Sửa máy khách | Có kiểm thử: đổi số trên máy khách, gửi lệnh giả, gửi phím nhanh gấp 10 lần đều không có tác dụng |

- **Chưa kiểm chứng:** người thật chơi cùng nhau, mạng di động thật, điện thoại thật, PostgreSQL cài riêng (mới chạy với PGlite), chạy liên tục nhiều giờ.
- **Còn thiếu:** lấy lại mật khẩu, chặn từ xấu, báo cáo người chơi.

### M2.5. Hình ảnh, giao diện, treo máy (làm thêm theo yêu cầu, 25/12/2026)
- **Hoạt ảnh:** vẽ lại nhân vật, yêu thú, trùm và người trong thôn theo khung xương có nhiều khung hình cho từng động tác; đồ đang mặc hiện ngay trên người.
- **Chiêu thức:** hiệu ứng vẽ tay từng khung thay cho hình phát sáng chồng nhau, có mức "Nhẹ máy" trong Cài đặt.
- **Giao diện:** bộ da gỗ sơn, đồng, giấy dó, mực; menu chỉ còn biểu tượng; bản đồ vẽ tay; thẻ thưởng dạng cuộn giấy.
- **Treo máy (phím T):** tự săn, nhặt, uống đan, mặc đồ, chạy tiếp khi ẩn thẻ. Chỉ đưa ra phím bấm nên máy chủ kiểm tra như người chơi thường.

| Kiểm tra | Kết quả đo trên máy phát triển |
|---|---|
| Treo máy 4 phút giả lập, 2 đạo tu, 4 bản đồ | Hạ 56–189 con, không lần nào chết |
| Bot chơi hết 21 nhiệm vụ trên giao diện mới | Cả hai đạo tu đều xong, không lỗi trình duyệt |
| Khung hình khi treo máy (Edge ẩn, 1280×720) | Trung vị 16,7 ms, 99% dưới 34 ms |

- **Cần để ý ở M3:** treo máy làm vàng và đồ vào nền kinh tế nhanh hơn, nên phải tính lại nguồn thu trước khi mở chợ. Người treo máy vẫn chiếm chỗ trong khu 30 người.

### M3. Lõi MMO (cấp 1–30)
- Đủ 6 đạo tu, bí cảnh, boss thế giới, chợ, PK và nghiệp lực, bế quan, cường hóa tới +16.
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
- Khối lượng lớn nhất là hoạt ảnh của 6 đạo tu. Đây là lý do demo chỉ có 2.

## 7. Pháp lý tại Việt Nam
Game nhiều người chơi qua máy chủ thuộc nhóm G1. Theo các bài báo về Nghị định 147/2024 (tháng 11–12/2024):
- Cần giấy phép cung cấp dịch vụ G1. Chân trang NSO còn ghi một quyết định riêng cho trò chơi, nên nhiều khả năng cần cả hai loại.
- Xác thực tài khoản bằng số điện thoại; người dưới 16 tuổi cần phụ huynh đăng ký.
- Dưới 18 tuổi: tối đa 60 phút mỗi trò và 180 phút tổng mỗi ngày.

Vì vậy thiết kế hoạt động ngày gọn trong 60 phút. Tôi chưa đọc văn bản gốc và chưa kiểm tra sửa đổi sau 2024, nên **hãy hỏi luật sư trước khi mở cho công chúng hoặc thu tiền**.

## 8. Rủi ro

| Rủi ro | Mức | Cách giảm |
|---|---|---|
| Ôm quá nhiều tính năng | Cao | Chỉ làm đúng danh sách của từng mốc |
| Đánh không vui | Cao | Kiểm chứng ở M1, trước khi viết máy chủ |
| Thiếu hình ảnh | Cao | 2 đạo tu, ghép lớp, tài nguyên CC0 |
| Nhân đồ, gian lận | Cao | Máy chủ quyết định, sổ giao dịch, test ngẫu nhiên |
| Phaser 4 còn mới | Trung bình | Luật chơi nằm ở `shared`, đổi bộ hiển thị được |
| Lạm phát | Trung bình | Tiền khóa, phí chợ, theo dõi hằng ngày |
| Giấy phép | Trung bình | Hỏi sớm, trước M4 |

## 9. Cần bạn quyết định

| Câu hỏi | Tôi đề xuất | Cần trước |
|---|---|---|
| Web + TypeScript hay Unity? | Web + TypeScript | M0 |
| Hai đạo tu đầu tiên? | Kiếm Tu, Pháp Tu | M1 |
| Phong cách hình? | Chibi pixel | M2 |
| Mục tiêu học tập hay kinh doanh? | Quyết sau khi thử M1 | M3 |

## Nguồn
- Công nghệ: [Colyseus netcode](https://docs.colyseus.io/netcode), [mở rộng máy chủ](https://docs.colyseus.io/scalability), [FAQ](https://docs.colyseus.io/faq). Phiên bản lấy từ npm ngày 25/12/2026.
- Pháp lý: [Tạp chí Luật sư Việt Nam](https://lsvn.vn/nguoi-duoi-18-tuoi-khong-duoc-choi-mot-game-qua-60-phut-ngay-a149774.html), [Thư viện Nhà đất](https://thuviennhadat.vn/phap-luat/gioi-han-thoi-gian-choi-game-doi-voi-nguoi-duoi-18-tuoi-603044.html), [VietnamNet](https://vietnamnet.vn/en/vietnam-tightens-online-gaming-rules-bans-casino-style-and-card-based-games-2346909.html)
