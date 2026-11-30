# Đánh giá mức độ hoàn thiện Interview English

Ngày rà soát: 30/11/2026. Phạm vi: mã nguồn hiện tại, cấu hình build, kiểm thử tự động và API đang chạy trên Render. Đây là đánh giá kỹ thuật; chưa thay thế kiểm thử bản cài độc lập (APK/IPA) trên nhiều thiết bị.

## Kết luận

Dự án đã hoàn thiện luồng học MVP, bảo vệ API quản trị, lưu trữ dữ liệu bền vững trên PostgreSQL và tích hợp chấm điểm nói tự động bằng Gemini. Để phát hành rộng rãi cho người dùng bên ngoài, phần còn thiếu chính là cấu hình build bản cài độc lập (`eas.json`, định danh `package`/`bundleIdentifier`), tối ưu hiển thị cache khi khởi động và kiểm thử end-to-end trên bản cài thật.

## Những gì đã có

| Phần | Bằng chứng trong dự án |
|---|---|
| App mobile | React Native 0.88, Expo SDK 58, TypeScript, `react-native-safe-area-context` |
| Nội dung | 3 bài và 9 câu mẫu cho Software Intern |
| Luyện nói | Câu hỏi song ngữ, đọc mẫu TTS, ghi âm, dừng, nghe lại, ghi lại và xóa bản thu |
| Vòng đời âm thanh | Xin quyền khi cần, khóa thao tác, giới hạn 60 giây, xử lý gián đoạn và dọn bản thu tạm |
| Chấm điểm AI | `POST /api/assessments` gửi bản thu qua backend tới Gemini (`gemini-3.5-flash-lite` + fallback `gemini-3.8-flash`), trả điểm `/10`, transcript, lý do và gợi ý tiếng Việt |
| Tiến độ | `AsyncStorage` cục bộ, thống kê, bộ lọc trạng thái và đặt lại |
| Kết nối & dự phòng | App lấy bài và câu từ Render; API lỗi thì đọc cache hợp lệ, rồi fallback nội dung trong code |
| Backend | NestJS, `PostgresStore` + `DatabaseService` (PostgreSQL), `AdminWriteGuard` bảo vệ các route ghi, Swagger & OpenAPI công khai |
| Kiểm thử | Frontend Jest (23 tests trong `PracticeAudio.test.tsx` và `ProgressNavigation.test.tsx`); Backend (`api.test.cjs` 51 HTTP checks + `assessment.test.cjs` 3 tests) |

## Đã hoàn thành so với lần rà soát trước (10/11/2026)

- **Bảo vệ API ghi dữ liệu:** Đã triển khai `AdminWriteGuard` (`backend/src/admin-write.guard.ts`) yêu cầu `ADMIN_API_KEY` cho các thao tác `POST`/`PATCH`/`DELETE` quản trị nội dung.
- **Lưu dữ liệu backend bền vững:** Đã chuyển từ lưu file JSON tạm sang PostgreSQL qua `PostgresStore` (`backend/src/postgres-store.ts`).
- **Tích hợp chấm điểm AI:** Đã hoàn thành endpoint `POST /api/assessments` dùng Gemini multimodal audio, có giới hạn 12 lượt/phút và fallback model khi quá tải.
- **Khắc phục cảnh báo `SafeAreaView`:** Đã chuyển `App.tsx` và `src/PracticeScreen.tsx` sang `react-native-safe-area-context`.

## Những việc còn thiếu trước khi phát hành

### 1. Tạo bản cài độc lập (APK / IPA)
Repository chưa có `eas.json`, `android.package` hoặc `ios.bundleIdentifier` trong `app.json`. Hiện tại ứng dụng chạy qua Expo Go; cần bổ sung định danh gói và cấu hình EAS Build để xuất bản cài đặt độc lập kiểm thử ngoài Metro/Expo Go.

### 2. Khởi động, kiểm tra dữ liệu và trải nghiệm
- `App.tsx` hiện chờ API trước khi hết loading; có thể hiển thị cache trước rồi cập nhật nền để mở app nhanh hơn khi mạng chậm hoặc backend Render Free đang khởi động lại (~50 giây sau thời gian nghỉ).
- `getJson<T>` trong `src/api.ts` chưa xác thực schema JSON runtime từ server.
- Nên bổ sung trạng thái hiển thị rõ ràng nếu một bài học trên server chưa có câu hỏi nào.

### 3. Các phần mở rộng tùy mục tiêu sản phẩm
| Phần | Khi nào cần |
|---|---|
| Lưu lịch sử các lần chấm AI | Khi người học cần xem lại transcript, điểm và nhận xét của các lượt luyện trước |
| Đăng nhập và API tiến độ | Khi cần đồng bộ tiến độ giữa nhiều thiết bị |
| Đưa lên App Store / Google Play | Khi phát hành công khai qua kho ứng dụng |

## Tài liệu tham khảo

- Expo Build: https://docs.expo.dev/build/introduction/
- Giới hạn Render Free: https://render.com/docs/free
- Hướng dẫn kết nối trong dự án: [api-integration.md](./api-integration.md)
- Backend và Swagger: [README-SWAGGER.md](../README-SWAGGER.md)
