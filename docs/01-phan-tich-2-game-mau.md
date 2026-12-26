# Phân tích 2 game mẫu: Ninja School Online và Học Viện Ninja

Ngày khảo sát: 25/12/2026. Viết tắt: **NSO** = Ninja School Online, **HVN** = Học Viện Ninja: Shinobi Battle.

## Độ tin cậy của thông tin

Hai trang chủ chủ yếu đăng tin tức và sự kiện, không có trang giới thiệu phái, kỹ năng hay cường hóa. Vì vậy mỗi ý dưới đây có ghi nguồn:

| Ký hiệu | Nghĩa                                                                                                     |
| ------- | --------------------------------------------------------------------------------------------------------- |
| **[A]** | Đọc trực tiếp từ trang chính thức hoặc trang App Store của game                                           |
| **[B]** | Bài viết của người chơi, blog, diễn đàn (2013–2017), hoặc trích đoạn kết quả tìm kiếm. Có thể đã lỗi thời |
| **[C]** | Hiểu biết chung về dòng game này, chưa đọc được nguồn xác nhận. Cần vào game kiểm tra                     |

Tôi chưa chơi trực tiếp hai game. Wiki NSO chặn truy cập và một số cẩm nang cũ đã mất, nên phần [C] cần bạn xác nhận (danh sách ở mục 7).

---

## 1. Tổng quan

|                        | Ninja School Online                                                 | Học Viện Ninja                                                |
| ---------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------- |
| Đơn vị                 | TeaMobi phát triển, Gomobi phát hành [A]                            | G4M vận hành và phát hành [A]                                 |
| Ra mắt                 | Đầu năm 2013 [B]                                                    | Bản iOS 1.0: 22/05/2024 [A]                                   |
| Thể loại               | Nhập vai 2D đi cảnh, từng được báo nước ngoài so với MapleStory [B] | MMORPG 2D chibi [A]                                           |
| Nền tảng               | Java, Android, iOS, PC, từng có Windows Phone [A]                   | iOS, Android, APK, PC [A]                                     |
| Dung lượng             | Không công bố                                                       | 220,6 MB trên iOS [A]                                         |
| Lớp nhân vật           | 3 trường, 6 phái [B]                                                | 8 lớp vũ khí [A]                                              |
| Máy chủ                | Nhiều, ví dụ Kunai mở 20/03/2014 [A]                                | S1 Toga, S2 Kenzy, S3 KUSA, S4 KOTAN [A]                      |
| Cấp cao nhất thấy được | Không công bố                                                       | Top 20 đều cấp 135. Bản 1.6.5 ghi đã mở giới hạn 135 ở S1 [A] |
| Đánh giá               | Không lấy được                                                      | 4,8 với khoảng 5.600 lượt, App Store VN [A]                   |

**Nhận xét.** HVN dùng lại phần lớn công thức của NSO: Yên/Xu, Tà Thú, lật hình, cường hóa tới +16, rương cho đồ +12/+14/+16. Phần HVN thêm vào là tự động hóa, pet, hóa thân, thời trang có chỉ số và lịch sự kiện dày. Có thể xem NSO là **bộ khung lối chơi**, HVN là **cách vận hành bộ khung đó ở thời điểm hiện tại**.

---

## 2. Cách chơi

### 2.1 Điều khiển và góc nhìn

- Màn hình ngang 2D, nhân vật chạy, nhảy giữa các bậc địa hình [B].
- Chọn mục tiêu rồi ra chiêu, không cần ngắm; đánh liên tục khi còn trong tầm [C].
- Có kỹ thuật tốc biến; HVN có cả "auto tốc biến" [A].
- Bản đồ nối nhau qua cổng. Mỗi bản đồ chia nhiều **khu** song song: boss sự kiện HVN xuất hiện ngẫu nhiên từ khu 5 đến khu 25 hoặc 30 [A].

Cách này chơi được bằng một ngón cái, chạy nhẹ và vẫn chịu được mạng yếu, vì kết quả không phụ thuộc vào ngắm chính xác.

### 2.2 Vòng lặp chính

```
      ┌──────────────────────────────────────────────┐
      ▼                                              │
 Nhận nhiệm vụ → Đánh quái → Exp + tiền + nguyên liệu │
                                │                    │
              ┌─────────────────┼──────────────┐     │
              ▼                 ▼              ▼     │
        Cộng tiềm năng     Học kỹ năng    Cường hóa đồ
              └─────────────────┼──────────────┘     │
                                ▼                    │
                 Sang map khó hơn, săn boss, PvP ────┘
```

