# Product design & MVP alignment

## Iteration ngày 25/11/2026

Theo góp ý người test do nhóm chuyển lại, bản thử mới rút gọn màn luyện nói và chuyển từ tự đánh giá sang nhận xét AI. [Mở prototype tương tác hai câu](prototype-ai.html) · [Xem đối chiếu trước/sau và nhiệm vụ test lại](usability-testing.md#kết-quả). Nhận xét mẫu dựa trên đoạn trả lời hiển thị. Thiết kế AI thực tế cần xử lý câu trả lời của từng người. Đây là thay đổi phạm vi so với bản Figma và app hiện hành. Các phần mô tả tự đánh giá bên dưới ghi lại thiết kế trước vòng góp ý.


## Bài toán và giá trị

Sinh viên CNTT năm cuối/mới tốt nghiệp trong 12 tháng, dự định ứng tuyển Software Intern trong 3 tháng và phỏng vấn bằng tiếng Anh, có thể biết kỹ thuật nhưng khó diễn đạt kinh nghiệm. Interview English hỗ trợ lượt luyện 3–5 phút trong không gian riêng: tự nói → gợi ý theo ngữ cảnh → nói lại → tự đánh giá. Đây là định hướng cần tiếp tục kiểm chứng, không phải tuyên bố hiệu quả học tập đã được xác nhận.

Giữ ba chủ đề và chín câu hỏi đúng nội dung trong App.tsx. Không thêm login, social, thanh toán, AI chấm điểm hay lịch sử bản thu. Âm thanh tạm không upload; tiến độ lưu trên máy. A2 không đòi backend hoặc bản cài.

## Quyết định thiết kế cần nhóm duyệt

| Quyết định | Lý do | Bằng chứng/trạng thái |
|---|---|---|
| Tự nói trước mẫu | Khuyến khích diễn đạt bằng kinh nghiệm thật | Hướng A1; cần task test |
| Ghi âm là tùy chọn | Quyền micro không nên chặn việc học | Ràng buộc mobile; chưa xác nhận bởi test |
| Tách nghe lại thành bước rõ ràng | Cho người học so sánh câu trả lời của mình | Dựa luồng app hiện có |
| Chọn kết quả rồi xác nhận lưu | Tránh nhầm chọn với chuyển câu, cho phép sửa | App hiện có; cần test mức rõ ràng |
| Hiện tiêu chí tự đánh giá | Giúp hiểu “đã nói được”, không hàm ý AI chấm | Đề xuất; cần test |
| Hạn chế hứa hẹn “mọi nơi” | Nói thành tiếng cần bối cảnh phù hợp | Giới hạn đã nêu trong A1 |

## Flows và kết quả

1. Chọn bài → chọn một trong 3 câu → đọc/nghe câu hỏi → tự nói hoặc xin quyền micro → ghi âm → dừng → nghe lại/ghi lại/xóa → mở gợi ý → ẩn để nói lại → chọn kết quả → kiểm tra lựa chọn → lưu → xác nhận → câu tiếp hoặc xem kết quả vừa lưu.
2. Từ chối micro → tiếp tục không ghi âm hoặc bật quyền rồi thử lại. Không diễn giải màn hình mô phỏng như đã thay đổi quyền thiết bị thật.
3. Bị gián đoạn → thông báo lượt ghi đã dừng → ghi lại hoặc xem gợi ý.
4. Rời câu đang thu → xác nhận mất bản thu tạm → ở lại hoặc rời.
5. Lưu lỗi → giữ lựa chọn → thử lưu → chỉ chuyển câu sau trạng thái lưu thành công.
6. Offline → dùng nội dung trên máy hoặc thử kết nối. Loading có đường tiếp tục bài có sẵn.
7. Xóa tiến độ → xác nhận hậu quả → giữ hoặc xóa → trạng thái hoàn tất.

## Design system hiện có và quy tắc sử dụng

- Font Inter: heading 24–32, title 18, body 16, button 14; line-height khoảng 145%. Nút là vùng tương tác ít nhất 44×44, bộ mới dùng 52px.
- Brand nền #312E81 / chữ trắng; accent #4F46E5; canvas #F8FAFC; text #1E293B; text phụ #475569 cho landing, #64748B trong foundations gốc. Kiểm tra tương phản trước khi dùng text phụ trên nền khác trắng.
- Khoảng cách 8/12/16/20/24; radius button 13, card 18. Dùng variables hiện có thay literal khi đã có token.
- Button Primary cho hành động tiếp theo, Secondary cho quay lại/lựa chọn; cần thêm variant disabled/loading/selected/error trong thư viện theo kết quả nhóm duyệt.
- Không dùng màu đơn lẻ để truyền trạng thái: luôn có nhãn. Mỗi câu song ngữ, tránh nhập văn bản dài.
- Icon/logo speech bubble biểu thị luyện nói; logo SVG ở landing là đề xuất mới cần nhóm duyệt trước khi dùng đồng bộ.
- Trên màn hình hẹp/font lớn phải cho nội dung cuộn và nút không che nội dung; frame cố định trong Figma chưa chứng minh ứng dụng đáp ứng.

## Changelog từ A1

Không đổi problem, target hoặc số lượng nội dung. Làm rõ quyền micro, bản thu tạm, xác nhận lưu, lỗi và phục hồi. Đây là thay đổi về interaction specification, không phải mở rộng feature scope. Giữ các giả định A1 ở trạng thái chưa xác nhận cho đến khi có quan sát người dùng thật.
