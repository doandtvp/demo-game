# Kế hoạch 3: đại tu hình ảnh, hoạt ảnh, chiêu thức và giao diện

**Trạng thái:** đã duyệt ngày 30/12/2026, giai đoạn 0 gần xong, giai đoạn 1 đang làm, xem mục 14. Làm trước kế hoạch 2.
**Mẫu:** `C:\Projects\demo-game\mau-hinh-moi` (mã vẽ và trang so sánh cũ/mới).

## 0. Tóm tắt

- **Đích:** mỗi nơi nhìn là nhớ, có chiều sâu và có chuyện để kể; người, quái cử động như có suy nghĩ; chiêu thức mượt, đã tay; giao diện là đồ vật trong thế giới này.
- **Cách làm:** giữ bộ xương, động tác, luật chơi. Thay bút vẽ, dựng lại phông nền nhiều lớp, thêm ánh sáng, diễn lại 42 chiêu, vẽ lại toàn bộ giao diện. Hình vẫn do code vẽ, không thêm file ảnh, không chép hình của game khác.
- **Không đổi:** sát thương, hồi chiêu, tầm đánh, chỗ đứng, va chạm, nhiệm vụ, bản lưu. `check/rules` phải trùng mốc từ đầu tới cuối.
- **Thứ tự:** nền kỹ thuật → Thanh Vân chạy thật → sáu phái và chiêu → giao diện → ba cụm bản đồ → tổng duyệt.

## 1. Hiện trạng, đo ngày 30/12/2026

| Thấy gì                                                                                                     | Hậu quả                                                  |
| ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Cả 15 kiểu cảnh dùng chung một hàm vẽ đồi (`hills.ts`), chỉ khác màu và độ cao                              | Trong hang cũng có đồi; Hải Kiếp Đài giữa biển mà có núi |
| Không có lớp nào đứng trước nhân vật                                                                        | Cảnh phẳng như tờ giấy                                   |
| Bục nào cũng là thanh mỏng, vách nào cũng là khối chữ nhật                                                  | Vùng nào cũng thấy giống nhau                            |
| Mỗi chất liệu 3 sắc độ, nhân vật cao 41 điểm ảnh                                                            | Thô, thiếu nét                                           |
| Lời ghi trong rương và bia rất hay (người thợ rối, chín vết cào, mâm cơm sáu bát) nhưng cảnh không vẽ gì cả | Chuyện chỉ nằm trong chữ                                 |
| 32 trên 42 chiêu mở đầu bằng cùng một vòng trận ba cỡ, chỉ đổi màu                                          | Sáu phái đánh nhìn na ná nhau                            |
| Trúng đòn chỉ khựng khi chí mạng, 42 ms; đổi động tác là cắt ngang                                          | Đánh chưa có sức nặng, chưa mượt                         |
| Bản đồ nhỏ gần như trống; bảng lò rèn, đạo hữu bỏ trắng nửa bảng; màn dọc chữ đè lên cảnh                   | Giao diện chưa giúp được người chơi                      |

### Bộ nhớ hình

Điện thoại 844 × 390, mức cho phép 260 MB. Cột mục tiêu là đích phải đạt, chưa đo.

| Nhóm                        | Nặng nhất hiện nay | Nếu chỉ phóng đôi | Mục tiêu     | Cách đạt                                    |
| --------------------------- | ------------------ | ----------------- | ------------ | ------------------------------------------- |
| Mặt đất (hai vùng gần nhất) | 63 MB              | 252 MB            | 60 MB        | Chia mảnh, chỉ vẽ quanh màn hình            |
| Quái                        | 58,6 MB            | 234 MB            | 55 MB        | Cắt phần trống quanh từng khung             |
| Hiệu ứng                    | 65,9 MB            | 264 MB            | 45 MB        | Cắt phần trống, bỏ hiệu ứng của vùng đã rời |
| Một bộ áo                   | 10,2 MB            | 43,3 MB           | **9 MB**     | Cắt phần trống. **Đã đo trên mẫu: 8,8 MB**  |
| Phông nền                   | 4,9 MB             | 20 MB             | 20 MB        | Bảy lớp, lớp xa vẽ nhỏ rồi lặp              |
| Còn lại                     | khoảng 23 MB       | 90 MB             | 25 MB        | Cắt phần trống                              |
| **Cả vùng nặng nhất**       | **216 MB**         | quá mức           | **≤ 230 MB** |                                             |

Bản đồ rộng nhất là 4.000 điểm ảnh, phóng đôi thành 8.000. Nhiều điện thoại chỉ nhận ảnh tối đa 4.096, nên chia mảnh mặt đất là việc **bắt buộc**.

## 2. Mười luật hình ảnh

Mọi thứ vẽ mới đều theo mười luật này. Tên trong ngoặc vuông là nguồn, có liên kết ở cuối bài. Khi làm xong giai đoạn 1 thì chép vào `rule.md` mục 7.

1. **Bảy sắc độ mỗi chất liệu.** Chỗ sáng ngả ấm, chỗ tối ngả lạnh và đậm. Không chỉ thêm đen, thêm trắng. [Pixel Joint, Slynyrd 1]
2. **Vẽ theo mảng.** Điểm ảnh lẻ chỉ dành cho mắt, tia lấp lánh. Giữa mảng để trống cho mắt nghỉ. [Pixel Joint, Slynyrd 15, 44]
3. **Bóng theo khối và theo nguồn sáng của vùng,** không tối dần đều từ mép vào giữa. [Pixel Joint]
4. **Càng xa càng nhạt, càng ít màu, càng ngả màu trời.** Lớp gần nhất đậm và tương phản nhất. [Slynyrd 11, 62]
5. **Người, quái, đạn luôn rực hơn nền.** Nền giữ màu trầm để hiểm nguy đọc được ngay. [Dead Cells, League of Legends]
6. **Mỗi nhân vật, mỗi loài có một hình khối riêng,** tô đen vẫn nhận ra. [Owlboy]
7. **Mỗi nơi có một đường chân trời riêng và một điểm nhấn** không nơi nào khác có.
8. **Cảnh kể chuyện.** Nơi có người ở thì thấy sự sống, nơi hoang tàn thì thấy vết tích. Lấy từ lời truyện đã có. [Owlboy]
9. **Động tác ba nhịp:** lấy đà ngắn, bung thật nhanh, thu về chậm. Lấy đà quá dài thì điều khiển thấy ì. [Slynyrd 9, GDQuest]
10. **Hiệu ứng có một điểm chính.** Sáng nhất đúng lúc trúng đòn, đầu đạn sáng hơn đuôi, xong việc là tan ngay. Không dùng đen tuyệt đối, trắng tuyệt đối trừ một khung chớp. [League of Legends]

## 3. Nền kỹ thuật

| Việc                  | Làm gì                                                                                                                                                              | Đạt khi                                                        |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| **Bút vẽ mới**        | Đưa bút của mẫu vào `art/drawing`: 2 điểm ảnh cho một đơn vị game, khối có sáng tối, vải có nếp, tự tách lớp, viền mực ngả màu. Bảng màu 3 sắc cũ tự nới thành 7    | Vẽ được mẫu Thanh Vân từ trong repo                            |
| **Cắt phần trống**    | Mỗi khung chỉ giữ phần có hình, ghi kèm chỗ đặt. Dùng cho áo, quái, hiệu ứng, nhân vật truyện                                                                       | Một bộ áo ≤ 9 MB                                               |
| **Vẽ dần**            | Đứng yên và chạy vẽ trước, động tác khác vẽ tranh thủ giữa các khung hình. Máy này vẽ 405 khung hết 2,2 giây, điện thoại chưa đo                                    | Đổi đồ, gặp người lạ không khựng quá 17 ms                     |
| **Chia mảnh mặt đất** | Mảnh 512 × 512, vẽ trước khi tới, bỏ khi đi xa. Hạt giống tính theo ô, nên vẽ mảnh nào trước cũng ra cùng một cảnh                                                  | Không ảnh nào quá 2.048; chạy hết bản đồ không thấy mảnh trống |
| **Mức phóng chẵn**    | Điểm ảnh nhỏ đi một nửa nên mức phóng phải là số chẵn, nếu không hạt to hạt nhỏ. Điện thoại nâng giới hạn độ nét từ 2 lên 3, để 360 × 800 và 390 × 844 đều ra mức 4 | Điểm ảnh vuông đều ở 360, 390, 844, 1366, 1920                 |
| **Bảy lớp chiều sâu** | Xem bảng dưới                                                                                                                                                       | Thay được `hills.ts` ở mọi vùng                                |
| **Ánh sáng**          | Mỗi vùng khai hướng và màu nắng, màu bóng, màu viền sáng. Nhân vật và quái nhuốm màu ấy, có bóng dưới chân. Đèn, lửa, chiêu thức hắt sáng lên người ở gần           | Cùng một nhân vật đứng ở hang và ở biển nhìn khác nhau rõ      |
| **Công cụ mới**       | `view/compare`: ảnh cũ và mới cạnh nhau. `check/readability`: đo độ tách của quái, đạn, vòng báo đòn so với nền phía sau                                            | Chạy được cho mọi cảnh trong `scenes.ts`                       |

