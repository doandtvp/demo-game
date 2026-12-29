# Kế hoạch 1: đủ sáu phái và chương Kim Đan

**Trạng thái:** đã chốt ngày 26/12/2026, không thêm gì nữa. Tới 29/12/2026 đã làm xong cả bảy giai đoạn. Sáu giai đoạn đầu đã gộp vào `master`; giai đoạn 7 (chương 9) nằm trên nhánh `m3-chuong-9`, chờ duyệt. Chương 8 và 9 chưa có người chơi thử. Kết quả đo nằm ở [tài liệu 02](02-ke-hoach-game-tu-tien.md), các mục "M3, phần nền cho sáu phái", "M3, Thể Tu và Cung Tu", "M3, Cầm Tu", "M3, Ảnh Tu", "M3, chương 7: Kết Đan", "M3, chương 8: Đảo không ngủ" và "M3, chương 9: Trời dưới đáy biển".
**Làm trước** [kế hoạch 2](04-ke-hoach-2-vat-pham-linh-thu-toa-ky-y-phuc.md) về vật phẩm, linh thú, tọa kỵ, y phục.

Bức tranh chung của cả game nằm ở [tài liệu 02](02-ke-hoach-game-tu-tien.md). Nếu hai bên nói khác nhau thì theo tài liệu này.

## 1. Bảy giai đoạn

| Giai đoạn            | Làm gì                                                                                  | Xong thì có                                 | Thời gian làm                        | Tình trạng           |
| -------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------ | -------------------- |
| 1. Phần nền          | Code chứa được 6 phái và nhiều cảnh giới, 6 ô nhân vật, ngũ hành, sân riêng, sửa lỗi cũ | Game cũ ổn hơn, truyện chương 1–6 liền mạch | 45–60 phút                           | Xong                 |
| 2. Thể Tu và Cung Tu | Đại rìu, linh cung, Hồng Hoang Môn và sư tôn mới, tẩy điểm, kho đồ                      | Chơi được 4 phái                            | 60–90 phút                           | Xong                 |
| 3. Cầm Tu            | Cổ cầm, hồi máu và tăng sức cho tổ đội                                                  | 5 phái                                      | 30–45 phút                           | Xong                 |
| 4. Ảnh Tu            | Nguyệt nha, ẩn thân, đánh sau lưng, đo lại tiền                                         | Đủ 6 phái                                   | 30–45 phút                           | Xong                 |
| 5. Chương 7 (20–21)  | Vọng Hải Trấn, Toái Tinh Hải, Kim Đan kiếp, chiêu thứ 7, Ngao Đảo, chuyển cấp cường hóa | Nhiệm vụ 37–43, lên Kim Đan                 | 3,5–4,5 giờ cho cả giai đoạn 5, 6, 7 | Xong                 |
| 6. Chương 8 (22–26)  | Dạ Minh Đảo, Xuyên bão, Giữ hải đăng, Điệp Hậu, trùm Ngư Tinh                           | Nhiệm vụ 44–52                              | (tính chung ở trên)                  | Đã gộp, chờ chơi thử |
| 7. Chương 9 (26–30)  | Trầm Thiên Cung, Giao Nhân Hậu, đấu Tâm Ma, trùm Tả Sứ, đo lại tiền                     | Nhiệm vụ 53–60, tới cấp 30                  | (tính chung ở trên)                  | Xong, chờ duyệt      |

Tổng khoảng **6,5–8,5 giờ làm việc của Claude**, chưa tính lúc chơi thử và sửa theo góp ý.

**Cuối mỗi giai đoạn:** chạy hết kiểm thử, bot chơi lại cốt truyện, báo kết quả kể cả chỗ chưa đạt, chơi thử, đồng ý rồi mới gộp vào `master`.

## 2. Giai đoạn 1: phần nền

### 2.1 Làm đầu tiên: sửa lỗi và an toàn

