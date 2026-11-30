# Usability test — protocol và biểu mẫu

**Cập nhật 25/11/2026:** Nhóm đã chuyển lại góp ý từ người test. Phần cuối ghi nội dung góp ý và cách thử lại. Bảng T1–T4 bên dưới dành cho prototype Figma ban đầu. Khảo sát A1 và peer survey không thay cho quan sát thao tác prototype của ít nhất 3 người ngoài nhóm.

## Tuyển và đồng ý

Tuyển tối thiểu P01/P02/P03 ngoài nhóm, ưu tiên target trong product-design.md. Ghi tiêu chí đạt/không đạt, không cần tên thật. Người không phù hợp được đánh dấu peer, không suy rộng thành target user. Mỗi buổi 15–20 phút, điện thoại cá nhân hoặc thiết bị test; ghi loại máy, ngày, version prototype, người điều phối. Trước test, xác nhận tự nguyện, có thể dừng bất kỳ lúc nào. Chỉ ghi màn hình/giọng nói khi được đồng ý; không thu câu chuyện hoặc dữ liệu cá nhân không cần thiết. Lưu bản gốc riêng có giới hạn truy cập; Wiki/Behance dùng kết quả ẩn danh. Nhóm quyết định thời hạn lưu/xóa trước khi tuyển.

Đọc lời mở đầu: “Chúng mình đang kiểm tra thiết kế, không kiểm tra khả năng tiếng Anh của bạn. Bạn có thể nói suy nghĩ thành tiếng. Prototype mô phỏng ghi âm và dữ liệu. Bạn có thể dừng hoặc bỏ qua bất kỳ câu hỏi nào.”

## Tasks — đưa mục tiêu, không đọc tên nút

| ID | Nhiệm vụ đưa người dùng | Kết quả quan sát |
|---|---|---|
| T1 | Bạn sắp phỏng vấn. Chọn câu giới thiệu bản thân, thử trả lời, nghe lại, tìm hỗ trợ nếu cần và tự luyện lại. | Tìm đúng bài/câu; tự nói trước mẫu; tìm nghe lại và ẩn gợi ý |
| T2 | Bạn thấy câu này còn khó. Ghi nhận để luyện thêm và kiểm tra app vừa ghi nhận điều gì. | Chọn cần ôn, xác nhận lưu, mở kết quả vừa lưu và luyện lại |
| T3 | Bạn không muốn cấp micro. Hãy tìm cách tiếp tục luyện câu đó. | Không bị chặn ở permission; tìm đường tự nói |
| T4 | Kết quả chưa lưu được. Hãy xử lý mà không đổi kết quả bạn đã chọn. | Hiểu thông báo và dùng retry |

T1/T2 chạy từ starting point Trang chủ; T3 có thể dùng nhánh từ chối của cùng câu. T4 điều phối mở trạng thái lỗi qua nút mô phỏng sau khi người dùng chọn kết quả. Nói rõ đây là scenario injection, không tính nút debug là thao tác sản phẩm. Nếu người dùng bị kẹt 60–90 giây, hỏi “Bạn đang mong đợi điều gì?”; ghi từng lần trợ giúp, không âm thầm hướng dẫn. Không kiểm chứng ghi/phát âm thanh thật với prototype này.

## Ghi nhận từng lượt

| Participant | Task | Bắt đầu/kết thúc | Hoàn tất độc lập / có trợ giúp / không hoàn tất | Bước bị kẹt | Trợ giúp cụ thể | Trích dẫn đã đồng ý | Mức dễ 1–7 |
|---|---|---|---|---|---|---|---|
| P01 | T1 | | Chưa chạy | | | | |
| P01 | T2 | | Chưa chạy | | | | |
| P01 | T3 | | Chưa chạy | | | | |
| P01 | T4 | | Chưa chạy | | | | |
| P02 | T1 | | Chưa chạy | | | | |
| P02 | T2 | | Chưa chạy | | | | |
| P02 | T3 | | Chưa chạy | | | | |
| P02 | T4 | | Chưa chạy | | | | |
| P03 | T1 | | Chưa chạy | | | | |
| P03 | T2 | | Chưa chạy | | | | |
| P03 | T3 | | Chưa chạy | | | | |
| P03 | T4 | | Chưa chạy | | | | |

