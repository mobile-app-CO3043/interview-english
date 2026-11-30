# Interview English — Nói được, không chỉ nhớ từ.

## Iteration ngày 25/11/2026

Theo góp ý người test do nhóm chuyển lại, bản thử mới rút gọn màn luyện nói và chuyển từ tự đánh giá sang nhận xét AI. [Mở prototype tương tác hai câu](prototype-ai.html) · [Xem đối chiếu trước/sau và nhiệm vụ test lại](usability-testing.md#kết-quả). Nhận xét mẫu dựa trên đoạn trả lời hiển thị. Thiết kế AI thực tế cần xử lý câu trả lời của từng người. Đây là thay đổi phạm vi so với bản Figma và app hiện hành. Các phần mô tả tự đánh giá bên dưới ghi lại thiết kế trước vòng góp ý.


**Bản thảo biên tập, chưa xuất bản.** Nhóm cần tự viết lại theo quyết định và quá trình thật, bổ sung bằng chứng kiểm thử trước khi xuất bản. Không đưa phần “chưa thu” lên Behance như kết quả nghiên cứu.

## Product overview

Interview English là concept ứng dụng hỗ trợ sinh viên CNTT luyện trả lời phỏng vấn Software Intern bằng tiếng Anh trong các lượt 3–5 phút. MVP tập trung vào 3 chủ đề và 9 câu hỏi: giới thiệu bản thân, dự án/kỹ năng và teamwork/giải quyết vấn đề.

Ảnh đề xuất: cover tên sản phẩm, slogan và 2–3 màn hình thực tế; ghi “Mobile product design · CO3043 · Prototype”. Điền tên và đóng góp thật của từng thành viên; không ghi vai trò thay nhóm.

## Problem & audience

Biết mình đã làm gì chưa đồng nghĩa với việc kể lại rõ ràng bằng tiếng Anh. Hướng thiết kế tập trung vào người sắp ứng tuyển Software Intern, có dự án hoặc kinh nghiệm học tập để kể và có không gian riêng để luyện nói. Khảo sát khám phá A1 là cơ sở đặt giả định, chưa chứng minh hiệu quả của sản phẩm.

## Value proposition

Một vòng luyện có điểm bắt đầu và kết thúc: đọc/nghe câu hỏi → tự nói → xem cụm từ và mẫu song ngữ → ẩn gợi ý để nói lại → tự đánh giá. Nội dung có ngữ cảnh Software Intern, giúp bắt đầu bằng trải nghiệm cá nhân thay vì chỉ học từ rời rạc.

## Key design decisions

- Ưu tiên tự nói trước khi mở mẫu để tránh chỉ đọc theo.
- Cho phép tiếp tục khi không cấp micro.
- Cho nghe lại, ghi lại và xóa bản thu tạm; giải thích dữ liệu tại điểm sử dụng.
- Tách lựa chọn tự đánh giá với xác nhận lưu để người học có thể sửa.
- Giữ scope nhỏ và khả thi cho Assignment 3; chưa có AI chấm điểm.

Những lý do trên là rationale thiết kế cần nhóm duyệt và kiểm chứng, chưa phải kết luận từ test.

## User flow & design system

Chèn một flow chính ngắn và một nhánh permission/lỗi lưu. Chèn foundations thật từ Figma: Inter, brand tím, canvas sáng, spacing 8/12/16/20/24, Button component và variants. Dùng ảnh của những instance đã áp dụng trong màn hình, tránh chỉ trưng bày palette.

## Ba quyết định trong một lượt luyện

Người học mở câu “Tell me about yourself.” ở [màn câu hỏi](https://www.figma.com/design/x11OJ7cFULJTR3nITsWBJF/Interview-English?node-id=24-40). Họ có thể ghi âm, tự nói khi chưa muốn dùng micro hoặc mở gợi ý. Khi kiểm thử, quan sát lựa chọn đầu tiên và hỏi điều gì khiến họ chọn cách đó sau khi hoàn tất nhiệm vụ.

Trong [trạng thái ghi âm](https://www.figma.com/design/x11OJ7cFULJTR3nITsWBJF/Interview-English?node-id=24-92), prototype giữ câu hỏi trên màn hình và hiển thị thời gian minh họa. Bản đề xuất bên dưới bổ sung lời giải thích ngay dưới nút dừng để người học biết họ sắp được nghe lại. Khi test bản Figma, ghi lại người tham gia dự đoán điều gì xảy ra khi dừng.

Ở [màn gợi ý](https://www.figma.com/design/x11OJ7cFULJTR3nITsWBJF/Interview-English?node-id=24-149), người học đọc mẫu, có thể ẩn gợi ý rồi tự đánh giá. Prototype hiện mở [màn xác nhận riêng](https://www.figma.com/design/x11OJ7cFULJTR3nITsWBJF/Interview-English?node-id=24-165). Bản đề xuất đặt lựa chọn và nút lưu cùng màn hình. Câu hỏi cần kiểm chứng là người học có phân biệt được lúc vừa chọn kết quả với lúc đã lưu hay không.

| Bắt đầu một câu | Dừng để nghe lại | Chọn rồi lưu |
|---|---|---|
| ![Mockup đề xuất cho câu giới thiệu bản thân](images/proposal-question.png) | ![Mockup đề xuất khi đang ghi, có giải thích bước tiếp theo](images/proposal-recording.png) | ![Mockup đề xuất với lựa chọn đã đánh dấu và nút lưu](images/proposal-review.png) |

Ba ảnh trên là phương án thiết kế đã chuẩn bị riêng. Nhóm sẽ quyết định có đưa từng thay đổi vào prototype dựa trên quan sát trong buổi test.

## Usability findings — chờ dữ liệu thật

Sau ít nhất 3 buổi, ghi phương pháp, participant ẩn danh, task, version, hoàn tất độc lập/có trợ giúp và 2–3 issue có quan sát cụ thể. Không thay task test bằng câu hỏi “có thích không”. Không thêm testimonial hoặc tỷ lệ không có nguồn.

## Iteration — chờ bằng chứng thật

Chọn một issue quan trọng. Trình bày ảnh trước/sau cùng quan sát thúc đẩy thay đổi. Nêu điều đã cải thiện và điều chưa kiểm tra lại. Các frame do AI chuẩn bị không tự được tính là iteration từ usability testing.

## Try the prototype

[Mở prototype](https://www.figma.com/proto/x11OJ7cFULJTR3nITsWBJF/Interview-English?node-id=24-9&starting-point-node-id=24%3A9). Nêu rõ ghi âm và lưu dữ liệu đang được mô phỏng; chưa là app phát hành. [Xem trang giới thiệu sản phẩm](https://interview-english-software-intern.baohuynhgpt.chatgpt.site).

## Reflection & AI disclosure

Nhóm điền những gì học được, giới hạn mẫu và ưu tiên triển khai A3. Công khai AI đã hỗ trợ frame, liên kết, bản nháp nội dung và website. Mô tả phần nhóm tự thiết kế, nghiên cứu và sửa theo bằng chứng; xem AI disclosure trong README. Xuất bản trên tài khoản Behance của nhóm sau khi các phần này có thật, sau đó cập nhật link trên landing và Wiki.