- **Chạy toàn bộ kiểm thử** để có mốc so sánh. Sửa các công cụ `lead`, `dun`, `farm` nếu còn gọi `build()` thay vì `spendPoints()`.
- **NPC đứng sai chỗ:** Tô Linh và Lăng Vân không bao giờ rời Thanh Vân Thôn, nên nhiệm vụ 24, 26, 29, 30, 31, 33, 36 chỉ đường về thôn thay vì Hội Tiên Phong hay Cổ Chiến Trường. Cho hai người rời thôn đúng lúc, đặt Tô Mộc ở Dược Các sau nhiệm vụ 36, để Mộc Lão bán đan ở thôn, thêm kiểm thử "NPC đúng bản đồ".
- **Khóa đồ**, và hỏi lại trước khi bán hoặc phân giải đồ quý, đồ đã cường hóa.
- **Đổi tên "linh tinh" thành "tinh thạch"** ở mọi chỗ người chơi thấy. Trong code vẫn là `stones`.
- **Câu nói thường ngày của NPC** đổi theo chương, cho chương 1–6.
- **Bảy chỗ sửa lời thoại**, xem mục 6.4.

### 2.2 Trùm và thủ lĩnh cũ

- Huyết Nguyệt Hộ Pháp tăng máu để trận dài 60–75 giây (đo được 34–43). Lang Vương giữ nguyên vì là trùm đầu tiên.
- Cửu Vĩ Hồ Cơ lên 45–60 giây (đo được 26–34).
- Màu tên thủ lĩnh và trùm theo cấp: **đỏ** khi người chơi thấp hơn nó, **vàng** khi bằng hoặc hơn 1 cấp, **xanh** khi hơn từ 2 cấp.
- Chỉ treo thưởng thủ lĩnh khi người chơi đã đủ cấp của nó.
- Thưởng giảm dần sau vài lần hạ mỗi ngày, cho cả thủ lĩnh và trùm truyện đánh lại. Đếm theo **nhân vật**, không theo khu, vì người chơi đổi được 20 khu.
- Thủ lĩnh và trùm vẫn chắc chắn xuất hiện, chỉ quái tinh anh là ngẫu nhiên (5%).

### 2.3 Nền cho nội dung mới

| Hiện nay                                                              | Sửa thành                                                |
| --------------------------------------------------------------------- | -------------------------------------------------------- |
| Nhiều chỗ chỉ biết 2 phái: hình, chiêu, máy chủ, treo máy, tâm ma     | Dữ liệu và hình theo từng phái                           |
| Độ kiếp gắn cứng ở cấp 10, chỉ có 2 cảnh giới                         | Nhiều cảnh giới, nhiều lần độ kiếp                       |
| Sau cấp 20 exp mỗi cấp tăng 19%                                       | Tăng 5%: cấp 20→30 khoảng 9.000 con thay vì 17.600       |
| Mỗi bộ ngoại hình tốn khoảng 9,6 MB, không giải phóng                 | Tự xóa hình không còn dùng                               |
| 3 nhân vật mỗi tài khoản, 1 ô lưu khi chơi một mình                   | 6 ô cho cả hai                                           |
| Code bí cảnh chỉ chạy ở Kiếm Trủng                                    | Chạy được nhiều nơi: sân riêng của trùm, giữ hải đăng    |
| Treo máy ở cấp 20 được 81.000–86.000 vàng và 1.150 tinh thạch mỗi giờ | Chỉnh để cả bộ +12 mất 15–20 giờ treo máy, hiện khoảng 5 |

### 2.4 Ngũ hành

- Hiện biểu tượng hệ cạnh tên quái đang nhắm, sáng lên khi người chơi khắc nó.
- Mỗi linh căn có một nét riêng khoảng 3–5%: Kim chí mạng, Mộc hồi máu chậm, Thủy linh lực, Hỏa công, Thổ thủ.
- Sát thương thiêu đốt được tính khắc hệ.
- Không có luật bị khắc ngược, vì linh căn không đổi được.

## 3. Sáu phái

| Tông môn               | Cận chiến               | Tầm xa                  | Vì sao hợp                                             |
| ---------------------- | ----------------------- | ----------------------- | ------------------------------------------------------ |
| Thiên Kiếm Tông        | Kiếm Tu (kiếm)          | **Cầm Tu** (cổ cầm)     | Kiếm Tu trụ giữa bầy, Cầm Tu hồi máu và tăng công ở đó |
| **Hồng Hoang Môn** mới | **Thể Tu** (đại rìu)    | **Cung Tu** (linh cung) | Thể Tu gom và giữ quái, Cung Tu đứng xa bắn cả cụm     |
| Vạn Pháp Cốc           | **Ảnh Tu** (nguyệt nha) | Pháp Tu (trượng)        | Pháp Tu đóng băng, Ảnh Tu vòng ra sau kết liễu         |