**Bảy lớp, từ xa tới gần**

| Lớp          | Trôi theo máy quay | Có gì                                                |
| ------------ | ------------------ | ---------------------------------------------------- |
| 1. Trời      | 0                  | Màu trời, mặt trời hay trăng, sao                    |
| 2. Rất xa    | 0,06               | Đường chân trời riêng của vùng                       |
| 3. Xa        | 0,15               | Điểm nhấn lớn: thác, tháp, xác tàu                   |
| 4. Vừa       | 0,3                | Rừng, mái nhà, vách đá                               |
| 5. Sau lưng  | 0,6                | Cây, cột, hang ngách ngay sau chỗ đứng               |
| 6. Sân chơi  | 1                  | Đất, bục, nhà, người, quái                           |
| 7. Tiền cảnh | 1,3                | Cành lá, cỏ cao, mỏm đá tối. Người tới gần thì mờ đi |

Giữa các lớp có sương, bụi hay bọt nước. Tiền cảnh không bao giờ che quái, đạn hay vòng báo đòn.

**Thử, chưa hứa:** đá và áo đổi sáng tối theo ngọn đèn đi ngang, như Dead Cells và Eastward. Bút vẽ mới đã biết hướng từng mặt nên làm được, nhưng tốn gấp đôi bộ nhớ. Chỉ thử ở Hắc Phong Động, nặng quá thì bỏ.

## 4. Quy trình cho mỗi bản đồ

1. **Đọc lại lời truyện** của nơi đó, viết một câu "hồn".
2. **Tìm tham khảo ngay lúc làm:** cảnh thật, game có cảnh tương tự, bài dạy vẽ đúng thứ khó nhất ở đó (nước, đá, tơ nhện). Ghi nguồn vào mục 5.
3. **Phác ba mảng sáng, vừa, tối.** Thu nhỏ còn 200 điểm ảnh vẫn nhận ra nơi nào thì mới vẽ tiếp.
4. **Vẽ bảy lớp,** rồi bục, vách, đồ vật.
5. **Thắp sáng, cho chuyển động.**
6. **Vẽ quái của vùng cùng lúc,** để người và cảnh hợp nhau.
7. **Chụp so sánh** cũ và mới, gửi chủ repo xem.

**Một bản đồ chỉ coi là xong khi:**

- [ ] Che tên đi vẫn đoán ra nơi nào; đường chân trời không giống vùng khác.
- [ ] Đủ bảy lớp. Đi hai màn hình là gặp một điểm nhấn.
- [ ] Có ít nhất ba vật kể chuyện lấy từ lời truyện.
- [ ] Có ít nhất năm thứ chuyển động, một thứ phản ứng khi người chơi đi qua.
- [ ] `check/readability` đạt; `check/rules` trùng mốc.
- [ ] Khung hình ≤ 17 ms, bộ nhớ ≤ 230 MB.

## 5. Từng nơi

Mỗi vùng ghi: **điểm nhấn**, **chiều sâu** (xa tới gần), **bục và vách**, **kể chuyện**, **sống động**, **tham khảo** ban đầu.

### 5.1 Cụm Luyện Khí

**Thanh Vân Thôn. Hồn: nhà là nơi có khói bếp.**

- Điểm nhấn: cây cổ thụ giữa thôn, trên ngọn có chòi gỗ trẻ con.
- Chiều sâu: núi đá vôi mờ, thác nhỏ → ruộng, mái nhà xa có khói → bụi cây → nhà, giếng, hàng rào → cành đào rủ, cỏ lau.
- Bục và vách: sàn phơi, mái hiên, cành cổ thụ, giàn bầu.
- Kể chuyện: chiếc còi trúc treo trên chòi; gậy của Mộc Lão dựng cạnh hai đôi dép, một lớn một nhỏ; lò rèn của Đại Ngưu đỏ than.
- Sống động: khói bếp, gà mổ thóc chạy dạt khi có người, đèn lồng đung đưa, áo phơi, lá rơi.
- Tham khảo: làng dưới núi đá vôi Tràng An; mẫu đã làm.

**Linh Điền. Hồn: ruộng nuôi người ba trăm năm.**

- Điểm nhấn: ruộng bậc thang ngậm nước soi bóng trời, dòng linh khí xanh chảy từ biển mây xuống.
- Chiều sâu: đỉnh Vân Hải chìm trong mây → sườn ruộng bậc thang → guồng nước, chòi canh → bờ ruộng, bù nhìn → bông lúa thuốc cúi đầu.
- Bục và vách: bờ ruộng kè đá, cầu tre, sàn guồng nước.
- Kể chuyện: nắp hầm tránh loạn hé mở, thấy hình sói đen nuốt trăng; hòm thuốc khắc tên Tô Mộc; hộp trà để dành "cho ngày con về".
- Sống động: lúa rạp theo gió và theo bước chân, guồng nước quay, chuồn chuồn, mặt nước gợn.
- Tham khảo: ruộng bậc thang Mù Cang Chải; [Slynyrd 10] về nước.

**U Minh Trúc Lâm. Hồn: có ai đó đang nhìn mình.**

- Điểm nhấn: Vọng Thiên Đài cao trên ngọn trúc, trăng lọt đúng khe.
- Chiều sâu: trúc xa chỉ còn vệt nhạt → sương bò → trúc vừa → trúc gần có đốt, có rêu → lá trúc tối quệt ngang màn hình.
- Bục và vách: giàn trúc buộc lạt, cầu treo, rễ trúc bện, gò đá rêu.
- Kể chuyện: suối cạn còn cây cầu; mộ gió của kiếm khách cắm thanh kiếm gãy; vết vuốt sói trên thân trúc.
- Sống động: cả rừng nghiêng theo từng đợt gió, chuông gió rung khi gió tới, đom đóm, vài đôi mắt mở rồi nhắm.
- Tham khảo: tranh trúc thủy mặc; [Slynyrd 15].

**Hắc Phong Động. Hồn: con sói này đang tìm đường ra.**

- Điểm nhấn: giếng trời duy nhất ở cuối hang, một cột sáng rọi xuống chỗ Lang Vương.
- Chiều sâu: khoảng tối sâu có hồ ngầm → cột nhũ đá → dây rễ, cầu ván → vách gần ẩm ướt → mỏm nhũ đá đen sát máy quay. **Bỏ hẳn đồi.**
- Bục và vách: gờ đá, nhũ gãy, ván của thợ săn đóng tạm.
- Kể chuyện: chín vết cào càng lúc càng nông, đều hướng ra cửa; bích họa chín tầng trời có dấu tay mới; trại thợ săn bỏ dở.
- Sống động: gió đẩy bụi thành luồng, giọt nước rơi, dơi bay lên khi có người, linh đăng chao.
- Tham khảo: giếng trời hang Sơn Đoòng; bài dạy ánh sáng trong hang tìm lúc làm.

**Độ Kiếp Đài. Hồn: trời đang hỏi.**

- Điểm nhấn: mắt bão ngay trên đài, mỗi đợt mở to thêm.
- Chiều sâu: mây cuộn nhiều tầng → đỉnh núi nhọn thấp dưới chân → xích sắt và cột thu lôi → mặt đài khắc trận đồ → đá vụn lơ lửng.
- Bục và vách: phiến đá nứt được xích giữ lại.
- Kể chuyện: tên những người độ kiếp trước khắc dưới chân cột, có tên bị sét gạch ngang.
- Sống động: chớp soi sáng cả cảnh trong một khung hình, đá rung, áo tóc bị hút lên trời.
- Tham khảo: cảnh bão trên đỉnh núi; bài vẽ sét tìm lúc làm.

### 5.2 Cụm Trúc Cơ

**Vân Hải Nhai. Hồn: chờ người dưới đất ngẩng lên.**

