# Chính sách dữ liệu

*Bản nháp, chưa rà pháp lý*

Trang này nói về dữ liệu của bạn. Phần 1 là hiện trạng, đang đúng ngay bây giờ. Phần 2 là dự kiến khi có tài khoản, chưa làm xong và có thể thay đổi.

## Phần 1. Hiện trạng (chưa có tài khoản)

### Trang lưu những gì?

Trang ghi nhớ những thứ sau để lần sau bạn không phải làm lại:

- Tiến độ: chủ đề nào đã học, kết quả các bài kiểm, bài nào đã giải.
- Sổ lỗi: những câu bạn làm sai.
- Lịch ôn: câu nào đến hạn ôn lại và bạn tự chấm mức nhớ ra sao.
- Hồ sơ trang "Lộ trình của em": kỳ thi mục tiêu, lớp đang học (từ lớp 6 đến lớp 12, do bạn chọn), số tuần còn lại, số giờ học mỗi tuần, tốc độ học, chủ đề đã vững, và kết quả bài chẩn đoán nếu bạn làm.
- Phiếu ước lượng khi làm đề trong kho đề.
- Handle Codeforces, nếu bạn tự nhập vào.
- Hai thiết lập giao diện: chế độ sáng hoặc tối, và bật hoặc tắt chế độ đoán trước trong mô phỏng.

Trang không hỏi họ tên, email, số điện thoại hay ngày sinh. Lớp đang học chỉ dùng để gợi ý lộ trình.

### Lưu ở đâu?

Tất cả nằm trong trình duyệt của bạn, ở chỗ gọi là localStorage. Dữ liệu này không được gửi về máy chủ riêng của dự án.

Hệ quả bạn nên biết:

- Đổi máy hoặc đổi trình duyệt thì dữ liệu không đi theo.
- Xóa dữ liệu trình duyệt thì mất tiến độ.

### Ai xem được?

- Người dùng chung máy với bạn và mở cùng trình duyệt, cùng hồ sơ, có thể xem được dữ liệu đó.
- Dự án không có bản sao dữ liệu của bạn, nên không ai ở dự án xem được tiến độ của bạn.
- Trang có gọi API công khai của Codeforces để lấy thông tin theo handle. Khi đó trình duyệt của bạn liên hệ trực tiếp với Codeforces, và Codeforces có thể thấy handle bạn tra cùng địa chỉ mạng của bạn.
- Nhà cung cấp chỗ đặt trang web có thể ghi nhật ký truy cập thông thường (ví dụ địa chỉ mạng, giờ truy cập). Mức độ ghi cụ thể: [cần rà pháp lý].

### Xuất và xóa dữ liệu

- Xóa: vào cài đặt trình duyệt, tìm mục xóa dữ liệu trang web, chọn trang này rồi xóa.
- Xuất: vào trang "Tiến độ của tôi" (đường dẫn `/tien-do`), kéo xuống mục "Sao lưu" và bấm "Tải bản sao lưu". Bạn nhận một tệp .json, tên dạng `mtr-it-sao-luu-2026-12-05.json`.
- Nạp lại: bấm "Khôi phục từ tệp" và chọn tệp đó. Dữ liệu được gộp với dữ liệu đang có, không xóa gì.
- Tệp sao lưu hiện gồm tiến độ chủ đề, kết quả bài kiểm, sổ lỗi, lịch ôn và bài đã giải. Tệp chưa gồm hồ sơ lộ trình, handle Codeforces, phiếu làm đề và hai thiết lập giao diện.

## Phần 2. Dự kiến khi có tài khoản

Mục này chỉ là kế hoạch. Khi làm xong, văn bản sẽ được cập nhật và có thông báo trên trang.

- Tài khoản là tùy chọn. Không đăng nhập bạn vẫn dùng đủ tính năng như hiện nay.
- Cách đăng nhập dự kiến: bằng Google, hoặc bằng mã gửi qua email.
- Hồ sơ dự kiến gồm biệt danh và nhóm tuổi. Bạn không cần dùng tên thật.
- Có thể đồng bộ tiến độ giữa các thiết bị. Khi đó một bản sao tiến độ sẽ nằm trên máy chủ.
- Nơi đặt máy chủ, thời gian giữ dữ liệu, bên xử lý thay mặt dự án: [chưa quyết, cần rà pháp lý].
- Dự kiến bạn tự xuất được dữ liệu của mình và tự xóa tài khoản cùng dữ liệu trên máy chủ. Thời hạn xóa hẳn: [cần rà pháp lý].
- Dự kiến không dùng dữ liệu của bạn để quảng cáo và không bán cho bên khác. Cam kết này cần được xác nhận trước khi ghi chính thức: [cần rà pháp lý].

## Học sinh dưới 16 tuổi

Nếu bạn dưới 16 tuổi, hãy nói với bố mẹ hoặc người giám hộ trước khi tạo tài khoản khi tính năng này mở. Cách xác nhận của phụ huynh và mốc tuổi chính xác: [cần rà pháp lý]. Trang dành cho phụ huynh nằm ở văn bản riêng.

## Liên hệ

[liên hệ sẽ bổ sung]

## Câu hỏi cần chủ dự án quyết

1. Tệp sao lưu hiện chưa gồm hồ sơ lộ trình, handle Codeforces, phiếu làm đề và hai thiết lập giao diện. Có bổ sung vào tệp trước khi có tài khoản không, hay giữ nguyên và ghi rõ như Phần 1?
2. Trang có dùng công cụ thống kê truy cập hay nhật ký của nơi đặt trang không? Nếu có thì ghi rõ vào Phần 1.
3. Máy chủ lưu tài khoản đặt ở đâu và bên nào vận hành?
4. Dữ liệu tài khoản giữ bao lâu sau khi người dùng ngừng dùng? Xóa hẳn trong bao nhiêu ngày sau khi yêu cầu?
5. Mốc tuổi 16 có giữ nguyên không, và phụ huynh xác nhận bằng cách nào?
6. Có đồng ý ghi cam kết không quảng cáo và không bán dữ liệu không?
7. Kênh liên hệ chính thức là gì (địa chỉ nào, ai trả lời)?