Không có thưởng riêng cho đồng môn. Nhân vật cũ không đổi phái, muốn chơi phái mới thì tạo nhân vật mới.

### 3.1 Lối chơi

- **Thể Tu, càng ăn đòn càng nặng tay:** ngoại công, đánh chậm, nhát nào cũng trúng cả đám, nhịp thứ ba bổ đất và gây chảy máu. Trúng đòn tích **Huyết Khí**, đầy thì chiêu kế mạnh hơn.
- **Cung Tu, càng xa càng đau:** nội công, máu mỏng. Chỉ bắn trúng từ xa mới tích **Tiễn Ý**, tối đa 6, chiêu kế dùng hết.
- **Cầm Tu, nuôi cả đội:** nội công. Đủ 3 **nốt nhạc** thì chiêu kế có hồi âm.
- **Ảnh Tu, luôn ở sau lưng địch:** ngoại công, nhanh và mỏng. Tích **Hồn Ấn**, tối đa 5, đánh sau lưng tích gấp đôi, dồn vào một chiêu kết liễu. Vũ khí là đôi nguyệt nha, thay cho liềm xích ngày 28/12/2026 vì liềm lên hình không đẹp; luật chơi giữ nguyên.

### 3.2 Bộ chiêu

Mốc mở chiêu giữ như hai phái cũ, vì nhiệm vụ 4, 23 và 32 bắt học đúng ô chiêu đó.

| Cấp         | Thể Tu                                                             | Cung Tu                                               | Cầm Tu                                         | Ảnh Tu                                                     |
| ----------- | ------------------------------------------------------------------ | ----------------------------------------------------- | ---------------------------------------------- | ---------------------------------------------------------- |
| 2           | **Khai Sơn Phủ:** bổ xuống, vết nứt chạy sát đất                   | **Truy Hồn Tiễn:** tên tự đuổi                        | **Sát Âm:** sóng âm xuyên                      | **Câu Hồn:** móc kéo quái lại, với trùm thì kéo mình tới   |
| 5           | **Huyền Thiết Thân:** giảm sát thương, không bị làm chậm           | **Định Thân Tiễn:** ghim chân một mục tiêu            | **Hồi Xuân Khúc:** hồi máu cả tổ đội           | **Độn Ảnh:** ẩn thân, đòn kế chắc chắn chí mạng            |
| 8           | **Chấn Địa:** nhảy bổ xuống, choáng quanh mình                     | **Xuyên Vân Tiễn:** xuyên cả hàng                     | **Thất Huyền:** bảy dây cắt vùng               | **Nguyệt Nha Vũ:** phóng hai lưỡi theo xích cắt quanh mình |
| 10 tâm pháp | **Huyền Cốt:** máu, thủ                                            | **Ưng Nhãn:** chí mạng, chính xác                     | Linh lực, công                                 | **Vô Ảnh Tâm:** chí mạng, né                               |
| 12          | **Man Ngưu Xung:** vác rìu húc tới, cuốn quái theo                 | **Hồi Yến Bộ:** lướt lùi, bắn trả ba mũi              | **Lăng Ba:** lướt, để lại sóng âm              | **Di Hình Hoán Vị:** hiện sau lưng địch rồi chém           |
| 14 tâm pháp | **Huyết Nộ:** công, máu                                            | **Phong Thể:** né, công                               | Máu, linh lực                                  | **Sát Ý:** công                                            |
| 15          | **Toàn Phong Phủ:** xoay rìu hút quái và bắt chúng đánh mình       | **Lạc Tinh Tiễn Vũ:** mưa tên xuống một vùng          | **Trấn Hồn Khúc:** ru ngủ                      | **Tỏa Hồn Liên:** xích trồi từ bóng, trói cả nhóm          |
| 18          | **Khai Thiên Nhất Phủ:** rìu khổng lồ, mất máu càng nhiều càng đau | **Xạ Nhật:** giương cung một nhịp, chắc chắn chí mạng | **Cửu Tiêu Hoàn Bội:** vùng tăng công, hồi máu | **Vô Thường Đoạt Mệnh:** địch càng ít máu càng đau         |