- Điểm nhấn: con diều giấy căng dây trên đảo xa, đi đâu cũng thấy.
- Chiều sâu: tầng trời có bóng đảo lớn → biển mây cuộn chậm → đảo nhỏ có thác đổ vào mây → đảo chính → mây trắng lướt qua trước mặt.
- Bục và vách: đá đảo có rễ rủ, mây đặc có mép sáng, cầu dây.
- Kể chuyện: hòn đảo chìm nửa trong mây; bia Cửu Thiên khắc chín nấc, nấc cuối trống.
- Sống động: đàn hạc bay xa, đảo nhấp nhô, bóng mây lướt trên mặt đất, cỏ rạp khi ngự kiếm sát qua.
- Tham khảo: biển mây Tà Xùa; đảo trời trong Owlboy.

**Hội Tiên Phong. Hồn: ba tông cãi nhau ba trăm năm trên một ngọn núi.**

- Điểm nhấn: ba điện ba kiểu mái, ba màu, chen nhau trên cùng sườn núi.
- Chiều sâu: đỉnh núi trong sương → tháp chuông, thác → bậc đá dài có đệ tử tí hon đi lại → điện, sân luyện → cành tùng, lư hương.
- Bục và vách: mái điện, lan can đá, giàn giáo đang sửa.
- Kể chuyện: bia "nợ ba vò rượu" có bốn vò xếp dưới chân; giấy vẽ Cốc chủ râu dài bay trên nóc điện; sân luyện chia vạch sơn ba màu.
- Sống động: đệ tử tập kiếm, quét sân; khói hương; chuông; cờ ba tông phất ngược chiều nhau.
- Tham khảo: chùa Yên Tử; ba lối nhìn xa trong tranh sơn thủy của Quách Hy (nhìn lên, nhìn sâu vào, nhìn ngang).

**Huyết Phong Lâm. Hồn: đẹp quá nên đáng ngờ.**

- Điểm nhấn: cây phong khổng lồ treo đầy rối gỗ và kén tơ.
- Chiều sâu: trời chiều đỏ → tán phong dày như lửa → thân cây đen → tơ nhện giăng → lá đỏ rơi sát máy quay.
- Bục và vách: cành phong, tơ căng, sàn xưởng rối.
- Kể chuyện: xưởng của người làm rối gánh nước cho mẹ, đôi quang gánh còn đó; hang cáo có trâm bạc khắc sóng; cột khắc mười hai vạch, gạch dần từng vạch.
- Sống động: lá rơi thành xoáy khi chạy qua, rối xoay đầu nhìn theo, tơ rung, kén phập phồng.
- Tham khảo: rừng phong mùa thu; cách Dead Cells dùng màu bù để tạo ngột ngạt.

**Cổ Chiến Trường. Hồn: xin đừng khắc tên, để mẹ còn hy vọng.**

- Điểm nhấn: bộ xương thú khổng lồ dưới trăng máu, giáo cắm dày như rừng.
- Chiều sâu: trăng máu, thành Huyết Nguyệt đổ nghiêng → tường thành vỡ → máy bắn đá, cờ rách → chiến hào, bia → giáo gãy tối trước mặt.
- Bục và vách: ván chiến hào, xe gãy, khiên chồng, xương sườn.
- Kể chuyện: bia khắc số, không khắc tên; bức thư gấp gọn; hòm quân y còn cuộn băng. Đèn dẫn hồn thắp lên thì bóng lính quanh đó quay mặt lại rồi tan.
- Sống động: tàn lửa, cờ rách phất, sương thấp, quạ bay lên, trăng nhuộm viền đỏ lên mọi thứ.
- Tham khảo: Blasphemous về phế tích; thành cổ sau trận đánh.

**Kiếm Trủng Bí Cảnh. Hồn: vạn thanh kiếm đang ngủ.**

- Điểm nhấn: mộ kiếm thành núi, Giao Long cuộn quanh.
- Chiều sâu: vòm pha lê tối → thác ánh sáng → rừng kiếm xa → kiếm cắm quanh sân → pha lê đen trước mặt. Bốn phòng bốn tông màu.
- Bục và vách: sống kiếm khổng lồ, pha lê, bệ đá.
- Kể chuyện: mỗi thanh kiếm một chuôi khác nhau, vài thanh còn tua, còn dải lụa.
- Sống động: đi tới đâu kiếm rung và sáng tới đó, bụi sáng bay ngược lên.
- Tham khảo: hang pha lê; bài vẽ pha lê tìm lúc làm.

### 5.3 Cụm Kim Đan

**Vọng Hải Trấn. Hồn: thẻ nào cũng khắc chữ "đi", chưa thẻ nào khắc chữ "về".**

- Điểm nhấn: hàng thẻ tre dài dọc bến, gió thổi lách cách.
- Chiều sâu: chân trời biển, mây bão xa → thuyền kéo lên bãi → nhà sàn, lưới rách → bến gỗ, quán trọ → cọc buộc thuyền, lưới treo.
- Bục và vách: cầu tàu, mái quán, sạp cá, mạn thuyền.
- Kể chuyện: lời khấn nhiều nét chữ chồng nhau trên nóc quán; đèn trước cửa nhà nào cũng thắp; Cả Lộc tự trói mình vào cọc.
- Sống động: sóng liếm bãi, hải âu, đèn chao, cá khô đu đưa, bóng người sau cửa sổ.
- Tham khảo: làng chài miền Trung.

**Toái Tinh Hải. Hồn: sao từng có người ở.**

- Điểm nhấn: mảnh sao khổng lồ cắm nghiêng giữa biển, trên đó còn khung cửa sổ sáng đèn.
- Chiều sâu: trời đêm có vết rách → mảnh sao xa → xác tàu Phúc Lộc, Bình An, Hồng Nhạn → rạn đá, nước nông → sóng và bọt trước mặt.
- Bục và vách: mạn tàu vỡ, mảnh sao, san hô, cột buồm.
- Kể chuyện: áo trẻ con phơi trên rương; chai thư mắc cột buồm; chữ khắc trong mảnh sao: "sàn nhà lại nghiêng thêm một chút".
- Sống động: nước soi bóng người và chớp, sét soi rõ xác tàu một nhịp, vụn sao lấp lánh dưới đáy.
- Tham khảo: vịnh Hạ Long; [Slynyrd 10]; mặt nước soi bóng của Kingdom.

**Hải Kiếp Đài. Hồn: lần này trời hỏi giữa biển.** Đài đá giữa xoáy nước, sóng cao như tường ở lớp xa, mưa ngang. Cá Ông lượn mờ dưới mặt nước. Khác hẳn Độ Kiếp Đài: ngang và nước, thay vì dọc và mây.

**Dạ Minh Đảo. Hồn: một nghìn chín mươi tư đêm có người ngồi đếm.**

- Điểm nhấn: hải đăng trên đỉnh, chùm sáng quét qua cả đảo theo nhịp.
- Chiều sâu: biển đêm, đoàn thuyền mờ → vách đảo xoắn ốc → rừng phát quang → nhà thuốc của Thẩm Sương → tán lá sáng viền trước mặt.
- Bục và vách: nấm lớn, rễ bám vách, bậc đá, thang dây.
- Kể chuyện: vách đầy vạch đếm; chiếc giày cháy sém; giường thủy thủ xếp hàng, chăn đắp ngay ngắn; bia thứ ba khắc dở.
- Sống động: nấm sáng lên khi đặt chân, bướm đêm bay theo đèn, bóng người quét dài khi hải đăng đi qua.
- Tham khảo: rừng nấm phát quang; ngọn hải đăng trong đêm.

**Vùng Bão Không Tan.** Biển động nhìn từ trên cao, cột mây dựng đứng, khe trời sáng phía cuối là đích. Lưng Cá Ông nổi lên thành bóng lớn. Mưa quất chéo theo chiều gió đang đẩy người chơi. **Bỏ hẳn đồi.**

**Sân Hải Đăng.** Ngọn đèn là nguồn sáng duy nhất: đèn yếu thì cảnh co lại, đèn khỏe thì thấy tới chân trời. Mỗi đợt đêm tối thêm, đợt cuối hé rạng đông.

**Ngư Tinh, ba phòng ba thế giới.** Mũi thuyền: đầu cá to hơn màn hình, mắt đảo theo người. Trong bụng: vách thịt phập phồng theo nhịp tim, xác thuyền kẹt giữa xương sườn. Đỉnh hải đăng: gà trắng giữa nền trời giả hồng, mỗi lần gáy trời chớp sang màu sai.

**Trầm Thiên Cung. Hồn: hạt mưa ba trăm năm chưa chạm đất.**

