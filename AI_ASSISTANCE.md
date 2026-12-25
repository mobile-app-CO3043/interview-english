# AI Usage and Assistance Documentation (`AI_ASSISTANCE.md`)

Tài liệu này minh bạch mức độ sử dụng công cụ AI trong quá trình phát triển ứng dụng **Interview English** (Assignment 3 — CO3043), tuân theo thang đánh giá **L0–L3**:

- **L0 — Independent Work:** Sinh viên tự thực hiện hoàn toàn không có AI hỗ trợ.
- **L1 — AI-Assisted Work:** AI gợi ý phương án, giải thích hoặc hỗ trợ debug/review; sinh viên thực hiện phần chính.
- **L2 — AI-Generated with Substantial Student Contributions:** AI sinh mã nguồn/cấu trúc ban đầu; sinh viên chỉnh sửa, tích hợp, kiểm thử và xác minh trực tiếp.
- **L3 — Predominantly AI-Generated Work:** Phần lớn do AI tạo ra với mức chỉnh sửa hạn chế của sinh viên.

> **Lưu ý trước khi nộp:** Kiểm tra và điền lại đúng tên thành viên phụ trách ở cột **Thành viên phụ trách** cho khớp với đóng góp thực tế của nhóm trên GitHub.

---

## 1. Bảng khai báo sử dụng AI theo module & file

| Thành phần / File | Công cụ AI & Mức độ | Đóng góp của AI | Đóng góp của sinh viên & Cách kiểm chứng | Thành viên phụ trách |
| :--- | :--- | :--- | :--- | :--- |
| **Core Navigation & State (`App.tsx`, `src/HomeScreen.tsx`, `src/ProgressScreen.tsx`, `src/SavedResultScreen.tsx`, `src/learningContent.ts`, `src/appStyles.ts`)** | Antigravity / Gemini — **L2** | Gợi ý tách `App.tsx` theo nguyên tắc phân tách trách nhiệm, xử lý logic cô lập `logout()` và hết hạn phiên `401`. | Chốt luồng nghiệp vụ offline-first, trực tiếp chạy test trên trình duyệt/Expo Go, kiểm chứng bằng `tsc --noEmit` và 30 Jest tests. | *(Toàn)* |
| **Audio & Interruption Handling (`src/PracticeScreen.tsx`, `src/usePracticeAudio.ts`, `src/practiceGuidance.ts`)** | Antigravity / Gemini / Codex — **L2** | Đề xuất xử lý vòng đời `AppState`, `BackHandler`, khóa bất đồng bộ tránh double-tap và dọn file tạm. | Thiết kế khung gợi ý trả lời phỏng vấn Software Intern, test trực tiếp ghi âm/từ chối quyền micro/chuyển app xuống nền trên thiết bị thật. | *(Toàn)* |
| **Auth & Cloud Sync (`src/auth.ts`, `src/AuthScreen.tsx`, `backend/src/auth-progress.*`, `backend/src/user-auth.guard.ts`, `backend/sql/002-auth-progress.sql`)** | Antigravity / Gemini — **L2** | Sinh khung controller/service xác thực (`scrypt` + SHA-256 token) và merge tiến độ theo `updatedAt`. | Review PR #9, tự test đăng ký/đăng nhập/đồng bộ đa thiết bị, chạy migration lên Neon PostgreSQL và kiểm tra dữ liệu trực tiếp trên Neon Tables. | *(Thiện)* |
| **Backend Content, Guidance & AI Grading (`backend/src/controllers.ts`, `postgres-store.ts`, `assessment.controller.ts`, `dto.ts`, `admin-write.guard.ts`, `backend/sql/001..003`)** | Antigravity / Gemini / Codex — **L2** | Gợi ý schema DTO, tích hợp Gemini multimodal audio API, fallback model và nâng cấp cột `guidance` JSONB. | Cấu hình Render & Neon DB, nạp dữ liệu mẫu, Authorize và thử từng endpoint trên Swagger `/docs`, kiểm chứng 52 HTTP checks. | *(Toàn)* |
| **Monitoring & Build Config (`src/monitoring.ts`, `app.json`, `eas.json`, `metro.config.js`, `.github/workflows/ci.yml`)** | Antigravity / Gemini — **L2** | Tạo module wrapper `@sentry/react-native` (crash, API latency, feature usage), cấu hình EAS APK & GitHub Actions CI. | Tạo organization/project trên Sentry (`mobileapp-tvtt/interview-english`), cấu hình DSN bảo mật qua `.env.local` & EAS Environment, tự chạy `eas build` và kiểm tra sự kiện trên dashboard. | *(Toàn)* |
| **Automated Tests (`src/__tests__/*`, `backend/test/*`)** | Antigravity / Gemini — **L2** | Hỗ trợ viết test case cho audio interruption, navigation, auth sync (`AuthSync.test.tsx`) và kiểm tra `guidance`. | Chạy và đối chiếu toàn bộ 30 Jest tests và 4 suite test backend trên schema PostgreSQL tạm. | *(Toàn)* |
| **User Testing, Poster A0 & Đánh giá sản phẩm (`docs/assignment3/`, `GROUP_NAME_report.pdf`)** | None / ChatGPT — **L0 / L1** | Không dùng để tạo dữ liệu thử nghiệm; chỉ hỗ trợ rà soát ngữ pháp và bố cục báo cáo (L1). | Trực tiếp tuyển ≥ 5 người dùng thật ngoài nhóm cài APK, quan sát thao tác, tổng hợp phản hồi và phân tích số liệu Sentry. | *(L01-VHVL)* |

---

## 2. Xác minh mã nguồn do AI hỗ trợ

Toàn bộ các thay đổi có AI hỗ trợ đều được thành viên nhóm kiểm tra qua các bước:
1. **Kiểm tra kiểu tĩnh:** `npm run typecheck` (`tsc --noEmit`) đạt 0 lỗi.
2. **Kiểm thử tự động Frontend:** `npm test` chạy 3 suites (`AuthSync.test.tsx`, `PracticeAudio.test.tsx`, `ProgressNavigation.test.tsx`) với 30/30 test pass.
3. **Kiểm thử tự động Backend:** `cd backend && npm test` chạy 4 test suites trên PostgreSQL schema cô lập (`api.test.cjs` — 52 HTTP checks, `assessment.test.cjs`, `auth-progress.test.cjs`).
4. **Kiểm thử thủ công trên thiết bị & Swagger:** Cài APK trực tiếp trên Android, xác nhận luồng ghi âm/AI/đồng bộ tài khoản và theo dõi dữ liệu thực tế trên Neon Tables + Sentry Dashboard.