**Chiêu thứ 7, mở khi lên Kim Đan:**

| Phái    | Thần thông                                                                         |
| ------- | ---------------------------------------------------------------------------------- |
| Kiếm Tu | **Kiếm Đan Xuất Khiếu:** kim đan hóa kiếm lớn chém dọc trước mặt                   |
| Pháp Tu | **Ngũ Hành Luân Chuyển:** năm hệ lần lượt nổ trong một vùng                        |
| Thể Tu  | **Kim Cương Bất Hoại:** vài giây không thể ngã, hết giờ nổ theo sát thương đã chịu |
| Cung Tu | **Cửu Tinh Liên Châu:** chín mũi liên tiếp vào một mục tiêu                        |
| Cầm Tu  | **Phượng Minh Cửu Thiên:** hồi máu lớn, đỡ đồng đội ngã dậy                        |
| Ảnh Tu  | **Bách Quỷ Dạ Hành:** vài giây mọi đòn đều tính là đánh sau lưng                   |

- **Trùm miễn khống chế:** choáng, trói lên trùm đổi thành giảm thủ.
- **Đạt khi:** bot của phái đó chơi hết cốt truyện, tốc độ hạ quái lệch không quá 15% so với trung bình hai phái cũ. Cầm Tu được thấp hơn 20%.

### 3.3 Việc làm kèm

- **Giai đoạn 2:** tẩy điểm tiềm năng và kỹ năng bằng vàng, kho 40 ô, nút dọn đồ có thể dọn cả đồ Huyền kém hơn đồ đang mặc.
- **Giai đoạn 2:** Hội Tiên Phong có thêm đỉnh núi và sư tôn cho Hồng Hoang Môn, lời thoại "hai tông một núi" đổi thành ba tông.
- **Giai đoạn 3:** Kiếm Tôn Vô Trần có vài câu riêng cho Cầm Tu.
- **Giai đoạn 4:** đo lại tiền với đủ sáu phái.

## 4. Bản đồ và quái Kim Đan

Đường đi: **Cổ Chiến Trường → Vọng Hải Trấn → Toái Tinh Hải → Dạ Minh Đảo → Trầm Thiên Cung**. Cổng ra biển ở cuối Cổ Chiến Trường, mở từ cấp 20.

| Bản đồ          | Cấp     | Hình dáng và điểm riêng                                                                                     |
| --------------- | ------- | ----------------------------------------------------------------------------------------------------------- |
| Vọng Hải Trấn   | An toàn | Cảng cá: mua đan, cường hóa, bảng treo thưởng                                                               |
| Toái Tinh Hải   | 21–23   | Trải ngang. Bãi cạn đi bộ được, vùng nước sâu cần Kim Đan và phải bay. Sét đánh xuống biển theo nhịp        |
| Dạ Minh Đảo     | 24–26   | Leo dốc xoắn từ bến lên hải đăng, cao hơn là dài. Chỉ hang và rừng sâu mới tối, vòng báo đòn luôn nhìn thấy |
| Trầm Thiên Cung | 27–30   | Đi từ trên xuống đáy biển, dùng cột bọt khí để quay lên                                                     |

Mỗi vùng hoang có 40–48 quái và 3 cơ duyên.

| Quái              | Cấp | Hệ   | Cách đánh                                     |
| ----------------- | --- | ---- | --------------------------------------------- |
| Toái Giáp Giải    | 21  | Thổ  | Giơ càng đỡ phía trước, phải vòng ra sau      |
| Kiếm Ngư          | 23  | Kim  | Phóng khỏi mặt nước, lao thẳng một đường      |
| Dạ Quang Điệp     | 24  | Hỏa  | Rắc phấn làm chậm từ trên cao                 |
| Thủy Thủ Mộng Du  | 25  | Kim  | Đi thành đàn, đánh ngã là tỉnh chứ không chết |
| San Hô Vệ         | 27  | Hỏa  | Khi vỡ thì bắn mảnh ra xung quanh             |
| Giao Nhân Nhạc Sư | 29  | Thủy | Hồi máu cho đồng bọn, phải hạ trước           |