- Điểm nhấn: mảnh trời xanh còn mây trắng nằm dưới đáy biển, và một hạt mưa đứng yên.
- Chiều sâu: mặt nước sáng trên cao → cung điện úp ngược → đoàn thuyền chìm → cột, xà nhà, san hô → rong tối trước mặt. Xuống sâu thì nước từ lam sang chàm rồi gần đen, tới mảnh trời thì sáng bừng.
- Bục và vách: xà nhà, mái ngói phủ hà, vỏ sò, san hô bàn.
- Kể chuyện: mâm cơm sáu cái bát úp trên xà; bia ngọc gửi người giữ đèn.
- Sống động: tia nắng nước lay, bọt khí, cá đàn tản ra khi tới gần, rong uốn, tóc áo trôi chậm hơn trên cạn.
- Tham khảo: [Slynyrd 27]; Dave the Diver về chiều sâu dưới nước.

**Ký Ức Trong Ngọc.** Vẽ như mực loang trên giấy: chỉ đứa trẻ, chiếc đèn và người chơi có màu. Cảnh chỉ hiện quanh chỗ mình đứng, ngồi xuống thì màu loang ra cả ruộng.

**Thận Lâu.** Vách xà cừ đổi màu theo góc nhìn. Khi Tả Sứ đổi cảnh, sân bị "vẽ đè" từ mép vào giữa bằng cảnh của trận trùm cũ, nhưng luôn sót một mảng xà cừ lộ ra.

## 6. Quái, thủ lĩnh, trùm

**Chung cho mọi loài**

- Mỗi loài có **một nét riêng**, **một thói quen lúc rảnh** và **một thế lấy đà** mà nhìn dáng là biết sắp đánh gì.
- Thói quen chỉ là hình diễn thêm, không đổi cách quái suy nghĩ. Gặp người chơi thì giật mình một nhịp rồi mới lao vào, vẫn đúng thời gian hiện tại.
- Trúng đòn thì lệch theo hướng đòn. Ngã mỗi loài một kiểu, bớt dùng chung cách tan thành bụi.
- Tinh anh và thủ lĩnh khác **hình dáng**, không chỉ to hơn và đổi màu.

| Loài                      | Nét riêng                                    | Lúc rảnh                             | Thế lấy đà                      |
| ------------------------- | -------------------------------------------- | ------------------------------------ | ------------------------------- |
| Mộc Nhân                  | Mặt vẽ than nguệch ngoạc của trẻ con         | Lắc lư kêu cót két                   | Không đánh                      |
| Linh Thử                  | Má phồng nhét đầy linh thảo                  | Đứng hai chân ngửi, rửa mặt          | Dí mũi xuống đất, đuôi dựng     |
| Sơn Trư                   | Bờm bùn khô, cỏ mọc trên lưng                | Ủi đất, hắt hơi                      | Cào chân, phun khói mũi         |
| Trúc Yêu                  | Mặt nạ là đốt trúc nứt                       | Đứng im giả làm cây                  | Cong người như cung             |
| Thanh Xà                  | Vảy ánh ngọc, hoa trên đầu                   | Cuộn tròn phơi mình                  | Bạnh cổ, thu mình               |
| Hắc Biên                  | Cánh rách, mắt sáng trong tối                | Treo ngược ngủ                       | Gập cánh thành mũi dao          |
| Hắc Lang                  | Bờm như khói đen                             | Liếm vuốt, ngẩng nghe gió            | Hạ thấp vai                     |
| Vân Hạc                   | Đuôi cánh tan thành mây                      | Rỉa lông, đứng một chân              | Ngửa cổ, xòe cánh               |
| Thạch Linh                | Mầm cây trên đầu (đã vẽ mẫu)                 | Ngồi xuống giả làm đá, chim đậu      | Giơ tay qua đầu                 |
| Hồng Vĩ Hồ                | Chóp đuôi là lửa                             | Đuổi đuôi mình, ngáp                 | Đuôi xòe như quạt               |
| Huyết Văn Chu             | Hoa máu mặt quỷ trên bụng                    | Dệt tơ, đu dây                       | Nhổm bốn chân trước             |
| Mộc Khôi Lỗi              | Còn quang gánh trên vai                      | Làm động tác gánh nước               | Khớp xoay ngược, đao bật ra     |
| Âm Binh                   | Giáp rỗng có lửa xanh, thiếu một món mỗi tên | Đứng gác, chỉnh mũ                   | Nâng khiên, hạ giáo             |
| Quỷ Đăng                  | Mặt người mờ trong giấy đèn                  | Bay quanh bia như tìm tên            | Phồng to, sáng chói             |
| Huyết Nguyệt Giáo Đồ      | Mặt nạ sứ mỗi người một vết nứt              | Quỳ khấn trăng                       | Vạch vòng tròn máu              |
| Toái Giáp Giải            | Mai dát mảnh sao                             | Chùi mảnh sao cho sáng               | Giơ càng che mặt                |
| Kiếm Ngư                  | Mang theo vũng nước của mình                 | Lượn vòng, quẫy đuôi                 | Chúc đầu, nước dồn về đuôi      |
| Dạ Quang Điệp             | Cánh in hình con mắt                         | Đậu, khép mở cánh theo nhịp hải đăng | Rũ cánh, phấn dồn lại           |
| Thủy Thủ Mộng Du          | Nhắm mắt, còn ôm vật thân                    | Dò dẫm, gọi tên ai đó                | Tay chìa ra, người đổ tới       |
| San Hô Vệ                 | Cá nhỏ sống trong ngực                       | Đứng im cho cá ra vào                | Cá trốn hết, nắm tay siết       |
| Giao Nhân Nhạc Sư         | Tóc trôi như rong                            | Dạo nhạc, cá bơi quanh               | Hít sâu, sóng âm gợn            |
| Tâm Ma, Kẻ Canh Đầu Ruộng | Bóng của chính mình, mép tan như mực         | Bắt chước người chơi, chậm nửa nhịp  | Lặp lại đúng thế của người chơi |

**Thủ lĩnh** (mỗi con thêm một cảnh ra mắt ngắn, không khóa điều khiển):

- **Trư Đại Vương:** lưng thành gò đất có cây con.
- **Trúc Mẫu:** áo choàng lá trúc, trúc non mọc theo bước chân.
- **Dạ Dực Vương:** cánh che kín trần hang.
- **Cự Nham Tướng:** vai đội cả mảnh đảo mây có thác nhỏ.
- **Cửu Vĩ Hồ Cơ:** nửa người nửa hồ, mỗi đuôi tắt lửa khi mất máu.
- **Thiên Công Khôi Lỗi:** nhiều tay, chạm trổ tinh xảo, dây rối đứt.
- **Âm Tướng Quân:** cưỡi ngựa xương, cờ không chữ.
- **Ngao Đảo:** đảo có dừa, rương, chòi; đầu ngẩng lên thì cả đảo nghiêng.
- **Điệp Hậu:** cánh như áo lễ, rụng phấn thành đường sáng.
- **Giao Nhân Hậu:** luôn che mặt, lệ rơi hóa ngọc nảy trên nền.

**Trùm** (ba giai đoạn máu, ba dáng khác nhau):

- **Hắc Phong Lang Vương:** kiệt sức mà vẫn oai, đánh gần giếng trời thì ngoái nhìn ánh sáng.
- **Thủ Kiếm Giao Long:** kiếm cổ cắm lưng rụng dần theo máu.
- **Huyết Nguyệt Hộ Pháp:** vầng trăng sau lưng khuyết dần, mặt nạ nứt lộ nửa mặt người.
- **Ngư Tinh:** đầu cá, Tim Ngư Tinh và Gà Gáy Giả là ba dáng của cùng một con, chung màu mắt vàng để người chơi nhận ra. Cảnh ở mục 5.3.
- **Huyết Nguyệt Tả Sứ:** thư sinh thổi sáo, cổ áo và tay áo lệch dần khi mất bình tĩnh. Bóng Lang Vương, Bóng Giao Long, Bóng Hộ Pháp hiện như tranh khảm xà cừ, mép còn dở; vật ảo vẫn không có bóng dưới chân như luật cũ.

## 7. Nhân vật

### 7.1 Sáu phái, sáu dáng

Hiện sáu phái chung một dáng áo, chỉ khác màu và vũ khí. Đổi thành:

