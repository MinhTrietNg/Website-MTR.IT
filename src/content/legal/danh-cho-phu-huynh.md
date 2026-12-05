# Dành cho phụ huynh

*Bản nháp, chưa rà pháp lý*

Trang này viết cho bố mẹ và người giám hộ của các bạn học sinh dùng MTR.IT. Mục đích là giúp bạn biết dữ liệu của con nằm ở đâu và bạn có thể làm gì. Học sinh lớp 8 đến 12 cũng có thể đọc cùng. Trang chia hai phần: hiện trạng và dự kiến khi có tài khoản.

## MTR.IT là gì?

MTR.IT là trang web học lập trình thi đấu cho học sinh THCS và THPT. Trang có bài giảng, mô phỏng thuật toán, câu hỏi ôn tập, kho đề và lịch ôn. Trang không có quảng cáo do dự án đặt và không có chức năng nhắn tin hay kết bạn giữa các học sinh. [chủ dự án xác nhận]

## Hiện trạng (chưa có tài khoản)

### Con bạn không phải tạo tài khoản

Hiện nay trang không yêu cầu đăng nhập. Trang không hỏi họ tên, email, số điện thoại hay ngày sinh. Trang chỉ hỏi con đang học lớp mấy (lớp 6 đến lớp 12) để gợi ý lộ trình học.

### Dữ liệu nào được lưu và ở đâu?

Trang ghi nhớ:

- Tiến độ học, kết quả các bài kiểm và bài đã giải.
- Sổ lỗi (những câu con làm sai) và lịch ôn.
- Hồ sơ lộ trình: kỳ thi mục tiêu, lớp đang học, số tuần và số giờ học mỗi tuần, tốc độ học, chủ đề đã vững, và kết quả bài chẩn đoán nếu con làm.
- Phiếu ước lượng khi con làm đề trong kho đề.
- Handle Codeforces, nếu con tự nhập.
- Hai thiết lập giao diện: chế độ sáng hoặc tối, bật hoặc tắt chế độ đoán trước.

Tất cả được lưu trong trình duyệt trên thiết bị con đang dùng. Dữ liệu này không được gửi về máy chủ riêng của dự án.

Vì vậy:

- Dự án không xem được tiến độ của con bạn.
- Người dùng chung thiết bị và chung trình duyệt có thể xem được.
- Đổi máy hoặc xóa dữ liệu trình duyệt thì tiến độ mất.

### Codeforces

Nếu con nhập handle Codeforces, trình duyệt sẽ hỏi thẳng dịch vụ công khai của Codeforces để lấy thông tin. Codeforces là bên độc lập.

### Bạn xem, xuất, xóa dữ liệu của con thế nào?

- Xem: mở trang trên thiết bị của con, tiến độ hiện ngay trong trang.
- Xuất: trên thiết bị của con, vào trang "Tiến độ của tôi" (đường dẫn `/tien-do`), kéo xuống mục "Sao lưu" và bấm "Tải bản sao lưu". Bạn nhận một tệp .json. Để nạp lại, bấm "Khôi phục từ tệp"; dữ liệu được gộp với dữ liệu đang có.
- Tệp sao lưu hiện gồm tiến độ chủ đề, kết quả bài kiểm, sổ lỗi, lịch ôn và bài đã giải. Tệp chưa gồm hồ sơ lộ trình, handle Codeforces, phiếu làm đề và hai thiết lập giao diện.
- Xóa: vào cài đặt trình duyệt, xóa dữ liệu của trang web này. Xóa xong tiến độ về trống và không khôi phục được, trừ khi con đã xuất bản sao trước đó.

## Dự kiến khi có tài khoản

Phần này là kế hoạch, chưa có và có thể thay đổi.

- Tài khoản là tùy chọn. Không đăng nhập con vẫn dùng đủ như hiện nay.
- Đăng nhập dự kiến bằng Google hoặc bằng mã gửi qua email.
- Hồ sơ chỉ gồm biệt danh và nhóm tuổi. Con không cần dùng tên thật.
- Tiến độ có thể đồng bộ giữa các thiết bị, và khi đó một bản sao sẽ nằm trên máy chủ.

### Học sinh dưới 16 tuổi

Dự kiến, học sinh dưới 16 tuổi cần có sự biết và đồng ý của phụ huynh hoặc người giám hộ trước khi tạo tài khoản. Mốc tuổi và cách xác nhận: [cần rà pháp lý].

### Vai trò của phụ huynh

Dự kiến bạn có thể:

- Cùng con quyết định có tạo tài khoản hay không.
- Đề nghị xuất dữ liệu của con.
- Đề nghị xóa tài khoản và dữ liệu của con.
- Hỏi chúng tôi về dữ liệu của con qua kênh liên hệ.

Cách chứng minh bạn là phụ huynh khi gửi đề nghị, thời gian xử lý và tài khoản dành riêng cho phụ huynh (nếu có): [chưa quyết, cần rà pháp lý].

## Gợi ý khi con dùng trang

- Nếu dùng máy chung, hãy cho mỗi người một hồ sơ trình duyệt riêng.
- Khi có tài khoản, nhắc con chọn biệt danh không lộ tên thật, trường hay lớp.

## Liên hệ

[liên hệ sẽ bổ sung]

## Câu hỏi cần chủ dự án quyết

1. Trang có thật sự không có quảng cáo, nhắn tin và nội dung do người dùng đăng không? Câu ở đầu văn bản viết theo đó.
2. Tệp sao lưu hiện chưa gồm hồ sơ lộ trình, handle Codeforces, phiếu làm đề và hai thiết lập giao diện. Có bổ sung vào tệp không, hay giữ nguyên và ghi rõ như trên?
3. Mốc tuổi cần phụ huynh đồng ý là 16 hay khác? Xác nhận bằng cách nào (email, mã, hình thức khác)?
4. Phụ huynh có cần một tài khoản riêng, hay chỉ gửi yêu cầu qua kênh liên hệ?
5. Bao lâu thì dự án trả lời một yêu cầu xuất hoặc xóa dữ liệu?
6. Kênh liên hệ dành cho phụ huynh là gì?