**Rủi ro lớn nhất:** treo máy và tự đi đường phải học cách dùng cột bọt khí. Nếu không ổn thì thay bằng bục đá.

## 5. Trùm và thủ lĩnh Kim Đan

### 5.1 Trùm truyện

Đánh trong sân riêng 1–6 người, máu nhân `1 + 0,65 × (số người − 1)`, đi một mình dài 80–100 giây.

**Ngư Tinh (cấp 26, nhiệm vụ 52)**, theo truyện Ngư Tinh trong Lĩnh Nam Chích Quái, ba phòng:

1. **Mũi thuyền:** nhử nó há miệng, lấy sắt nung trong lò ném vào.
2. **Trong bụng cá:** thấy những con thuyền mất tích, phá đường ra.
3. **Gà gáy giả:** nó hóa gà trắng đậu trên hải đăng, mỗi lần gáy thì đèn tắt. Đánh trúng trước khi nó gáy, hoặc thắp lại đèn.

Ba trăm năm trước ông lão giữ đèn nghe tiếng gà ấy, tắt đèn, và đoàn thuyền không về nữa. Từ đó ông không dám ngủ. Lần gáy cuối, ông giữ nguyên ngọn đèn: "Trời chưa sáng đâu." Ông là đồng minh, không phải trùm. Chỉ vẽ đầu, đuôi và bụng cá, không vẽ cả con.

**Huyết Nguyệt Tả Sứ (cấp 30, nhiệm vụ 59), trận Thận Lâu:** hắn dùng ngọc của con sò thần để biến sân đấu thành những nơi từng đánh trùm.

- Hắn giấu mình thành một vật trong cảnh, vật đó **không có bóng**. Đánh trúng thì ảo ảnh vỡ.
- Bóng Lang Vương, Giao Long và Hộ Pháp hiện lại, mỗi con dùng một chiêu cũ.

Bản ngũ hành đã duyệt đặt trùm chương 8 hệ Mộc, trùm chương 9 hệ Thổ, để linh căn Kim và Mộc cũng có trùm để khắc.

### 5.2 Thủ lĩnh

Thấp hơn người chơi một cấp, trận dài 45–60 giây, mỗi con một luật riêng.

| Thủ lĩnh      | Cấp | Nhiệm vụ | Luật riêng                                                                                                             |
| ------------- | --- | -------- | ---------------------------------------------------------------------------------------------------------------------- |
| Ngao Đảo      | 20  | 43       | Hòn đảo có rương báu là lưng rùa. Mai không đánh được, chỉ đánh được đầu. Khi nó lặn thì nhảy sang xác thuyền hoặc bay |
| Điệp Hậu      | 23  | 48       | Thắp đèn thì bà lao vào, cháy cánh và rơi xuống. Ba đèn, mỗi đèn dùng xong phải chờ                                    |
| Giao Nhân Hậu | 27  | 56       | Lệ bà hóa ngọc trai. Trả ngọc lại cũng làm bà mất máu, nên thắng được mà gần như không đánh                            |

### 5.3 Trận đặc biệt

- **Tâm Ma (nhiệm vụ 57):** đánh nó đau bao nhiêu thì mình đau bấy nhiêu. Thắng bằng cách ngừng đánh và ngồi xuống. Sau hai lần thua, sư tôn nói thẳng cách thắng.
- **Cá Ông (nhiệm vụ 45):** không phải kẻ địch. Ai rơi giữa bão thì cá voi đỡ lên.

**Luật chung:** đòn nặng báo trước ít nhất 0,8 giây, không có đòn chết ngay, không dịch chuyển người chơi ngẫu nhiên. Bot và treo máy phải học luật của ba thủ lĩnh.

## 6. Cốt truyện và nhiệm vụ

★ là kiểu nhiệm vụ mới.

### 6.1 Chương 7: Kết Đan (cấp 20–21)

