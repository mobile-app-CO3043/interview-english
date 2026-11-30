# Đánh giá mức độ hoàn thiện Interview English

Ngày rà soát: 10/11/2026. Phạm vi: mã nguồn hiện tại, cấu hình build, kiểm thử tự động và API đang chạy trên Render. Đây là đánh giá kỹ thuật; chưa thay thế kiểm thử bản cài trên thiết bị hoặc đánh giá sử dụng của người học.

## Kết luận

Dự án có luồng học MVP hoạt động và backend demo được triển khai. Chưa đủ cơ sở coi là ứng dụng đã sẵn sàng phát hành cho người dùng bên ngoài. Cần ưu tiên bảo vệ dữ liệu nội dung, lưu dữ liệu backend bền vững, xử lý các tình huống lỗi và có bản cài độc lập để kiểm thử thực tế.

Ứng dụng học cá nhân có thể hoàn thiện mà chưa cần đăng nhập hoặc chấm điểm AI. Đăng nhập chỉ cần đưa vào phạm vi bắt buộc nếu sản phẩm yêu cầu đồng bộ tiến độ giữa các thiết bị hoặc quản lý tài khoản.

## Những gì đã có

| Phần | Bằng chứng trong dự án |
|---|---|
| App mobile | React Native, Expo SDK 58, TypeScript |
| Nội dung | 3 bài và 9 câu mẫu cho Software Intern |
| Luyện nói | Câu hỏi song ngữ, đọc mẫu TTS, ghi âm, dừng, nghe lại, ghi lại và xóa bản thu |
| Vòng đời âm thanh | Xin quyền khi cần, khóa thao tác, giới hạn 60 giây, xử lý gián đoạn và dọn bản thu tạm |
| Tự đánh giá | Chọn một trong hai kết quả, xác nhận riêng, đợi ghi tiến độ rồi chuyển câu |
| Tiến độ | AsyncStorage cục bộ, thống kê và đặt lại |
| Kết nối | App lấy bài và câu từ Render, ghép theo lessonId |
| Dự phòng | Lưu nội dung đã tải; API lỗi thì đọc cache hợp lệ, rồi fallback nội dung trong code |
| Backend | NestJS, 2 nhóm Lessons và Questions, 11 thao tác, DTO và validation, mã lỗi 400/404/409 |
| Triển khai | Dockerfile, cấu hình Render, Swagger và OpenAPI công khai |
| Mã nguồn | App và backend đã có trên GitHub; ảnh marketing và wireframe hiện vẫn chưa được theo dõi bằng Git |

Backend đang chạy tại https://interview-english.onrender.com/docs. Lần kiểm tra này `/health`, `/docs`, `/api/lessons`, `/api/questions` và `/openapi.json` đều trả 200; danh sách hiện có 3 bài và 9 câu. Không sửa dữ liệu trên backend trong lần rà soát này.

## Những việc cần làm trước khi phát hành MVP

### Bảo vệ API ghi dữ liệu

`backend/src/controllers.ts` có POST, PATCH và DELETE công khai, chưa có guard hoặc xác thực quản trị. Người có URL có thể thay đổi nội dung mà app sử dụng. Cần giữ quyền đọc phù hợp cho người học nhưng bảo vệ thao tác ghi bằng cơ chế xác thực và quyền quản trị trên server. Không nhúng khóa quản trị vào ứng dụng mobile. Swagger không phải cơ chế bảo vệ quyền truy cập.

### Lưu dữ liệu backend bền vững

`backend/src/store.ts` hiện lưu JSON trên filesystem của server. Kiểm thử cho thấy file được giữ khi restart cùng thư mục trên máy kiểm thử, nhưng điều đó không đảm bảo giữ dữ liệu trên Render Free. Theo tài liệu Render, filesystem tạm có thể mất khi restart, deploy hoặc service ngủ. Cần database hoặc ổ đĩa bền vững và quy trình sao lưu/khôi phục trước khi dùng nội dung chỉnh sửa lâu dài.

### Có bản cài độc lập

Repository chưa có `eas.json`, Android package ID hoặc iOS bundle identifier trong cấu hình đã rà soát. Chưa tìm thấy bằng chứng bản APK/IPA được phát hành trong repository. Cần thiết lập định danh, cấu hình build và signing rồi tạo bản preview có thể cài độc lập. Kiểm tra khởi động, ghi/phát âm, quyền micro, tắt mạng và mở lại mà không phụ thuộc Metro hoặc Expo Go. Expo Build hỗ trợ tạo binary Android/iOS và phân phối thử nghiệm; cần tài khoản và thiết lập phù hợp từng nền tảng.

### Khởi động và dữ liệu lỗi

