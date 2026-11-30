# Kết nối app Expo với backend Interview English

Cập nhật ngày 03/11/2026. Tài liệu mô tả bản app đã kết nối API đọc nội dung và lưu bản sao trên điện thoại. Phần giao diện hiện tại được giữ lại, chưa tiếp tục thiết kế lại.

## Các địa chỉ cần biết

- Backend: https://interview-english.onrender.com
- Swagger để nộp và thử API: https://interview-english.onrender.com/docs
- OpenAPI: https://interview-english.onrender.com/openapi.json
- Kiểm tra server: https://interview-english.onrender.com/health

App gọi các đường dẫn `/api/...`, không gọi `/docs`. Swagger là công cụ thử và tài liệu hóa API, không phải kho dữ liệu riêng.

## Luồng dữ liệu

```text
App.tsx
  → fetchLearningContent trong src/api.ts
  → GET /api/lessons và GET /api/questions song song
  → ghép question.lessonId với lesson.id vào mảng prompts
  → cập nhật danh sách bài học trong app
  → lưu nội dung vào AsyncStorage
```

`fetchLessonQuestions(lessonId)` cũng được cung cấp để đọc riêng câu hỏi theo bài, nhưng luồng khởi động hiện tại dùng hai API danh sách ở trên.

## Khi không tải được backend

App đợi yêu cầu API, mỗi yêu cầu có giới hạn 90 giây. Nếu thành công, dùng nội dung mới và thử lưu bản sao. Nếu API thất bại:

1. Đọc bản lưu nội dung từ AsyncStorage.
2. Kiểm tra JSON và cấu trúc trường của từng bài, từng câu.
3. Nếu hợp lệ, dùng bản lưu và hiện “Đang dùng bài học đã lưu”.
4. Nếu không có hoặc bản lưu lỗi, dùng mảng `LESSONS` trong code và hiện “Đang dùng nội dung có sẵn”.

Đây là cơ chế API trước, bản lưu sau; hiện chưa hiển thị bản lưu ngay lập tức trong khi tải API. Khi server không phản hồi, người dùng có thể chờ tới 90 giây trước khi thấy bản lưu. Kiểu TypeScript trong `api.ts` chưa tự xác thực JSON từ server; kiểm tra cấu trúc hiện áp dụng cho bản lưu khi đọc lại.

Nếu tải API thành công nhưng lưu bản sao thất bại, app vẫn dùng được nội dung vừa tải trong phiên đó và thông báo bản mới chưa được lưu trên máy.

## Dữ liệu nào lưu ở đâu

| Dữ liệu | Nơi lưu hiện tại |
|---|---|
| Bài học và câu hỏi nguồn | File JSON của backend Render |
| Bản sao bài học đã tải | AsyncStorage, khóa `@interview-english/content/v1` |
| Trạng thái luyện tập | AsyncStorage, khóa `@interview-english/software-intern/v1` |
| Bản thu | Tạm thời trên thiết bị, gửi qua backend tới Gemini khi bấm gửi chấm, dọn khi rời câu hoặc xóa |

Tiến độ và bản lưu bài học dùng các khóa AsyncStorage độc lập. Thông tin phiên đăng nhập và mốc cập nhật tiến độ có khóa riêng; mật khẩu không lưu trên thiết bị. Đặt lại tiến độ không xóa bản lưu bài học. App không dùng API POST/PATCH/DELETE cho quản trị nội dung.

Render Free có filesystem tạm: thay đổi bài học qua Swagger có thể mất khi service restart, deploy hoặc ngủ. Backend khi khởi tạo lại sẽ dùng `seed.json`. Cần database hoặc ổ đĩa bền vững nếu muốn giữ thay đổi dài hạn.

## Chạy trên máy khác

Trong thư mục gốc repository, không phải thư mục backend:

```powershell
npm ci
npx expo start --tunnel
```

Quét QR bằng Expo Go phù hợp SDK 58. Với tunnel, máy tính và điện thoại đều cần Internet nhưng không bắt buộc cùng Wi-Fi. Không phải chạy backend local vì app đang gọi Render.

Giữ terminal Expo hoạt động. Mở terminal thứ hai để kiểm tra:

```powershell
npm run typecheck
npm test
```

Không cần dừng Expo. Có thể chạy `npm run typecheck -- --watch` để theo dõi mỗi lần lưu file. Các test âm thanh mô phỏng không xác nhận micro/loa thật.

## Cách kiểm tra kết nối đã thực hiện

### Backend tới app trên điện thoại

1. Trên Swagger, PATCH bài `intro` với body `{"subtitle":"Đang lấy dữ liệu từ backend Render"}`.
2. Reload app từ terminal Expo bằng `r`.
3. Quan sát mô tả trên thẻ bài giới thiệu bản thân đổi đúng theo server.
4. Khôi phục subtitle thành `Bản thân, mục tiêu và điểm mạnh`, rồi reload.

### Lỗi API và đọc bản lưu