| Phái    | Dáng                                             | Đứng yên thì                            | Chạy                              |
| ------- | ------------------------------------------------ | --------------------------------------- | --------------------------------- |
| Kiếm Tu | Áo dài thẳng, phát quan, vạt sắc như lưỡi kiếm   | Chắp tay sau lưng, tuốt kiếm nhìn lưỡi  | Lao thấp, kiếm kéo sau            |
| Pháp Tu | Tay áo rộng, bùa ở đai, sách lơ lửng bên hông    | Bấm đốt ngón tay, lửa nhỏ nhảy trên tay | Lướt nhẹ, chân gần như không chạm |
| Thể Tu  | Vai trần, da thú, dây thừng quấn tay, người to   | Vác rìu lên vai, bẻ cổ                  | Nặng, đất rung nhẹ                |
| Cung Tu | Áo choàng ngắn, băng tay, ống tên, cài lông chim | Thử dây cung, nhìn xa                   | Cúi người, bước dài               |
| Cầm Tu  | Áo nhiều lớp voan, dải lụa dài, trâm hoa         | Lên dây đàn, dạo vài nốt                | Lụa bay thành vệt                 |
| Ảnh Tu  | Khăn che mặt, áo bó, vạt xé, xích quấn cẳng tay  | Quay nguyệt nha, lùi vào bóng           | Khom sát đất, để lại mực          |

- **Áo tám bậc:** cứ hai bậc đổi một kiểu cắt và phụ kiện (vai, viền, choàng, đai), không chỉ đổi màu. Tổng 24 kiểu.
- **Vũ khí 6 × 8 bậc:** bậc nào cũng có hình riêng, từ bậc 5 có hiệu ứng nhẹ trên lưỡi. Cặp nguyệt nha của Ảnh Tu giữ nguyên thiết kế đã chốt.
- **Biểu cảm:** thường, nghiêm, đau, cười. Máu thấp thì thở gấp, ôm vết thương. Thấy trùm thì nắm chặt vũ khí.
- **Đoạn nối:** bật chạy, phanh, quay người, đáp nhẹ, đáp nặng, rút và cất vũ khí, hết chiêu về thế đứng. Mỗi đoạn 60–120 ms và bị ngắt ngay khi người chơi bấm nút khác, nên không thêm độ trễ.

### 7.2 Người trong truyện

Mười bảy người đã có động tác riêng khá hay (Trúc Ông gật gù rồi giật mình, Cả Lộc tự trói vào cọc). Giữ hết, vẽ lại đẹp hơn và thêm:

- **Chân dung bán thân** trong hộp thoại, ba biểu cảm mỗi người, đổi theo câu nói. Đây là chỗ có hồn nhất mà hiện chưa có.
- **Biết có người tới:** ngẩng nhìn, dừng tay, quay lại việc đang làm khi mình đi.
- **Đổi theo truyện:** Tô Mộc từ áo rách sang áo lành sau khi về nhà; Thẩm Sương hết quầng mắt khi thủy thủ tỉnh; Lão Giữ Đèn sau nhiệm vụ 52 được ngủ.

### 7.3 Người và vật quanh ta

- Thôn, trấn, tiên môn có dân làng, đệ tử, trẻ con, gà, mèo, hải âu. Chỉ để ngắm, không bấm được, không gửi qua mạng.
- Người chơi khác và nhân vật đang treo máy dùng chung mọi động tác, biểu cảm mới.

## 8. Chiêu thức

### 8.1 Làm cho mượt và đã tay

| Việc                | Hiện nay                 | Sẽ làm                                                                                                                                       |
| ------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Khựng khi trúng đòn | 42 ms, chỉ khi chí mạng  | Nhẹ 30, nặng 60, chí mạng 80, kết liễu 120 ms. Chỉ dừng hình của người đánh và kẻ trúng, máy chủ vẫn chạy. Đánh nhanh liên tiếp thì giảm dần |
| Vệt vũ khí          | Vệt mờ theo lưỡi         | Trăng khuyết đuôi thon như mẫu, mỗi phái một chất liệu                                                                                       |
| Trúng đòn           | Tia lửa chung            | Mỗi hệ một kiểu: chém rách, lửa bắn, băng nứt, đá vỡ, sóng âm, mực tóe                                                                       |
| Máy quay            | Rung                     | Giật theo hướng đòn, chiêu lớn lùi ra một chút trước khi bung                                                                                |
| Sau chiêu           | Biến mất                 | Để lại dấu 1–3 giây: vết chém, đất nứt, cỏ cháy, băng đọng                                                                                   |
| Cảnh phản ứng       | Không                    | Chiêu lớn làm tối nền một nhịp, cỏ rạp, lá bay, nước dạt                                                                                     |
| Đông người          | Hạt giảm còn một phần ba | Chiêu của người khác mờ và ít hạt hơn. Vòng báo đòn của quái luôn nằm trên cùng                                                              |

Có nút giảm rung và giảm chớp trong Thiết lập.

### 8.2 Ngôn ngữ riêng từng phái

Bỏ vòng trận dùng chung. Mỗi phái mở chiêu bằng dấu hiệu của mình. Cột cuối ghi khoảnh khắc đáng nhớ của từng chiêu.

**Kiếm Tu: nét thẳng, lam bạc, mây tách đôi**

| Chiêu               | Khoảnh khắc                                                       |
| ------------------- | ----------------------------------------------------------------- |
| Kiếm Khí Trảm       | Trăng khuyết bay đi, cỏ dưới đường bay rạp xuống                  |
| Hộ Thể Kiếm Trận    | Kiếm lần lượt hiện quanh người, chạm đòn thì tóe hoa lửa          |
| Vạn Kiếm Quy Tông   | Mây mở, mưa kiếm có lớp xa lớp gần, thanh cuối cắm lại một nhịp   |
| Truy Ảnh Kiếm Bộ    | Một nét mực ngang màn hình, đứng lại rồi vết chém mới nở          |
| Ngự Kiếm Thuật      | Sáu kiếm xòe như đuôi công, mỗi thanh một đường cong              |
| Kiếm Vực            | Đất thành mặt gương, bóng kiếm chém trước, kiếm thật theo sau     |
| Kiếm Đan Xuất Khiếu | Tối một nhịp, kim đan sáng ở miệng, kiếm khổng lồ bổ dọc màn hình |

**Pháp Tu: mỗi hành một chất liệu, vẽ bùa giữa không trung**

| Chiêu                | Khoảnh khắc                                                      |
| -------------------- | ---------------------------------------------------------------- |
| Hỏa Cầu Thuật        | Lửa xoáy vào lòng tay rồi ném, nổ thành hoa sen lửa              |
| Băng Phược           | Sương bò trên đất trước, băng mọc sau, vỡ thành mảnh có soi bóng |
| Thiên Lôi Trận       | Trời tối, mỗi tia một dáng, để lại vệt cháy và khói              |
| Long Quyển Phong     | Lốc có lõi rỗng, cuốn lá và đất của vùng đang đứng               |
| Thuấn Di             | Người tan thành bùa giấy, bùa bay tới chỗ mới ráp lại            |
| Thiên Hỏa Lưu Tinh   | Bóng thiên thạch lớn dần trên đất, chạm đất trắng một khung      |
| Ngũ Hành Luân Chuyển | Năm hạt năm chất liệu quay quanh, hợp lại thành một ấn           |

**Thể Tu: đất đá, hổ phách, bóng thú sau lưng**

| Chiêu               | Khoảnh khắc                                                       |
| ------------------- | ----------------------------------------------------------------- |
| Khai Sơn Phủ        | Đất nứt chạy tới, từng phiến bật lên nối nhau                     |
| Huyền Thiết Thân    | Da chuyển sắt từ tay lan ra, trúng đòn kêu như chuông             |
| Chấn Địa            | Lơ lửng một nhịp ở đỉnh, rơi xuống thành hố                       |
| Man Ngưu Xung       | Bóng trâu rừng bao quanh người, bụi thành hai sừng                |
| Toàn Phong Phủ      | Vòng rìu thành con quay, gió hút lá vào giữa                      |
| Khai Thiên Nhất Phủ | Rìu hiện to dần theo máu đã mất, chẻ cả lớp nền phía sau một nhịp |
| Kim Cương Bất Hoại  | Tượng vàng hiện sau lưng, vết nứt tích dần rồi nổ ngược ra        |

**Cung Tu: đường bay, lông chim, sao**