Ghi mỗi nhiệm vụ ngay sau khi kết thúc. Nếu bỏ qua, ghi lý do và loại lượt đó khỏi mẫu số của nhiệm vụ. Với thang 1–7, 1 là rất khó và 7 là rất dễ. Thời gian chỉ diễn giải trong bối cảnh mô phỏng; không so tốc độ nói giữa người dùng.

Sau task hỏi: “Bạn nghĩ bản thu được lưu ở đâu?”, “Hai lựa chọn tự đánh giá có nghĩa gì?”, “Bạn sẽ luyện trên điện thoại khi nào? Có điều gì khiến bạn chọn máy tính?” Không hỏi dẫn dắt “Nút mới có rõ hơn không?”.

## Phân tích và iteration

Lập bảng issue gồm: ID, quan sát, số người gặp/mẫu, mức ảnh hưởng, task, nguyên nhân giả định, giải pháp, owner. Phân biệt quan sát với suy luận. Ưu tiên lỗi chặn task, nhầm dữ liệu/quyền, sau đó khó tìm hành động.

Ít nhất một cải tiến phải có chuỗi **bằng chứng thật → vấn đề → thiết kế trước/sau → lý do → kết quả thử lại hoặc giới hạn chưa thử**. Ví dụ cách ghi (không phải phát hiện): “Nếu người dùng không hiểu khi nào tiến độ lưu, thử đổi vị trí/nhãn xác nhận”. Chỉ giữ giải pháp khi dữ liệu thực tế ủng hộ. Ghi ngày, version và frame ID trước/sau. Không gọi các đề xuất AI hiện tại là cải tiến đã được kiểm chứng.

### Theo dấu một thay đổi

| Issue | Participant/task và hành vi quan sát | Số người gặp / số người đã thử | Ảnh hoặc frame trước | Thay đổi, lý do và frame sau | Kiểm tra lại trên version nào, kết quả |
|---|---|---|---|---|---|
| | | | | | |

Chạy T1–T4 trên cùng phiên bản prototype. Nếu muốn hỏi về ba mockup đề xuất, đưa ảnh sau khi hoàn tất các nhiệm vụ và ghi phản hồi riêng. Ghi rõ phiên bản nếu nhóm thử lại sau khi sửa.

## Kết quả

Ngày 25/11 nhóm chuyển lại hai ý từ người test: giao diện rườm rà vì có quá nhiều lựa chọn bằng chữ và người học muốn AI đánh giá câu trả lời. Đây là lời thuật lại của nhóm. Chưa có số người cùng nêu ý kiến, task cụ thể hay dữ liệu thời gian để tổng hợp.

| Trước | Thay đổi trong bản thử | Quan sát khi test lại |
|---|---|---|
| Màn câu hỏi 24:40 có các lựa chọn nghe, thu, tự nói, mở gợi ý và về danh sách. | Một nút bắt đầu thu, gợi ý thu gọn. Khi đang thu chỉ còn nút dừng. | Người thử có tự bắt đầu và dừng đúng lúc? Ghi lần bấm nhầm hoặc cần trợ giúp. |
| Màn 24:149 và 24:165 yêu cầu tự chọn mức và xác nhận lưu. | AI đưa ra một điểm làm tốt và một việc cần sửa, kèm lựa chọn thu lại. | Người thử có nêu được điều cần sửa và tự bắt đầu lượt thu lại? |

**Nhiệm vụ test lại với [prototype A2 lần hai](prototype-ai.html)**: “Bạn đang chuẩn bị giới thiệu bản thân. Hãy thử một lượt, tìm điều có thể cải thiện rồi thử nói lại.” Sau đó hỏi “Bạn sẽ thay đổi câu trả lời thế nào? Phần nào giúp bạn quyết định?”. Ghi version, mã người thử, mức trợ giúp và hành vi quan sát. Hai đoạn trả lời và nhận xét trong bản thử là mẫu cố định. Chỉ đánh giá khả năng tìm và hiểu nhận xét ở vòng này. Kết quả thử lại đang chờ thu.
