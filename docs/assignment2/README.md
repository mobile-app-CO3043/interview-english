# Assignment 2 — Interview English

## Iteration ngày 25/11/2026

Theo góp ý người test do nhóm chuyển lại, bản thử mới rút gọn màn luyện nói và chuyển từ tự đánh giá sang nhận xét AI. [Mở prototype tương tác hai câu](prototype-ai.html) · [Xem đối chiếu trước/sau và nhiệm vụ test lại](usability-testing.md#kết-quả). Nhận xét mẫu dựa trên đoạn trả lời hiển thị. Thiết kế AI thực tế cần xử lý câu trả lời của từng người. Đây là thay đổi phạm vi so với bản Figma và app hiện hành. Các phần mô tả tự đánh giá bên dưới ghi lại thiết kế trước vòng góp ý.


Cập nhật 20/11/2026. Trạng thái: **bản thiết kế để nhóm duyệt và kiểm thử, chưa đủ điều kiện nộp**.

## Liên kết

- [Figma gốc, có bổ sung A2](https://www.figma.com/design/x11OJ7cFULJTR3nITsWBJF/Interview-English?node-id=24-9).
- [Prototype bắt đầu tại Trang chủ](https://www.figma.com/proto/x11OJ7cFULJTR3nITsWBJF/Interview-English?node-id=24-9&starting-point-node-id=24%3A9).
- Behance: chưa xuất bản.
- [Landing page công khai](https://interview-english-software-intern.baohuynhgpt.chatgpt.site), đã triển khai và kiểm tra HTTP 200 không đăng nhập.

## Đối chiếu rubric

| Tiêu chí | Công việc đã chuẩn bị | Việc còn cần bằng chứng |
|---|---|---|
| A — MVP 15% | [Phạm vi & quyết định](product-design.md), giữ 3 chủ đề/9 câu từ A1 | Nhóm duyệt thay đổi và cập nhật Wiki/Project |
| B — Flows/states 20% | Đọc/nghe → nói → ghi âm → nghe lại → gợi ý → luyện lại → chọn kết quả → xác nhận → lưu; quyền, gián đoạn, lỗi lưu, offline | Chạy tay các kịch bản trên điện thoại |
| C — Mobile UX 15% | Màn hình 375×920, nút 52px, nội dung song ngữ, xác nhận xóa | Kiểm tra font lớn, cỡ 320/390/430, talkback và tương phản |
| D — Design system 10% | Variables, Inter, Auto Layout, Button instances; bảng foundations và variant Selected/Disabled/Loading/Error | Nhóm duyệt cách áp dụng states và tương phản |
| E — Prototype 15% | Có 3 starting points và liên kết 9 câu | Kiểm thử tính nhất quán tiến độ qua nhiều lượt; hiện mô phỏng từng kịch bản |
| F — Testing 15% | [Protocol và mẫu ghi nhận](usability-testing.md) | Ít nhất 3 người ngoài nhóm, bằng chứng, một cải tiến dựa trên kết quả |
| G — Behance 5% | [Bản thảo](behance-case-study.md) | Nhóm biên tập, thêm ảnh/test thật và xuất bản |
| H — Landing 5% | Đã public, HTTP 200 ẩn danh, kiểm tra ảnh desktop 1280/mobile 375 | Bổ sung link Behance thật |

## Giới hạn prototype cần biết trước khi test

Các màn hình `A2 ·` là phần bổ sung; bốn màn hình ban đầu vẫn giữ làm đối chiếu. Các bản sao trạng thái dùng cùng Button component, màu và khoảng cách variables gốc. Nhiều frame biểu diễn trạng thái cho cùng một màn hình logic, không phải tính năng mới.

Ghi âm, phát âm thanh, quyền hệ điều hành và ghi dữ liệu đều được mô phỏng. Mỗi nhánh kết quả minh họa một câu vừa đánh giá; chưa cộng dồn tiến độ qua nhiều câu. Nút về Trang chủ quay về trạng thái khởi đầu. Không dùng prototype này để kiểm chứng độ chính xác âm thanh, offline thật hoặc persistence. Cần bổ sung biến prototype để kiểm thử tích lũy nhiều lượt; hoặc giới hạn task test ở một lượt và báo rõ giới hạn.

## AI disclosure

Ngày 20/11/2026, Codex hỗ trợ đọc yêu cầu A2, rà soát code/Figma, tạo các frame và liên kết prototype bổ sung, bản nháp tài liệu, nội dung Behance và landing page. Đây là đóng góp AI đáng kể, không chỉ sửa câu chữ. Không có participant, quote, kết quả test hoặc xác nhận giảng viên nào được tạo thay dữ liệu thật.

Theo mục 6 của đề, bài nộp không được hoàn toàn hoặc phần lớn do AI tạo. Nhóm phải làm chủ nội dung: tự thực hiện kiểm thử, phân tích, thiết kế lại theo bằng chứng, sửa và chọn các phần sử dụng; ghi tác giả/đóng góp thật của từng thành viên. Việc chỉ đọc lại hoặc thêm disclosure không tự đáp ứng điều kiện tác giả chính. Không nộp nguyên bộ nháp này như sản phẩm cuối.

## Cập nhật GitHub

Đã đăng bộ tài liệu lên [Wiki hiện có](https://github.com/mobile-app-CO3043/interview-english/wiki), commit `88e8603`: Home, A2 Overview, Product Design, Usability Testing và Behance Draft. GitHub Project chưa cập nhật; thêm task theo bảng rubric, gắn owner thật và chỉ chuyển Done khi có bằng chứng/link. Không thay thế Project bằng README.

Giới hạn công cụ: Figma Starter đã hết lượt MCP khi bổ sung progress variables; thao tác đó không thực hiện. Frame A2, liên kết, starting points và bảng design system đã lưu. Không coi tiến độ tích lũy qua nhiều lượt là đã hoàn thành.

Ngày 25/11/2026, Codex đối chiếu bốn frame Figma của câu giới thiệu bản thân, biên tập nội dung case study, đưa ba mockup đề xuất có sẵn vào bản thảo và chuẩn bị bảng ghi cho 12 lượt thực hiện nhiệm vụ. Nhóm chưa cung cấp kết quả test cho lần cập nhật này.