| Chiêu              | Khoảnh khắc                                                |
| ------------------ | ---------------------------------------------------------- |
| Truy Hồn Tiễn      | Ba mũi tên hóa ba con én, lượn rồi mới đâm                 |
| Định Thân Tiễn     | Tên ghim vào bóng của mục tiêu, bóng bị kéo căng           |
| Xuyên Vân Tiễn     | Kéo căng làm gió dừng, buông ra thủng một vòng mây         |
| Hồi Yến Bộ         | Lộn ngược trong lông vũ, ba mũi bắn khi đầu còn chúc xuống |
| Lạc Tinh Tiễn Vũ   | Bắn lên mất hút, sao trên trời sáng từng ngôi rồi rơi      |
| Xạ Nhật            | Cảnh ngả vàng, mặt trời nằm đúng đầu mũi tên               |
| Cửu Tinh Liên Châu | Chín sao nối thành chòm, mũi cuối đi dọc theo đường nối    |

**Cầm Tu: dây đàn, sóng gợn, cánh hoa**

| Chiêu                 | Khoảnh khắc                                                             |
| --------------------- | ----------------------------------------------------------------------- |
| Sát Âm                | Một dây rung thành lưỡi, không khí gợn theo                             |
| Hồi Xuân Khúc         | Cỏ hoa mọc dưới chân đồng đội rồi tan                                   |
| Thất Huyền            | Bảy dây căng ngang trời, gảy dây nào dây đó cắt                         |
| Lăng Ba               | Mỗi bước nở một vòng nước, có bóng soi                                  |
| Trấn Hồn Khúc         | Màu cảnh dịu đi, nốt nhạc rơi chậm như tuyết                            |
| Cửu Tiêu Hoàn Bội     | Chín chuỗi ngọc rủ từ trời thành màn, người trong màn sáng viền         |
| Phượng Minh Cửu Thiên | Phượng bay lên từ thân đàn, cánh quét ngang màn, lông rơi thành hồi máu |

**Ảnh Tu: mực loang, trăng khuyết, tím than**

| Chiêu               | Khoảnh khắc                                                        |
| ------------------- | ------------------------------------------------------------------ |
| Câu Hồn             | Xích phóng ra kéo về nửa hồn mờ của mục tiêu                       |
| Độn Ảnh             | Người chảy thành vũng mực, chỉ còn đôi mắt                         |
| Nguyệt Nha Vũ       | Hai lưỡi vẽ đủ các pha trăng, vòng cuối là trăng tròn              |
| Di Hình Hoán Vị     | Hai bóng đổi chỗ trước, thân theo sau                              |
| Tỏa Hồn Liên        | Xích trồi từ bóng từng kẻ, căng cùng một lúc                       |
| Vô Thường Đoạt Mệnh | Nền còn đen trắng, một nét trăng, màu trở lại cùng lúc với máu rơi |
| Bách Quỷ Dạ Hành    | Đoàn quỷ đi ngang lớp nền, thò tay ra lớp trước cào                |

Đòn thường ba nhịp mỗi phái cũng theo ngôn ngữ này; nhịp thứ ba có dáng khác hẳn để người chơi thấy đã xong chuỗi. Bốn hiệu ứng lớn dùng chung (lên cấp, đột phá, độ kiếp, hồi sinh) diễn lại, đột phá mỗi cảnh giới một cảnh.

## 9. Giao diện và cách dùng

### 9.1 Ý chính: mỗi bảng là một món đồ

Giữ gỗ, giấy, ít chữ như đã chốt. Khác ở chỗ mỗi bảng mang hình món đồ của nó, mở và đóng như món đồ đó.

| Bảng             | Là món đồ                                   | Sửa cách dùng                                                     |
| ---------------- | ------------------------------------------- | ----------------------------------------------------------------- |
| Hành trang       | Tay nải mở ra, nhân vật đứng bên            | So sánh ngay hai món, giữ để khóa, kéo thả, lọc bằng biểu tượng   |
| Nhân vật         | Gương đồng và thẻ ngọc                      | Cộng điểm thấy trước chỉ số đổi thế nào                           |
| Kỹ năng          | Kiếm phổ, mỗi chiêu một trang có hình diễn  | Xem chiêu chạy thật trong khung trước khi học                     |
| Nhiệm vụ         | Cuộn thư                                    | Chỉ hiện việc kế tiếp, chuyện cũ cuộn lại                         |
| Bản đồ           | Tranh sơn thủy, nơi chưa tới còn trắng giấy | Mỗi vùng một nét vẽ riêng, chạm là thấy quái, cấp, người giữ việc |
| Lò luyện khí     | Đe và lò lửa thật                           | Bỏ khoảng trắng; lửa đổi màu theo tỉ lệ, búa nện theo kết quả     |
| Tiệm đan         | Tủ thuốc nhiều ngăn kéo                     | Mua nhiều bằng cách giữ nút                                       |
| Bảng treo thưởng | Tấm gỗ ghim giấy, xong thì đóng triện       | Nhận và trả bằng một chạm                                         |
| Vọng Thiên Đài   | Bàn đá có sao                               | Thấy rõ còn thiếu gì trước khi độ kiếp                            |
| Treo máy         | La bàn và bùa                               | Chọn bãi quái ngay trên bản đồ nhỏ                                |
| Đạo hữu          | Xấp thẻ bài                                 | Bỏ khoảng trắng, mời đội bằng một chạm                            |
| Thiết lập        | Hộp gỗ có ngăn                              | Thêm giảm rung, giảm chớp, cỡ chữ, độ đậm nút bấm                 |
| Hộp thoại        | Tấm lụa, chân dung bán thân                 | Chữ chạy theo nhịp nói, chạm để hiện hết                          |
| Màn mở đầu       | Cổng trời chín tầng, đổi theo tiến độ       | Tạo nhân vật xem được dáng và chiêu của cả sáu phái               |

### 9.2 Màn chơi

- **Bản đồ nhỏ** vẽ từ địa hình thật, có quái, cổng, người giữ việc. Hiện gần như trống.
- **Máu và linh lực** là ống ngọc có chất lỏng sánh khi mất máu; máu thấp thì mép màn hình đỏ nhẹ.
- **Tên vùng** hiện gọn ở mép trên, một lần rồi tan, không che chỗ đánh nhau.
- **Dòng nhiệm vụ** có nền giấy mờ phía sau, tối đa hai dòng, chạm để xem đủ.
- **Màn dọc:** cảnh chơi chiếm ít nhất nửa trên màn hình, nút xếp vòng cung quanh ngón cái, nút ít dùng gom vào một nút. **Màn ngang:** nút không che người và quái.
- **Nút bấm** ≥ 44 điểm, chữ ≥ 14 điểm. Hiện nhỏ nhất là 12. [Apple]
- **Số sát thương** cỡ theo độ lớn, gộp khi quá dày, bay theo hướng đòn.
- **Biểu tượng** đồ và 54 kỹ năng (42 chiêu, 12 tâm pháp) vẽ lại từ hình thật của vũ khí và chiêu mới.

Bố cục màn chơi và ba bảng đầu (Hành trang, Kỹ năng, Lò luyện khí) sẽ gửi **ảnh để chủ repo chọn trước**, rồi mới viết code.

## 10. Các giai đoạn

Mỗi giai đoạn một nhánh tách từ `develop`, xong thì gộp về `develop`, kèm trang so sánh cũ và mới.

| #     | Giai đoạn           | Gồm                                                                                                                                                     | Qua khi                                                                                                 |
| ----- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **0** | Nền kỹ thuật        | Toàn bộ mục 3                                                                                                                                           | Hình cũ chạy trên nền mới, bộ nhớ không tăng, `npm run check` sạch                                      |
| **1** | Thanh Vân chạy thật | Thanh Vân Thôn đủ bảy lớp, Kiếm Tu đủ động tác và bảy chiêu, bốn người trong thôn, Mộc Nhân, màn chơi mới                                               | **Chủ repo chơi thử trên máy tính và điện thoại thật.** Chưa ưng thì sửa ở đây, chưa làm tiếp           |
| **2** | Năm phái còn lại    | Dáng, 24 kiểu áo, 48 vũ khí, 35 chiêu, đoạn nối, biểu cảm                                                                                               | Sáu phái tô đen vẫn phân biệt được; `check/visuals`, `measure/frame-rate` đạt                           |
| **3** | Giao diện           | Mười hai bảng, hộp thoại và chân dung, màn mở đầu, biểu tượng                                                                                           | `check/phone-screens`, `check/online-ui` đạt ở 360, 390, 844 và máy tính                                |
| **4** | Cụm Luyện Khí       | Linh Điền, Trúc Lâm, Hắc Phong Động, Độ Kiếp Đài; quái, ba thủ lĩnh, Lang Vương, Tâm Ma                                                                 | Bảng nghiệm thu mục 4 cho từng nơi                                                                      |
| **5** | Cụm Trúc Cơ         | Vân Hải, Hội Tiên Phong, Huyết Phong Lâm, Cổ Chiến Trường, Kiếm Trủng; quái, bốn thủ lĩnh, Hộ Pháp, Giao Long                                           | Như trên                                                                                                |
| **6** | Cụm Kim Đan         | Vọng Hải, Toái Tinh, Hải Kiếp, Dạ Minh, Vùng Bão, Hải Đăng, Ngư Tinh, Trầm Thiên Cung, Ký Ức, Thận Lâu; quái, ba thủ lĩnh, Ngư Tinh, Tả Sứ              | Như trên                                                                                                |
| **7** | Tổng duyệt          | Đi hết 60 nhiệm vụ bằng sáu phái, chỉnh màu giữa các vùng cho liền mạch, xóa mã vẽ cũ, khớp tiếng với nhịp chiêu mới, cập nhật `rule.md` và `README.md` | `check/browser-story` không KẸT, `check/rules` trùng mốc, bộ nhớ ≤ 230 MB, chủ repo đồng ý lên `master` |