| #   | Tên                 | Nội dung                                                                                                       |
| --- | ------------------- | -------------------------------------------------------------------------------------------------------------- |
| 37  | Ngăn bí mật         | Tô Mộc mở ngăn cuối của hòm thuốc: hải đồ do mẹ Tô Linh vẽ. Ông thú nhận mình khắc những mũi tên của giáo phái |
| 38  | Đường ra biển       | Tới Vọng Hải Trấn, cả trấn không ai dám ra khơi                                                                |
| 39  | Thuyền không người  | Hạ Toái Giáp Giải, tìm ba nhật ký tàu, trang cuối cuốn nào cũng tả một ánh đèn                                 |
| 40  | Ba vị thuốc dẫn     | Tìm ba vị thuốc ở biển, không quay về vùng cũ                                                                  |
| 41  | Viên mãn lần hai    | Đầy exp cấp 20, sư tôn kể về một lần kết đan hỏng                                                              |
| 42  | Kim Đan kiếp        | Độ kiếp trên biển                                                                                              |
| 43  | Thần thông đầu tiên | Học chiêu thứ 7, thử lên thủ lĩnh Ngao Đảo                                                                     |

**Kim Đan kiếp:** (1) sét đánh xong để lại lửa trên đất; (2) mưa lửa, chỉ vài bục đá an toàn và chúng đổi chỗ; (3) tâm ma dùng chiêu lướt và tuyệt kỹ của chính phái mình. Thua mất 10% exp, không tụt cảnh giới.

### 6.2 Chương 8: Đảo không ngủ (cấp 22–26)

| #   | Tên                  | Nội dung                                                                                                    |
| --- | -------------------- | ----------------------------------------------------------------------------------------------------------- |
| 44  | Dầu đèn biển         | Thu dầu từ Kiếm Ngư                                                                                         |
| 45  | ★ Xuyên bão          | Bay qua vùng sấm có giới hạn giờ, Cá Ông cứu người rơi                                                      |
| 46  | Cập bến              | Đánh thức Thủy Thủ Mộng Du, họ bị tiếng sáo ru ngủ                                                          |
| 47  | Người thầy thuốc     | Gặp Thẩm Sương, mẹ Tô Linh, người ở lại đảo giữ mạng cho thủy thủ                                           |
| 48  | Rừng phát sáng       | Hạ thủ lĩnh Điệp Hậu                                                                                        |
| 49  | Một khắc đèn tắt     | Người giữ đèn nhận ra bàn tay phát sáng của người chơi: đêm người chơi được nhặt ở ruộng, đèn ngọc tự mờ đi |
| 50  | ★ Giữ hải đăng       | Thủ nhiều đợt quái, 1–6 người, chơi lại hằng ngày                                                           |
| 51  | Ngọn đèn ba trăm năm | Dân thành Huyết Nguyệt dùng mảnh ngọc thứ năm làm đèn cho đoàn thuyền chưa về                               |
| 52  | Trời chưa sáng       | Trùm Ngư Tinh. Trời sáng thật, ông lão tự tay tắt đèn và trao mảnh ngọc thứ năm                             |

### 6.3 Chương 9: Trời dưới đáy biển (cấp 26–30)

| #   | Tên                        | Nội dung                                                                              |
| --- | -------------------------- | ------------------------------------------------------------------------------------- |
| 53  | Biển rút                   | Đèn tắt, một mảnh trời rơi lộ ra dưới đáy biển. Hạ San Hô Vệ                          |
| 54  | Nhạc dưới nước             | Hạ Giao Nhân Nhạc Sư, tìm ba bia ngọc. Đoàn thuyền ba trăm năm nằm ở đây              |
| 55  | Thuốc của mẹ               | Thu ngọc trai cho Thẩm Sương, thủy thủ tỉnh lại, nhà họ Tô đoàn tụ                    |
| 56  | Đuôi thứ mười              | Hạ thủ lĩnh Giao Nhân Hậu, bà bị Tả Sứ lừa bằng ảo ảnh người thân đã mất, giống Hồ Cơ |
| 57  | ★ Đứa trẻ giữa ruộng       | Vào ký ức trong ngọc, đấu tay đôi với Tâm Ma                                          |
| 58  | Lửa dưới biển              | Vũ khí lên +9, Hỏa Lão lần đầu rời lò                                                 |
| 59  | Huyết Nguyệt Tả Sứ         | Trùm Tả Sứ, lấy mảnh ngọc thứ sáu                                                     |
| 60  | Người ở tầng trời thứ nhất | Thành chủ gom ngọc để đón quân mình kẹt trên trời về. Mở sang Nguyên Anh              |