1. Giữ mạng, khởi động app một lần với URL thật để tải và lưu nội dung.
2. Đổi tạm API_URL trong `src/api.ts` thành `https://interview-english.onrender.com/offline-test`.
3. Lưu file và reload app. API trả lỗi vì đường dẫn không tồn tại; app phải báo dùng bài học đã lưu và vẫn mở bài được.
4. Khôi phục API_URL thành `https://interview-english.onrender.com`, lưu và reload.

Người dùng đã xác nhận kiểm tra cập nhật từ Render và chuyển sang bản lưu thành công trên điện thoại. Kiểm tra lỗi đường dẫn không tương đương kiểm tra khởi động Expo Go khi hoàn toàn mất mạng: Expo Go còn cần kết nối máy chạy Metro để tải mã ứng dụng. Muốn kiểm tra khởi động offline độc lập cần bản build cài riêng.

## Tài khoản và đồng bộ tiến độ

Trang chủ cho phép mở màn hình đăng nhập/đăng ký; nút **Tiếp tục không cần tài khoản** luôn giữ luồng học thử hiện tại. Tài khoản dùng email và mật khẩu tối thiểu 8 ký tự. Khi đăng ký/đăng nhập, API trả token Bearer. App lưu phiên trên thiết bị, upload các trạng thái cục bộ cùng thời điểm cập nhật rồi GET tiến độ tài khoản. Nếu máy chủ có trạng thái mới hơn, trạng thái đó được giữ; dữ liệu cũ trước đây không có mốc thời gian vẫn được upload nếu máy chủ chưa có bản mới hơn. Khi đang đăng nhập, trạng thái mới và thao tác đặt lại cũng được đồng bộ.

| Method | Endpoint | Xác thực | Mục đích |
|---|---|---|---|
| POST | `/api/auth/register` | Không | Tạo tài khoản và cấp token |
| POST | `/api/auth/login` | Không | Đăng nhập và cấp token |
| GET | `/api/progress` | Bearer token người dùng | Đọc tiến độ của chính tài khoản đó |
| PUT | `/api/progress` | Bearer token người dùng | Gộp tiến độ gửi lên theo mốc `updatedAt` |
| DELETE | `/api/progress` | Bearer token người dùng | Xóa tiến độ tài khoản khi người học đặt lại |

Migration `backend/sql/002-auth-progress.sql` thêm `users`, `auth_sessions` và `user_progress`; `node backend/scripts/migrate.cjs` áp dụng cả migration nền tảng lẫn migration này. Mật khẩu được băm bằng `node:crypto` scrypt; server chỉ lưu SHA-256 của token phiên. Token hết hạn sau 30 ngày. Các route tiến độ dùng `UserAuthGuard`, không dùng AdminWriteGuard. Việc ghi Lessons/Questions vẫn yêu cầu token quản trị riêng. Tiến độ tham chiếu đúng cặp bài/câu và được xóa theo khi câu hỏi bị xóa.

Nếu upload/download thất bại, bản cục bộ vẫn được giữ lại và app thông báo lỗi. Mở app lần sau hoặc đăng nhập lại sẽ thử đồng bộ lại. Đăng xuất chỉ xóa phiên trên thiết bị, không xóa tiến độ trên server.

## Những phần còn lại

- Xác thực cấu trúc JSON từ API và xử lý bài không có câu hỏi.
- Cải thiện thời gian mở app bằng cách hiển thị cache trước khi cập nhật API.
- CORS nếu chạy frontend trong trình duyệt Expo Web; lần kiểm tra hiện tại dùng Expo Go trên iPhone.
- Cải thiện trải nghiệm xử lý xung đột nếu nhiều thiết bị cập nhật cùng lúc trong cùng một mili giây.

Không đổi ID bài hoặc câu tùy tiện vì tiến độ hiện gắn với cặp ID. Nếu nội dung bị xóa trên backend, các tiến độ cũ chưa được tự động dọn khỏi máy.

## Chấm nội dung bản thu
Backend đọc GEMINI_API_KEY (và tùy chọn GEMINI_MODEL, mặc định gemini-3.5-flash-lite) từ biến môi trường máy chủ. Khi chạy local, cấu hình key trong backend/.env, chạy npm run start:dev trong backend và đặt EXPO_PUBLIC_API_URL ở app trỏ về địa chỉ backend mà điện thoại truy cập được. Khởi động lại Expo. Trên Render, đặt key trong Environment và triển khai phiên bản backend có route mới.

POST /api/assessments nhận multipart với audio và question sau khi người học bấm gửi. Backend gửi âm thanh trực tiếp tới Gemini để nhận dạng lời nói và chấm theo ba tiêu chí (đúng trọng tâm 4, chi tiết 3, diễn đạt 3). Backend xử lý trong bộ nhớ. App hiển thị điểm, lời nhận dạng, lý do và gợi ý trong lượt luyện. Khi bấm lưu, thiết bị giữ trạng thái tiến độ: từ 7/10 là Đã nói được. Các kết quả tự đánh giá cũ vẫn đọc được. Lỗi dịch vụ hoặc âm thanh chưa rõ cho phép thử lại. Backend giới hạn 12 yêu cầu mỗi phút trên mỗi tiến trình.