**Vì sao giao diện đứng trước bản đồ:** biểu tượng vẽ lại từ vũ khí và chiêu mới nên phải sau giai đoạn 2, còn người chơi thì nhìn giao diện ở mọi bản đồ.

## 11. Rủi ro

| Rủi ro                                           | Cách giảm                                                                                    |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| Điện thoại yếu bị giật vì nhiều lớp, nét gấp đôi | Đo trên máy thật ở giai đoạn 1. Có mức "nhẹ": bớt lớp, bớt hạt, hạ độ nét                    |
| Cảnh đẹp quá, khó thấy quái                      | `check/readability` là điều kiện qua cửa, không phải lời khuyên                              |
| Vẽ tới đâu hay tới đó, phong cách lệch dần       | Mười luật ở mục 2, bảng màu từng vùng khai một chỗ, giai đoạn 7 chỉnh lại toàn bộ            |
| Hình cũ và mới lẫn lộn giữa chừng                | Chỉ có trên `develop`. `master` giữ nguyên tới khi xong                                      |
| Bản người chơi có lỗi gấp trong lúc đại tu       | Sửa trên nhánh tách từ `master`, rồi gộp ngược về `develop`. Mỗi lần đều hỏi chủ repo        |
| Lỡ đổi luật chơi khi sửa hình                    | `check/rules` chạy sau mỗi giai đoạn, khác mốc là dừng                                       |
| Khựng hình làm lệch khi chơi mạng                | Chỉ dừng hình trên máy mình, không gửi lên máy chủ; thử bằng `check/online-ui` với hai người |

## 12. Không làm trong kế hoạch này

- Không thêm bản đồ, quái, chiêu, nhiệm vụ hay chỉ số mới.
- Không làm vật phẩm, linh thú, tọa kỵ, y phục của kế hoạch 2.
- Không soạn nhạc mới, chỉ khớp tiếng có sẵn với nhịp mới.
- Không chuyển sang 3D, không dùng file ảnh hay ảnh do máy tạo.

## 13. Đã chốt

- **30/12/2026:** dồn toàn bộ sức cho đại tu, [kế hoạch 2](04-ke-hoach-2-vat-pham-linh-thu-toa-ky-y-phuc.md) lùi ra sau.
- **Lên bản người chơi:** làm theo đề xuất là xong cả tám giai đoạn mới gộp vào `master` một lần, và vẫn hỏi chủ repo trước khi gộp.

## 14. Tiến độ

### Báo cáo tới 30/12/2026

Tạm dừng ở đây theo lời chủ repo. Toàn bộ nằm ở nhánh `dai-tu-hinh-anh`, **chưa gộp vào `develop`, chưa lên `master`**, nên trang người chơi đang dùng chưa đổi gì.

| #   | Giai đoạn           | Trạng thái                              | Còn lại                                                                                                                                                               |
| --- | ------------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0   | Nền kỹ thuật        | Xong phần chính                         | Viền sáng theo nguồn sáng; công cụ `view/compare`, `check/readability`; máy chậm mất khoảng 5 giây mới vào được game                                                  |
| 1   | Thanh Vân chạy thật | Xong, đã nghiệm thu                     | Thử trên điện thoại thật                                                                                                                                              |
| 2   | Năm phái còn lại    | Làm xong, **chờ nghiệm thu**            | Chủ repo xem trang duyệt; bộ áo bậc cao còn nặng 14–17 MB, muốn không quá 9 MB                                                                                        |
| 3   | Giao diện           | Chưa làm; màn chơi đã làm ở giai đoạn 1 | 12 bảng, hộp thoại và chân dung, màn mở đầu, biểu tượng của 54 kỹ năng và mọi món đồ. Gửi ảnh Hành trang, Kỹ năng, Lò luyện khí cho chủ repo chọn trước khi viết code |
| 4   | Cụm Luyện Khí       | Chưa làm                                | 4 nơi, quái, ba thủ lĩnh, Lang Vương, Tâm Ma                                                                                                                          |
| 5   | Cụm Trúc Cơ         | Chưa làm; có bản nháp Thạch Linh        | 5 nơi, quái, bốn thủ lĩnh, Hộ Pháp, Giao Long. Bản nháp ở nhánh `thach-linh-ve-lai`, chủ repo chưa xem                                                                |
| 6   | Cụm Kim Đan         | Chưa làm                                | 10 nơi, quái, ba thủ lĩnh, Ngư Tinh, Tả Sứ                                                                                                                            |
| 7   | Tổng duyệt          | Chưa làm                                | Đi hết 60 nhiệm vụ bằng sáu phái, chỉnh màu giữa các vùng, xóa mã vẽ cũ, khớp tiếng với nhịp chiêu mới, rồi mới xin lên `master`                                      |

**Phải thử trước khi gộp vào `develop`:** chơi mạng (`check/online-ui`), màn điện thoại (`check/phone-screens`), bản chơi một mình (`check/solo-site`), bot chơi hết truyện trong trình duyệt (`check/browser-story`). Cả bốn chưa chạy lại từ khi có hình của giai đoạn 2. Đo thêm bộ nhớ và nhịp khung hình khi nhiều người khác phái đứng cạnh nhau.

**Làm tiếp từ đâu:** `git switch dai-tu-hinh-anh`, đọc nhận xét trên trang duyệt giai đoạn 2, sửa chỗ chưa ưng; được nghiệm thu thì chạy `check/visuals save` lấy mốc mới rồi vào giai đoạn 3.

### Giai đoạn 0 và 1, 30/12/2026

**Đã xong**

- Bút vẽ mới, cắt phần trống quanh khung hình, mức phóng chẵn, mặt đất chia mảnh, phông nền nhiều dải, tiền cảnh.
- **Xưởng vẽ ở luồng phụ** (không có trong kế hoạch ban đầu): trang phục, quái, cảnh vẽ ở luồng riêng nên không tranh thời gian với trận đánh. Máy cũ không có luồng phụ thì vẽ dần ở luồng chính.
- **Lớp chuyển** (cũng ngoài kế hoạch): quái và nhân vật truyện chưa vẽ lại đi qua bút mới, nên cả game đã nét gấp đôi và đủ bảy sắc độ, đỡ cảnh hình cũ hình mới lẫn lộn.
- Người chơi vẽ lại: áo có nếp, tóc từng lọn, mặt có hồn. Sáu phái còn chung một dáng.
- Thanh Vân Thôn đủ bảy lớp; mái nhà, chòi trên cổ thụ, giàn phơi chính là bậc nhảy.
- Vệt vũ khí trăng khuyết, chớp trúng đòn, khựng theo độ nặng, cho cả sáu phái.
- **Bảy chiêu Kiếm Tu** đúng bảng mục 8.2: thanh kiếm Thất Tinh dùng chung cho mọi chiêu, dấu mở chiêu riêng thay vòng trận, cảnh tối lại một nhịp, máy quay hích theo hướng đòn, cỏ rạp, vết kiếm còn lại trên đất. Vòng sóng và quả cầu hộ thân dùng chung cũng đã vẽ lại.
- **Hiệu ứng vẽ ở luồng phụ**, trước đây chen vào lúc đang đánh.
- **Bốn người trong thôn** vẽ lại bằng bút mới, mỗi người một dáng, một nét mặt. Có khách tới gần thì dừng tay quay ra chào, khách đi thì làm việc tiếp.
- **Mộc Nhân, rương, bảng cáo thị, cổng dịch chuyển** vẽ lại; gà mái, gà con, mèo sống trong thôn, có người chạy sát qua thì hoảng.

