# Sáu wireframe — một luồng MVP

Dự án: Interview English. Ngày: 06/10/2026.

## Mục tiêu và phạm vi

Một nhiệm vụ duy nhất: người học Software Intern hoàn tất một lượt luyện câu hỏi “Tell me about a project you have worked on.” rồi lưu tự đánh giá.

Đây là đề xuất thiết kế low-fidelity, không phải ảnh chụp app hay sáu tính năng độc lập. Một số hình mô tả các trạng thái khác nhau của cùng màn luyện nói. Phần hoàn tất ở màn 06 được tách riêng để làm rõ kết quả cuối luồng; app hiện tại chưa có màn hoàn tất riêng cho từng câu. Không thay đổi mã nguồn ứng dụng trong công việc này.

## Thứ tự đọc

Đọc hàng trên từ trái sang phải: 01 → 02 → 03; sau đó hàng dưới từ trái sang phải: 04 → 05 → 06. Mũi tên vòng qua mép trái nối 03 với 04.

| Màn | Nội dung | Hành động đi tiếp |
|---|---|---|
| 01 | Chọn bài Dự án & kỹ năng kỹ thuật | Chạm bài 02 → màn 02 |
| 02 | Đọc/nghe câu hỏi, chuẩn bị ý của mình | Bắt đầu ghi âm, cấp quyền micro nếu cần → màn 03 |
| 03 | Đang ghi âm, hiển thị thời gian | Dừng ghi âm hoặc hết khoảng 60 giây → màn 04 |
| 04 | Bản thu đã có, nghe lại câu trả lời | Xem gợi ý → màn 05 |
| 05 | Nghe cụm từ/mẫu, tự đối chiếu và tự đánh giá | Chọn Đã nói được hoặc Cần luyện lại → lưu → màn 06 |
| 06 | Xác nhận đã lưu trên thiết bị, hiển thị trạng thái tự chọn | Kết thúc nhiệm vụ; có thể sang câu 2 hoặc về danh sách |

## Nhánh thay thế và lỗi

- Khi từ chối micro ở màn 02: hiện lời giải thích ngay màn đó; vẫn có thể tự nói không ghi âm rồi sang màn 05. Không bắt buộc cấp quyền mới được học.
- Ghi âm lại ở màn 04: quay về trạng thái ghi âm màn 03, không hỏi quyền lần nữa nếu đã được cấp.
- Xóa bản thu ở màn 04: trở về trạng thái sẵn sàng ghi màn 02.
- Ẩn mẫu và tự nói lại ở màn 05: trở về trạng thái màn 02. Ngừng giọng đọc trước khi ghi.
- Chọn Cần luyện lại ở màn 05: vẫn đến màn 06, nhưng nhãn được lưu là Cần luyện lại; không tăng số câu Đã nói được.
- Nếu ghi/phát âm thanh lỗi: thông báo ngay trên màn hiện tại, cho thử lại hoặc tiếp tục không ghi âm.
- Chỉ hiển thị thành công ở màn 06 sau khi lưu tiến độ thành công. Nếu lưu thất bại, báo lỗi và cho thử lại; không hiển thị thông báo đã lưu.
- Khi quay lại/rời màn hoặc chuyển app ra nền: dừng ghi/phát. Bản thu dùng tạm cho câu hiện tại; dữ liệu tự đánh giá lưu cục bộ.

Quyền micro là hộp thoại hệ điều hành được gọi từ màn 02, không tính thành wireframe thứ bảy. Các số 00:18, 00:27, 0/9, 1/9 là dữ liệu minh họa giao diện, không phải kết quả nghiên cứu người dùng. Không có nhận diện hay chấm điểm AI; giọng mẫu dùng text-to-speech.

## File

- `mvp-speaking-flow.svg`: bản tổng hợp vector, có chữ và mũi tên.
- `mvp-speaking-flow.html`: mở bằng trình duyệt để xem/in.
- `01-*.svg` đến `06-*.svg`: sáu khung riêng, có thể nhập vào công cụ thiết kế như Figma.
- `mvp-speaking-flow.png`: ảnh tổng hợp để đưa vào báo cáo/slide.
- `mvp-speaking-flow.pdf`: bản tổng hợp để in/nộp nếu cần.

Các bản vẽ dùng SVG đen-trắng để giữ chữ tiếng Việt và vị trí nút chính xác; không dùng ảnh AI và không tạo file Figma trên tài khoản người dùng.