- `App.tsx` chờ API xong trước khi hết loading; cache chỉ được đọc sau khi API lỗi. `src/api.ts` cho phép chờ tới 90 giây. Nên hiển thị cache trước, cập nhật nền, có thao tác thử lại và trạng thái dữ liệu rõ ràng.
- `getJson<T>` ép kiểu JSON bằng TypeScript, chưa kiểm tra cấu trúc runtime. Dữ liệu API sai có thể làm hỏng map/filter hoặc render và cũng có thể được lưu vào cache. Cần xác thực trước khi dùng/lưu dữ liệu server.
- Backend cho tạo bài chưa có câu hỏi. `openLesson` vẫn mở chỉ số 0; khi `prompt` không tồn tại app trả lại trang chủ thay vì giải thích bài đang trống. Cần trạng thái bài trống và kiểm thử tương ứng.
- Tổng số đã nói và cần luyện lại đang đếm mọi giá trị trong progress, trong khi tổng câu lấy từ catalog hiện tại. Khi server xóa hoặc thay ID nội dung, có thể đếm cả tiến độ cũ. Cần chỉ tính các ID còn hợp lệ và có quy tắc xử lý nội dung thay đổi.
- Khi mở bài luôn bắt đầu câu 1, chưa có tiếp tục câu chưa hoàn thành hoặc lọc riêng câu cần luyện lại.

### Kiểm thử và hoàn thiện trải nghiệm

Đã có test âm thanh mô phỏng và HTTP backend. Chưa thấy test tự động bao phủ khởi động App, lỗi API/cache, hỏng dữ liệu AsyncStorage, ghi tiến độ thất bại, bài trống và tương tác liên tục qua nhiều câu. Cần bổ sung các ca có ý nghĩa và kiểm thử đầu cuối trên bản cài.

Giao diện đã có nút và thông báo cơ bản; cần kiểm tra vùng an toàn màn hình, font lớn, VoiceOver/TalkBack, trạng thái lựa chọn tự đánh giá, cuộn nội dung dài và nhiều cỡ màn hình. SafeAreaView hiện có cảnh báo deprecated. Cần hướng dẫn cách học, cách quản lý/xóa dữ liệu trên máy và thông tin quyền micro/quyền riêng tư phù hợp hành vi thực tế.

Nội dung 9 câu phù hợp demo nhỏ; cần người có chuyên môn rà soát tiếng Anh, bản dịch và tiêu chí tự đánh giá, rồi thử với người học mục tiêu trước khi kết luận hiệu quả học tập.

## Các phần tùy mục tiêu sản phẩm

| Phần | Khi nào cần |
|---|---|
| Đăng nhập và API tiến độ | Khi cần tài khoản, đổi máy vẫn giữ tiến độ hoặc nhiều thiết bị |
| Lịch sử bản thu | Khi người học cần lưu và so sánh các lần luyện; hiện bản thu chủ động là tạm |
| Trang quản trị | Khi cần thêm/sửa nội dung thường xuyên thay vì dùng Swagger |
| Nhắc học và báo cáo lịch sử | Khi muốn hỗ trợ thói quen học và theo dõi theo ngày |
| Nhận diện giọng nói và chấm điểm AI | Khi đã có tiêu chí đánh giá, kiểm chứng chất lượng, chi phí và cách xử lý dữ liệu âm thanh |
| Đưa lên App Store hoặc Google Play | Nếu yêu cầu phân phối qua cửa hàng; khác với việc chỉ tạo bản cài để nộp/demo |

## Thứ tự đề xuất

1. Chặn sửa/xóa nội dung công khai bằng phân quyền server và chuyển dữ liệu backend sang lưu trữ bền vững.
2. Sửa khởi động/cache, kiểm tra dữ liệu API, bài trống và thống kê tiến độ cũ.
3. Tạo bản cài preview, thử trên điện thoại thật và sửa lỗi vòng đời/quyền âm thanh.
4. Hoàn thiện giao diện, nội dung và hướng dẫn sử dụng theo kết quả thử.
5. Chạy lại kiểm thử, hoàn thiện cách phân phối, thông tin riêng tư và vận hành.

Có thể bắt đầu bản build preview sớm để phát hiện lỗi native trong khi làm các bước 1–2. Chưa nên thêm AI hoặc mạng xã hội chỉ để tăng số tính năng.

## Kiểm tra phụ thuộc

Kết quả chạy lại trong lần rà soát: `npm run typecheck` của app đạt; 17/17 bài test app đạt; backend build đạt và 36 kiểm tra HTTP trong bài test tích hợp đạt, gồm kiểm tra dữ liệu sau restart trên thư mục tạm. Không chạy test ghi dữ liệu trên Render trong lần này. Test app vẫn in cảnh báo SafeAreaView deprecated. Các kết quả này chưa xác nhận chất lượng bản APK/IPA vì chưa kiểm thử bản cài độc lập.

Ngày rà soát, `npm audit --omit=dev` của backend báo 0 cảnh báo. App báo 8 cảnh báo moderate, không có high/critical, chủ yếu trong chuỗi Expo/CLI, glob và minimatch. Đây là kết quả rà soát dependency, không phải bằng chứng cả 8 đều khai thác được trên ứng dụng mobile đã đóng gói. Cần đánh giá và cập nhật tương thích trước phát hành; không áp dụng gợi ý đổi SDK lớn một cách tự động.

## Tài liệu tham khảo

- Expo Build: https://docs.expo.dev/build/introduction/
- Giới hạn Render Free: https://render.com/docs/free
- Hướng dẫn kết nối trong dự án: [api-integration.md](./api-integration.md)
- Backend và Swagger: [README-SWAGGER.md](../README-SWAGGER.md)