**Cách giữ bộ nhớ khi vẽ lại chiêu:** thứ gì chỉ di chuyển thì vẽ một khung rồi cho máy đẩy (kiếm rơi, mây dạt, mặt gương), chỉ thứ đổi hình mới cần nhiều khung. Làm vậy bộ chiêu Kiếm Tu từ khoảng 25 MB còn khoảng 11 MB, mà chuyển động lại đủ 60 khung mỗi giây.

| Đo được                                                                | Trước    | Giờ      |
| ---------------------------------------------------------------------- | -------- | -------- |
| Bộ nhớ hình cao nhất, lúc quái và nhân vật đã nét gấp đôi              | 216 MB   | 145 MB   |
| Đứng hình lâu nhất khi vào thôn, bản phát triển                        | 3,2 giây | 0,5 giây |
| Chạy khắp thôn ở 1920 × 1080, mức 99%                                  | chưa đo  | 17,1 ms  |
| Bản đóng gói, giả lập máy chậm gấp 4: từ lúc bấm vào tới lúc thấy cảnh | chưa đo  | 5,6 giây |

**Còn của giai đoạn 0:** viền sáng theo nguồn sáng, `view/compare`, `check/readability`. Máy chậm vào game vẫn mất khoảng 5 giây trước khi hiện bảng điều khiển, chưa tìm ra vì sao.

**Lệch so với kế hoạch:** máy quay chưa lùi ra trước khi bung chiêu lớn, vì mức phóng phải chẵn cho hình không vỡ; thay bằng cú hích theo hướng đòn và cảnh tối lại.

**Chủ repo duyệt lần một (30/12/2026):** ưng Hộ Thể, Vạn Kiếm, Ngự Kiếm, cảnh thôn. Cần sửa: Kiếm Khí Trảm nhọn như boomerang; Truy Ảnh, Kiếm Vực, Kiếm Đan còn đơn điệu; đòn thường như hất từ dưới lên; Lăng Vân chưa ra dáng; gà, mèo chưa thật. Đã sửa cả bảy chỗ, chờ duyệt lần hai.

**Màn chơi đã chốt:** gỗ và cuộn lụa (mẫu A), riêng cụm máu, linh lực, kinh nghiệm là nét mực (mẫu C). Trên điện thoại các nút xếp hai vòng cung quanh nút đánh, các bảng gom sau một nút. Thiết lập có thêm rung nhẹ, chớp nhẹ.

**Giai đoạn 1 đã được chủ repo nghiệm thu (30/12/2026).** Còn nợ: chưa thử trên điện thoại thật, chưa thử chơi mạng (`check/online-ui`) và chưa cho bot chơi hết truyện trong trình duyệt (`check/browser-story`) từ khi đổi cách vẽ.

### Giai đoạn 2, 30/12/2026

**Đã xong, chờ nghiệm thu**

- **Sáu phái sáu dáng:** thân hình, tóc, 24 kiểu áo (mỗi phái bốn kiểu, mỗi kiểu hai bậc), 48 vũ khí mỗi bậc một hình. Tô đen vẫn phân biệt được cả sáu ở mọi bậc.
- **Phong thái riêng:** dáng chạy, thế thủ, trò hay làm lúc rảnh, dáng mệt khi gần cạn máu; đoạn nối khi khởi chạy, phanh, quay người, tiếp đất nặng; nét mặt đau, cười, chau mày.
- **Ba mươi lăm chiêu** đúng bảng mục 8.2, mỗi phái một dấu mở chiêu thay vòng trận. Nhịp đánh thứ ba của mỗi phái có dáng khác hẳn. Kẻ trúng đòn mang vết thương theo phái, chạy cũng để lại dấu chân theo phái.
- **Bốn mốc lớn:** lên cấp; đột phá Trúc Cơ (bệ ngọc và bốn cột trồi lên) và Kim Đan (chín luồng khí kết thành viên đan); mây kiếp và lúc thua kiếp; ngã xuống và hồi sinh.
- Hình chiêu của phái nào chỉ tải khi có người của phái ấy trong cảnh.

**Chưa đạt mục tiêu:** một bộ áo đủ động tác nặng khoảng 14–17 MB ở bậc cao, kế hoạch muốn không quá 9 MB. Đứng một mình thì cả phiên chơi vẫn nhẹ, nhưng nhiều người đứng cạnh nhau thì chưa đo.

| Đo được sau giai đoạn 2                            | Kết quả                                                                                       |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `measure/memory`: bộ nhớ hình cao nhất, đi 12 vùng | 154 MB, cho phép 260                                                                          |
| `measure/frame-rate`: tám chỗ nặng nhất, mức 99%   | 16,9 tới 17,0 ms; khựng lâu nhất một lần 99,9 ms ở Cổ Chiến Trường                            |
| `check/rules`                                      | y hệt mốc đã lưu                                                                              |
| `check/visuals`                                    | 36 cảnh diễn hết, không lỗi; khác mốc vì mốc lưu từ trước đại tu, đầu giai đoạn 3 lưu mốc mới |

**Chưa thử ở giai đoạn 2:** điện thoại thật, chơi mạng (`check/online-ui`), màn điện thoại (`check/phone-screens`), bot chơi hết truyện trong trình duyệt (`check/browser-story`).

## Nguồn

Đã đọc bài gốc, trừ mục ghi khác.

- **Dead Cells:** [bộ xương 3D ra hình pixel](https://www.gamedeveloper.com/production/art-design-deep-dive-using-a-3d-pipeline-for-2d-animation-in-i-dead-cells-i-), [màu và bối cảnh](https://gamedeveloper.com/production/art-design-deep-dive-giving-back-colors-to-cryptic-worlds-in-i-dead-cells-i-)
- **Eastward:** [ánh sáng, sương, tách lớp](https://www.gamedeveloper.com/art/eastward-s-creators-share-insights-on-making-pixel-art-adventures)
- **Owlboy:** [hình khối và tính cách](https://gamedeveloper.com/art/using-graphics-to-express-character-and-theme-in-i-owlboy-i-)
- **Octopath Traveler:** [ánh sáng và chiều sâu](https://nintendoeverything.com/octopath-traveler-devs-on-character-origins-visual-style-initial-hd-rumble-plans-much-more/)
- **Kingdom:** [mặt nước soi bóng](https://80.lv/articles/kingdom-developer-on-creating-pixel-environments/)
- **League of Legends:** [mười điều về hiệu ứng](https://www.vfxapprentice.com/blog/10-league-of-legends-vfx-design-tips), là bài tóm tắt lại tài liệu của Riot, chưa đọc được bản gốc
- **Slynyrd:** [1. Bảng màu](https://www.slynyrd.com/blog/2018/1/10/pixelblog-1-color-palettes), [9. Cận chiến](https://slynyrd.com/blog/2018/9/8/pixelblog-9-melee-attacks), [10. Nước](https://www.slynyrd.com/blog/2018/10/12/pixelblog-10-water-in-motion), [11. Phong cảnh](https://www.slynyrd.com/blog/2018/11/16/pixelblog-11-landscape-pixeling), [15. Cây cỏ](https://www.slynyrd.com/blog/2019/3/7/pixelblog-15-plant-life), [27. Đáy biển](https://www.slynyrd.com/blog/2020/3/24/pixelblog-27-under-the-sea), [28. Ô đất nhìn ngang](https://slynyrd.com/blog/2020/5/21/pixelblog-28-side-view-tiles), [44. Tán cây](https://slynyrd.com/blog/2023/5/22/pixelblog-44-top-down-trees), [62. Nền phong cảnh](https://www.slynyrd.com/blog/2026/5/27/pixelblog-62-landscape-backgrounds)
- **Pixel Joint:** [hướng dẫn pixel của Cure](https://pixeljoint.com/forum/forum_posts.asp?TID=11299)
- **Đòn đánh:** [hình vệt chém](https://jasontomlee.itch.io/slashfx/devlog/629732/tutorial-2-slash-shape-fundamentals), [cảm giác đòn đánh](https://gdquest.com/library/juicy_attack)
- **Chỉ mới thấy qua kết quả tìm kiếm, đọc kỹ khi làm tới:** [Dave the Diver](https://unity.com/resources/dave-diver), [Blasphemous II](https://gonintendo.com/contents/28532-blasphemous-ii-dev-diary-7-bringing-the-pixel-to-life), [kể chuyện bằng cảnh](https://wiki.frozenbyte.com/index.php/Level_Art:_Environmental_Storytelling), [Quách Hy](https://en.wikipedia.org/wiki/Guo_Xi), [cỡ nút của Apple](https://developer.apple.com/design/human-interface-guidelines/game-controls.md)
