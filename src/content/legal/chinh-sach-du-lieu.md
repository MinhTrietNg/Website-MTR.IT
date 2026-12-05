# Chính sách dữ liệu

*Bản nháp, chưa rà pháp lý*

Trang này nói về chuyện dữ liệu của bạn: trang lưu gì, lưu ở đâu, ai xem được và bạn xóa thế nào. Văn bản chia hai phần. Phần 1 là hiện trạng, đang đúng ngay bây giờ. Phần 2 là dự kiến khi có tài khoản, chưa làm xong và có thể thay đổi.

## Phần 1. Hiện trạng (chưa có tài khoản)

### Trang lưu những gì?

Khi bạn học và luyện bài, trang ghi nhớ một số thứ để lần sau bạn không phải làm lại:

- Tiến độ: bài nào đã học, bài nào đã làm.
- Sổ lỗi: những câu bạn làm sai.
- Lịch ôn: câu nào đến hạn ôn lại và bạn tự chấm mức nhớ ra sao.
- Handle Codeforces, nếu bạn tự nhập vào.
- Dữ liệu riêng bạn nhập vào trang, nếu bạn dùng tính năng đó.

Trang không hỏi họ tên, email, số điện thoại hay ngày sinh.

### Lưu ở đâu?

Tất cả nằm trong trình duyệt của bạn, ở chỗ gọi là localStorage. Hiểu đơn giản: đó là một ngăn nhỏ trên chính máy bạn, do trình duyệt giữ. Dữ liệu này không được gửi về máy chủ riêng của dự án.

Hệ quả bạn nên biết:

- Đổi máy hoặc đổi trình duyệt thì dữ liệu không đi theo.
- Xóa dữ liệu trình duyệt thì mất tiến độ.

### Ai xem được?

- Người dùng chung máy với bạn và mở cùng trình duyệt, cùng hồ sơ, có thể xem được dữ liệu đó. Hãy cẩn thận trên máy dùng chung ở trường hoặc quán net.
- Dự án không có bản sao dữ liệu của bạn, nên không ai ở dự án xem được tiến độ của bạn.
- Trang có gọi API công khai của Codeforces để lấy thông tin theo handle. Khi đó trình duyệt của bạn liên hệ trực tiếp với Codeforces, và Codeforces có thể thấy handle bạn tra cùng địa chỉ mạng của bạn, giống như khi bạn tự vào trang đó. Mời bạn đọc chính sách của Codeforces để biết họ xử lý ra sao.
- Nhà cung cấp chỗ đặt trang web có thể ghi nhật ký truy cập thông thường (ví dụ địa chỉ mạng, giờ truy cập). Mức độ ghi cụ thể: [cần rà pháp lý].

### Xuất và xóa dữ liệu

- Xóa: vào cài đặt trình duyệt, tìm mục xóa dữ liệu trang web, chọn trang này rồi xóa. Hoặc xóa toàn bộ dữ liệu duyệt web. Sau đó tiến độ trên trang sẽ về trống.
- Xuất: [chủ dự án xác nhận cách xuất hiện có, ví dụ nút xuất dữ liệu trong trang]. Nếu chưa có nút, bạn vẫn có thể giữ dữ liệu bằng cách không xóa trình duyệt.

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

1. Hiện trang có nút xuất hoặc nhập dữ liệu không? Hướng dẫn xuất ở Phần 1 viết theo đó.
2. Trang có dùng công cụ thống kê truy cập hay nhật ký của nơi đặt trang không? Nếu có thì ghi rõ vào Phần 1.
3. Máy chủ lưu tài khoản đặt ở đâu và bên nào vận hành?
4. Dữ liệu tài khoản giữ bao lâu sau khi người dùng ngừng dùng? Xóa hẳn trong bao nhiêu ngày sau khi yêu cầu?
5. Mốc tuổi 16 có giữ nguyên không, và phụ huynh xác nhận bằng cách nào?
6. Có đồng ý ghi cam kết không quảng cáo và không bán dữ liệu không?
7. Kênh liên hệ chính thức là gì (địa chỉ nào, ai trả lời)?