| Nhịp           | Người chơi làm gì                                  | Vì sao quay lại              |
| -------------- | -------------------------------------------------- | ---------------------------- |
| Vài giây       | Đánh quái, nhặt đồ                                 | Số sát thương, đồ rơi        |
| 10–30 phút     | Xong nhiệm vụ, lên cấp, ép đồ                      | Mạnh lên thấy rõ             |
| Mỗi ngày       | 10 nhiệm vụ ngày, Tà Thú, Thí luyện, hang động [A] | Phần thưởng có hạn theo ngày |
| Theo khung giờ | Boss mỗi 2 giờ, từ 8h đến 22h [A]                  | Hẹn giờ, đi cùng gia tộc     |
| Mỗi tháng      | Sự kiện, đua top [A]                               | Mốc quà, danh hiệu           |

---

## 3. Các hệ thống

### 3.1 Trường và phái (NSO) [B]

| Trường   | Phái  | Loại sát thương | Vai trò theo người chơi                                |
| -------- | ----- | --------------- | ------------------------------------------------------ |
| Hirosaki | Kiếm  | Ngoại công      | Thủ tốt nhất, có kỹ năng né, tầm rất ngắn              |
| Hirosaki | Tiêu  | Nội công        | Đánh nhanh, tầm xa, thủ yếu nhất, mạnh PvP             |
| Ookaza   | Kunai | Ngoại công      | Rất nhanh, khống chế tốt, thủ yếu trong nhóm cận chiến |
| Ookaza   | Cung  | Nội công        | Tầm xa, đổi mục tiêu nhanh, được khen săn boss tốt     |
| Haruna   | Đao   | Ngoại công      | Công và HP cao, có choáng, đánh chậm                   |
| Haruna   | Quạt  | Nội công        | Hồi máu, hồi sinh, cân bằng công thủ                   |

**Vì sao hay:** mỗi trường có một phái cận chiến và một phái tầm xa. Không phái nào giỏi mọi thứ, nên tự nhiên phải lập nhóm. Trường còn tạo cảm giác "phe mình".

HVN có 8 lớp [A], nhưng tôi chỉ xác nhận được tên lớp Tiêu qua ghi chú cập nhật. Về nguyên tố, một blog ghi hỏa – phong – lôi [B], còn tôi nhớ là hỏa – băng – phong [C], cần kiểm tra trong game.

### 3.2 Tăng tiến nhân vật

- **Tiềm năng:** mỗi cấp cho 10 điểm [B], cộng vào sức mạnh, thân pháp, thể lực, chakra. Cận chiến ưu tiên sức mạnh rồi HP, tầm xa ưu tiên chakra rồi HP [B].
- **Kỹ năng:** mở theo mốc cấp, học bằng sách. Người chơi thường bỏ một kỹ năng để dồn điểm cho kỹ năng khác [B], tức là có lựa chọn build thật.
- **Hóa thân (HVN):** có mốc +8, +16 và kỹ năng nộ. Bản cập nhật 30/07/2026 đã phải giảm sát thương chuẩn của hóa thân Akira từ 3000 xuống 2000 [A]. Đây là ví dụ rõ về việc hệ thống thêm sau dễ làm lệch cân bằng.

### 3.3 Trang bị và cường hóa

- Cường hóa tối đa +16 [B]. Từ khoảng +5, thất bại làm tụt cấp [B].
- Có hai cách ép: "thường" tốn Yên và "cẩn thận" tốn Lượng nhưng ít rủi ro hơn [B].
- Bảo hiểm giúp đồ +16 thất bại không tụt về +14 [A].
- Ghép 4 viên đá cùng cấp thành 1 viên cấp cao hơn với tỉ lệ 100% [B]. Tách đồ trả lại 50% đá [B].
- Mốc cường hóa mở dòng ẩn: vũ khí +8 mở chí mạng, +12 thêm tấn công [B].

**Vì sao cuốn:** mỗi lần bấm đều hồi hộp, và đá là nơi tiêu thụ tiền của cả nền kinh tế.
**Vì sao gây bỏ game:** người xui có thể mất công sức nhiều ngày chỉ trong vài phút.

### 3.4 Kinh tế ba tiền

| Tiền      | NSO   | HVN  | Vai trò                                 |
| --------- | ----- | ---- | --------------------------------------- |
| Khóa      | Yên   | Yên  | Từ đánh quái, dùng cho nâng cấp cá nhân |
| Giao dịch | Xu    | Xu   | Mua bán giữa người chơi                 |
| Nạp       | Lượng | Vàng | Mua bằng tiền thật                      |

Ngoài tiền, vật phẩm còn chia **khóa / không khóa**. Đá luyện bằng Yên bị khóa, luyện bằng Xu thì không [B]. Đây là chốt chặn quan trọng: nông dân và bot không thể đổ hết tài nguyên cày được ra chợ.

### 3.5 Hoạt động nhóm, PvE và PvP