Ở nhiệm vụ 57 hoặc 60, người chơi về thăm Mộc Lão, giữ lời hứa "Con đi rồi sẽ về".

**Một sợi dây xuyên truyện:** tiếng sáo của Tả Sứ điều khiển nhện (25), ru ngủ thủy thủ (46), đánh thức Ngư Tinh (52) và lừa Giao Nhân Hậu (56).

### 6.4 Bảy chỗ sửa lời thoại chương 1–6 (làm ở giai đoạn 1)

| Nhiệm vụ   | Chỗ hở                                                              | Cách vá                                                                                        |
| ---------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| 24, 36     | Mẹ Tô Linh chưa từng được nhắc                                      | Thêm một câu; trâm bạc "Tô gia" ở Huyết Phong Lâm có thể là của bà                             |
| 24, 31, 34 | Ba câu nói về hòm thuốc mâu thuẫn nhau                              | Sửa cho khớp                                                                                   |
| 25         | Tiếng sáo của kẻ áo đỏ không ai giải thích                          | Đó là Tả Sứ, nhắc tên ông ta một lần ở thư nhiệm vụ 31 hoặc lời cuối của Hộ Pháp ở nhiệm vụ 35 |
| 35         | Mũi tên khắc ngược nhận ở nhiệm vụ 34 không được dùng               | Thêm một câu cuối trận                                                                         |
| 20         | "Mảnh thứ ba đã về tay" trong khi giáo phái chỉ có một mảnh         | "Một mảnh đã về tay"                                                                           |
| 22         | "Ba trăm năm mới có người đi lên", nhưng Đại Ngưu từng học trên núi | "Mới có người mang ngọc đi lên"                                                                |
| 27 hoặc 36 | Giấc mơ chín tầng trời mất hẳn sau nhiệm vụ 21                      | Nhắc lại một câu                                                                               |

## 7. Phần thưởng và kinh tế

- Hai bậc trang bị mới ở cấp 21 và 26, có hình riêng cho vũ khí và áo.
- Kiếm Trủng mở tới cấp 30.
- **Chuyển cấp cường hóa** sang món mới cùng ô, trả bằng vàng, có từ giai đoạn 5. Lý do: vũ khí bậc 6 phẩm Linh có 147 công ở +0 nhưng 380 công ở +12, nên đồ mới sẽ bị chê nếu phải ép lại từ đầu.
- Đo lại tiền ở cuối giai đoạn 1, 4 và 7.

## 8. Ràng buộc kỹ thuật

- Cấp tối đa giữ ở 20 cho tới chương 7.
- Nhân vật cũ phải vào được, không mất đồ.
- Bản đồ và quái mới thêm vào **cuối** danh sách, vì mã gửi qua mạng tính theo thứ tự.
- Chiêu thứ 7 nằm ở vị trí số 8, vì kỹ năng được lưu theo vị trí.
- Đổi định dạng gói tin thì tăng `PROTOCOL_VERSION`.

## 9. Nghiệm thu cả kế hoạch

- Bot của cả 6 phái chơi hết 60 nhiệm vụ.
- Đoạn cấp 20–30 mất khoảng 2,5–3 giờ chơi, không chỗ nào phải cày quá khoảng 355 con giữa hai nhiệm vụ.
- Treo máy tới được mọi ổ quái.
- Ước tính người chơi thật đi hết 60 nhiệm vụ trong 6–9 giờ. Nên cho 2–3 người chơi thử sau giai đoạn 1 để kiểm chứng.

## 10. Không làm trong kế hoạch này

Chợ, PK, bang hội, boss thế giới, nhiệm vụ tông môn hằng ngày, bế quan, cường hóa +16, sự kiện theo mùa.
