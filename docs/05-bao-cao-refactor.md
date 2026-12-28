# Báo cáo sắp xếp lại code

Cập nhật 28/12/2026. Code nằm ở commit `12ba950` trên `master`. Quy chuẩn phải theo từ nay: [rule.md](../rule.md).

## 1. Kết luận

**Phần sắp xếp lại đã xong và đã lên GitHub.** Luật chơi và hình ảnh giữ nguyên như trước khi dọn. Còn sáu việc nhỏ ở mục 5, không việc nào chặn giai đoạn tiếp theo; việc lớn nhất (tách code theo phái) vốn đã là bước 2 của phần nền trong [kế hoạch 1](03-ke-hoach-1-sau-phai-va-kim-dan.md).

## 2. Năm việc được yêu cầu

| Việc                         | Trạng thái | Kết quả                                                                                                       |
| ---------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------- |
| Xóa ảnh màn hình cũ, code cũ | Xong       | Ảnh chụp, công cụ cũ, hàm và export không ai dùng đã xóa. `npm run unused` canh từ nay                        |
| Tổ chức lại thư mục          | Xong       | Chia theo việc: `core`, `content`, `world`, `game`… Mỗi bản đồ, chương, loài quái, bảng giao diện là một file |
| Tinh chỉnh logic             | Xong       | Chuỗi `if` dài thành bảng tra. Sự kiện, lệnh, tin nhắn mạng có kiểu rõ ràng. Hằng số chép hai nơi gộp làm một |
| Bộ quy chuẩn                 | Xong       | `rule.md`, `CLAUDE.md` trỏ tới nó, và lint, định dạng, dò code thừa chạy chung bằng `npm run check`           |
| Đổi tên file, biến tối nghĩa | Gần xong   | Đổi toàn bộ tên file, trường dữ liệu và hầu hết biến. Còn khoảng 80 tên hai chữ cái (mục 5)                   |

## 3. Trước và sau

|                     | Trước                          | Sau                                 |
| ------------------- | ------------------------------ | ----------------------------------- |
| Số file code        | 91                             | 388                                 |
| File code nặng nhất | 58 KB (`scene.ts`)             | 17 KB                               |
| Dòng dài nhất       | 2.050 ký tự                    | 178 ký tự                           |
| Quy tắc tự động     | Kiểu dữ liệu và test           | Thêm lint, định dạng, dò code thừa  |
| Thêm một loài quái  | Sửa nhiều chỗ trong file chung | Một file mới và một dòng trong bảng |

Số dòng tăng nhiều vì code cũ viết dồn nhiều lệnh trên một dòng, nay trải ra đúng định dạng.

**Thay đổi người chơi có thể nhận ra**, đều có chủ ý:

- Nút quay lại ở màn tạo nhân vật mạng về màn mở đầu nếu chưa có nhân vật nào.
- Bảng bản đồ luôn mở ở bản đồ đang đứng.
- Phím P mở bảng Đạo hữu ngay cả khi đang mở bảng khác.
- Nhạc đổi theo vùng cả khi thẻ trình duyệt bị ẩn.
- Rời chế độ mạng thì tên vùng không còn chữ "khu 2" thừa; bỏ vệt gạch thừa sau ô đan dược.

Bản lưu cũ, cả trên máy lẫn trên máy chủ, tự chuyển sang cấu trúc mới khi mở.

## 4. Đã kiểm tra những gì

| Phép thử                                                     | Kết quả                            |
| ------------------------------------------------------------ | ---------------------------------- |
| So luật chơi với mốc: cốt truyện, treo máy, chơi mạng        | 6/6 y hệt                          |
| So hình với mốc: hình vẽ sẵn và 13 cảnh chạy theo kịch bản   | 831/831 y hệt                      |
| So giao diện: 109 trạng thái trên 4 cỡ màn hình, cả hai phái | Chỉ khác chữ "khu 2" đã bỏ         |
| Chơi mạng trên bản dựng thật                                 | 20/20 thao tác đạt                 |
| Nhịp khung hình ở ba chỗ nặng nhất                           | Trung vị 16,7 ms, 99% dưới 17,1 ms |
| Test tự động                                                 | 135/135                            |

Một ghi chú về mốc luật chơi: ở lượt Pháp Tu, bot chơi thử (không phải game) được sửa cách chọn chiêu nên mốc phải lưu lại. Chạy bot cũ trên luật mới vẫn ra đúng kết quả cũ.

Hai lỗi tìm ra trong lúc dọn, đã sửa:

- Vũ khí của Pháp Tu hiện tên kiếm. Lỗi do chính đợt đổi tên gây ra, chưa từng lên GitHub. Đã thêm test.
- Test treo máy đôi khi báo hỏng trên máy đang chậm vì hạn 5 giây quá sát, dù kết quả vẫn đúng. Đã nới hạn.

**Chưa thử được:** điện thoại thật (mới giả lập màn hình cảm ứng), máy chủ PostgreSQL riêng (mới chạy bản nhúng), và người chơi thật ngoài nhóm.

## 5. Còn cần làm nốt

| #   | Việc                                                                                                                                        | Mức      | Khi nào                   |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------- |
| 1   | 15 chỗ còn rẽ nhánh "Kiếm hay Pháp" (`combat.ts`, `actor.ts`, `remote-players.ts`, `item-icon.ts`…) phải thành bảng theo phái               | Bắt buộc | Bước 2 của phần nền       |
| 2   | Đưa công cụ so giao diện 109 trạng thái vào `tools/check`. Hiện nó là bản nháp ngoài repo                                                   | Nên có   | Trước khi sửa giao diện   |
| 3   | GitHub tự chạy `npm run check` mỗi lần push. Hiện chỉ chạy bằng tay                                                                         | Nên có   | Lúc nào cũng được         |
| 4   | 16 hàm còn nhiều nhánh, nặng nhất: `isWorthCasting` (treo máy chọn chiêu), `createParticle`, `stepMotion` (vật lý), `updateAggro`, `talkTo` | Nên có   | Khi sửa tới từng hàm      |
| 5   | Khoảng 80 tên hai chữ cái ngoài phần hình vẽ, một phần là tên thư viện như `fs`                                                             | Nhỏ      | Khi sửa tới từng file     |
| 6   | Bản web là một file JS 2,3 MB (nén còn 670 KB). Tách riêng Phaser thì lần tải sau nhanh hơn                                                 | Nhỏ      | Trước khi mở cho người lạ |

Việc 4 không làm gấp vì đây là vật lý, tìm đường và treo máy: đang chạy đúng, sửa chỉ để đẹp thì rủi ro nhiều hơn lợi.

## 6. Bước tiếp theo

Repo đã sạch, đủ điều kiện bắt đầu **phần nền** của [kế hoạch 1](03-ke-hoach-1-sau-phai-va-kim-dan.md) trên nhánh `m3-phan-nen`. Việc số 1 ở trên nằm sẵn trong đó.