- **Nhóm:** tối đa 6 người, cộng thêm exp và cùng tính tiến độ nhiệm vụ [B].
- **Boss:** mỗi boss vùng đất huyền thoại chỉ rơi đồ 2 lần mỗi ngày (NSO) [A]. Boss sự kiện HVN có 1 chủ thân và 4 phân thân ở các khu khác nhau, chỉ chủ thân cho quà [A]. Mẹo phân thân buộc người chơi chia nhau đi dò từng khu.
- **PvP:** chiến trường Hắc–Bạch tính điểm [A], lôi đài và giải "Đệ nhất gia tộc" [A].
- **Điểm hiếu chiến:** giết người cộng 1 hoặc 2 điểm, bị giết trừ 1. Trên 14 điểm thì không dùng được bình HP/MP, và chết mất nhiều exp hơn [B]. Luật nhỏ nhưng tự cân bằng nạn PK bừa bãi.

### 3.6 Khuôn sự kiện của HVN [A]

Diều, Trung Thu, Halloween và Noel 2026 dùng **cùng một khuôn**:

1. Đánh quái trong khoảng ±9 hoặc ±10 cấp để nhặt nguyên liệu.
2. Ghép thành **bản thường** (20.000 Xu, 1 điểm, 20 triệu exp) hoặc **bản đặc biệt** (5 Vàng, 2 điểm, 30 triệu exp).
3. Điểm mở mốc quà từ 200 đến 20.000.
4. Thêm boss hoặc hoạt động theo giờ, và một bảng đua top.
5. Noel còn có mốc toàn máy chủ: mỗi 5.000 bánh, cả server được x2 exp trong 12 giờ.

**Tính thử mốc 20.000 điểm của Noel** (sự kiện dài khoảng 30 ngày):

| Cách làm         | Số bánh | Nguyên liệu | Chi phí      | Mỗi ngày  |
| ---------------- | ------- | ----------- | ------------ | --------- |
| Chỉ bản thường   | 20.000  | 800.000     | 400 triệu Xu | ~659 bánh |
| Chỉ bản đặc biệt | 10.000  | 450.000     | 50.000 Vàng  | ~329 bánh |

Với 800.000 nguyên liệu, mốc cuối gần như chỉ dành cho người treo auto cả ngày hoặc người nạp. (Còn vài nguồn điểm phụ như bông tuyết và bít tất, chưa tính vào bảng.)

**Bài học:** khuôn dùng lại được giúp đội nhỏ ra sự kiện hằng tháng. Nên học khuôn này, nhưng đặt mốc cuối thấp hơn nhiều.

---

## 4. Điểm đặc sắc nên giữ

| #   | Điểm hay                               | Vì sao hiệu quả                         |
| --- | -------------------------------------- | --------------------------------------- |
| 1   | Màn hình ngang, chọn mục tiêu rồi đánh | Dễ học, hợp điện thoại, chịu mạng yếu   |
| 2   | Hai phái trong một trường              | Vừa có bản sắc phe, vừa buộc phối hợp   |
| 3   | Cường hóa có mốc và rủi ro             | Mục tiêu dài hạn, tiêu thụ tài nguyên   |
| 4   | Tiền và đồ chia khóa / không khóa      | Có chợ người chơi mà vẫn chống lạm phát |
| 5   | Boss theo giờ và phân thân             | Tạo giờ cao điểm, gắn kết bang hội      |
| 6   | Luật hiếu chiến                        | PK có giá phải trả                      |
| 7   | Khuôn sự kiện lặp lại được             | Chi phí vận hành thấp                   |
| 8   | Nhịp ngày – giờ – tháng rõ ràng        | Luôn có lý do vào lại game              |

## 5. Điểm yếu nên tránh

| Vấn đề                          | Dấu hiệu                                                    | Hướng xử lý                                        |
| ------------------------------- | ----------------------------------------------------------- | -------------------------------------------------- |
| Lỗi sửa chậm                    | Đánh giá trên App Store VN chê nhiều lỗi không được sửa [A] | Viết test cho công thức và giao dịch từ đầu        |
| "Hút máu"                       | Có đánh giá phàn nàn [A]; mốc sự kiện rất cao               | Không bán sức mạnh trực tiếp, có bảo hiểm miễn phí |
| Cày thủ công quá dài            | Người chơi NSO xin auto luyện tập offline [B]               | Cho tu luyện offline có giới hạn                   |
| Chỉ số phình to                 | Phải cắt sát thương chuẩn sau khi ra mắt [A]                | Đặt trần chỉ số và mô phỏng trước                  |
| Người mới khó theo              | Trang chủ không có hướng dẫn                                | Dạy từng hệ thống qua nhiệm vụ                     |
| Thời trang có chỉ số chồng chất | Pet, áo, danh hiệu đều cộng công [A]                        | Thời trang chỉ để đẹp                              |

## 6. So sánh nhanh để chọn hướng

| Khía cạnh    | NSO        | HVN        | Game tu tiên nên                           |
| ------------ | ---------- | ---------- | ------------------------------------------ |
| Nhịp chơi    | Tự tay cày | Auto nhiều | Tự tay ở nội dung khó, auto ở phần lặp lại |
| Lớp nhân vật | 6          | 8          | Bắt đầu 2, đích là 6                       |
| Hệ thống phụ | Vừa phải   | Rất nhiều  | Ít nhưng gắn với chủ đề tu tiên            |
| Sự kiện      | Theo mùa   | Hằng tháng | Bộ máy sự kiện dùng dữ liệu cấu hình       |

## 7. Cần kiểm tra trong game

- [ ] Cấp chọn trường, cấp mở từng kỹ năng
- [ ] Vòng khắc hệ giữa các trường
- [ ] Mốc cấp, số lượt và luật của hang động
- [ ] Tỉ lệ cường hóa hiện tại theo từng cấp
- [ ] Tên và lối chơi 8 lớp của HVN
- [ ] Auto của HVN miễn phí hay trả phí, chạy được khi tắt màn hình không
- [ ] Phí và giới hạn khi bán đồ ở chợ

Chơi mỗi game tới khoảng cấp 30 và quay lại màn hình là đủ để điền danh sách này.

## 8. Ranh giới bản quyền

Học **cơ chế** (đi cảnh, cường hóa, chia phái) là cách làm phổ biến trong ngành. Không dùng lại hình ảnh, âm thanh, tên phái, tên NPC, cốt truyện hay bản đồ. Trên mạng có các kho mã nguồn mang tên Ninja School; không nên dùng vì nguồn gốc và giấy phép không rõ. Trước khi phát hành thương mại nên hỏi luật sư.

---

## Nguồn

**[A]**

- [ninjaschool.vn](https://ninjaschool.vn/), [cập nhật 10/2014](https://ninjaschool.vn/?c=news&id=15), [sự kiện Tết 2014](https://ninjaschool.vn/?c=news&id=17), [máy chủ Kunai](https://ninjaschool.vn/?c=news&id=18)
- [hocvienninja.vn](https://hocvienninja.vn/), [Noel 2026](https://hocvienninja.vn/112/su-kien-noel-2026.html), [Halloween 2026](https://hocvienninja.vn/110/su-kien-halloween-2026.html), [Trung Thu 2026](https://hocvienninja.vn/109/su-kien-trung-thu-2026.html), [Con Diều Tuổi Thơ](https://hocvienninja.vn/106/su-kien-con-dieu-tuoi-tho.html), [chỉnh Hóa Thân](https://hocvienninja.vn/105/cap-nhat-dieu-chinh-hoa-than.html), [Nhập Môn S4](https://hocvienninja.vn/108/su-kien-nhap-mon-nhan-gia-s4-kotan.html), [bảng xếp hạng](https://hocvienninja.vn/top)
- [HVN trên App Store VN](https://apps.apple.com/vn/app/h%E1%BB%8Dc-vi%E1%BB%87n-ninja-shinobi-battle/id6474729571)

**[B]**

- [Phân tích 3 trường 6 phái, 2017](https://gamebuffateamobi.blogspot.com/2017/05/ninja-schoolphan-tich-chi-tiet-ve-3.html)
- [Nội công, ngoại công 6 phái](http://javaplus.hexat.com/index/__xtblog_entry/9655501-th-ng-tin-n-i-c-ng-v-ngo-i-c-ng-6-ph-i-ninja-school)
- [Hướng dẫn chơi, diễn đàn 2013](https://chiase123.com/f57/huong-dan-choi-ninja-school-online-t12224.html)
- Chỉ đọc được trích đoạn tìm kiếm: [bảng giá nâng cấp](https://hieumobile.com/game/tin-tuc-game/bang-gia-nang-cap-vu-khi-ninja), [những điều cần biết](http://batga3.wap.sh/blog/index.html/__xtblog_entry/8762379-ninja-school-n-n-o-c-nh-ng-i-u-v-ninja-c-n-bi-t), [cách cộng tiềm năng](https://ai-hay.vn/cach-cong-diem-tiem-nang-ninja-school-pN1UmIYhPFm), [bài review Windows Central](https://www.windowscentral.com/ninja-school-review), [tin ra mắt trên Sóng Trẻ](https://songtre.com.vn/game-di-dong-ninja-school-online-dem-nguoc-ngay-ra-mat-p1862.html), [Ninja School trên App Store](https://apps.apple.com/vn/app/ninja-school/id1024886709)
