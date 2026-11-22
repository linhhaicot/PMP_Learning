# PMP Practice PWA — Thiết kế & Requirement

Ngày: 2026-11-22 · Trạng thái: chờ duyệt

## 1. Mục tiêu
PWA cài được, chạy offline hoàn toàn, giúp luyện đề PMP hằng ngày. Một người dùng, dữ liệu lưu trên máy.

## 2. Yêu cầu chức năng

### 2.1 Loại đề
| Loại | Số câu | Ghi chú |
|---|---|---|
| Quick | 10 | Làm bao nhiêu lượt cũng được, không giới hạn |
| Medium | 30–90 (thanh trượt) | Người dùng tự chọn |
| Long | 175 | Hiện đáp án ngay từng câu như luyện tập |
| Mock Exam | 175 | Có đồng hồ, giới hạn mặc định 230 phút (cấu hình được trong code); không hiện đúng/sai đến khi nộp bài |

Nếu số câu khả dụng sau khi lọc ít hơn số yêu cầu, app báo rõ và dùng số câu hiện có.

### 2.2 Chủ đề
- 7 domain PMBOK 8: Governance, Scope, Schedule, Finance, Stakeholders, Resources, Risk.
- Tag phụ: agile, predictive, hybrid, ethics (danh sách mở rộng được trong dữ liệu).
- Chọn một hoặc nhiều domain/tag, hoặc *All (random)*. Mỗi nhãn hiển thị số câu hiện có.

### 2.3 Làm bài và hiển thị ngôn ngữ
- Giao diện (nút, nhãn, menu) toàn bộ tiếng Anh. Câu hỏi và đáp án khi làm bài chỉ tiếng Anh. Mặc định hiển thị tiếng Anh.
- Chọn đáp án thì khoá đáp án, hiện ngay đúng/sai (chế độ luyện tập). Chỉ lúc này mới hiện:
  - bản dịch tiếng Việt của câu hỏi và các đáp án;
  - `why` cho từng đáp án (đáp án sai giải thích vì sao sai);
  - khung *PMI mindset* giải thích đáp án đúng theo tư duy PMI.
- Mock Exam: không hiện gì ở trên trong lúc làm; sau khi nộp bài xem lại từng câu với đầy đủ bản dịch và giải thích.
- Lượt làm dở được lưu và tiếp tục được.

### 2.4 Lịch sử, ôn câu sai, thống kê
- Lưu mỗi lượt: thời điểm, loại đề, bộ lọc, điểm, thời gian, từng câu đã chọn.
- Ôn câu sai: lượt luyện chỉ gồm câu từng sai, ưu tiên sai nhiều lần và lâu chưa ôn. Câu được coi là "đã nắm" khi làm đúng liên tiếp 2 lần.
- Thống kê: % đúng theo domain, biểu đồ vài tuần gần nhất, streak (ngày luyện liên tiếp).
- Export/import tiến độ ra file JSON. Import sai định dạng thì từ chối và không ghi đè dữ liệu.

### 2.5 Chọn câu cho mỗi lượt
Lọc theo chủ đề → ưu tiên câu chưa làm → câu từng sai → trộn ngẫu nhiên. Không lặp câu trong cùng một lượt.

## 3. Mô hình dữ liệu

### 3.1 Ngân hàng câu hỏi (JSON tĩnh trong repo)
```
data/manifest.json              # dataVersion, danh sách file, số câu mỗi domain
data/questions/<domain>.json    # mảng câu hỏi
```
```json
{
  "id": "risk-0042",
  "domain": "risk",
  "tags": ["agile", "ethics"],
  "question": "…",
  "question_vi": "…",
  "options": [{ "key": "A", "text": "…", "text_vi": "…", "why": "…" }],
  "answer": "B",
  "pmi_reasoning": "…",
  "source": "…"
}
```
- `id` ổn định, không đổi (lịch sử tham chiếu theo `id`).
- v1 chỉ hỗ trợ một đáp án đúng (`answer` là chuỗi). Câu chọn nhiều đáp án để dành cho phiên bản sau.
- Nguồn đề do người dùng cung cấp; Claude chuẩn hoá sang JSON và bổ sung bản dịch, `why`, `pmi_reasoning`. Nội dung đề phải là thứ người dùng có quyền sử dụng.

### 3.2 Dữ liệu người dùng (IndexedDB, chỉ trên máy)
- `attempts`: thông tin từng lượt.
- `answers`: `questionId`, đáp án chọn, đúng/sai, thuộc lượt nào.
- `questionStats`: theo `questionId` gồm số lần đúng/sai, lần cuối làm, số lần đúng liên tiếp.
- Thống kê theo domain và streak được tính từ `attempts`/`answers`, không lưu riêng.
- `questionId` không còn trong ngân hàng thì bị bỏ qua, không gây lỗi.

## 4. Màn hình
Home (chọn loại đề + chủ đề, nút ôn câu sai, số liệu nhanh) · Quiz · Mock Exam (đồng hồ, đánh dấu câu, nhảy câu) · Result (điểm, điểm theo domain, câu sai) · Wrong-answer review · Stats · Settings (export/import, xoá dữ liệu).

## 5. PWA và offline
- `manifest.webmanifest`: `display: standalone`, icon 192/512 (có maskable), `start_url` và `scope` dùng đường dẫn tương đối (GitHub Pages chạy ở `/<repo>/`).
- Nút *Install* hiện khi trình duyệt hỗ trợ; trên iOS hiện hướng dẫn "Share → Add to Home Screen".
- Service worker tự viết, precache toàn bộ app shell và mọi `data/questions/*.json`. Tài nguyên tĩnh cache-first; `data/manifest.json` network-first, rơi về cache. Cache đặt tên theo phiên bản, xoá cache cũ khi activate.
- Có bản mới: hiện banner "New version available – Reload", không tự reload giữa lượt làm bài. Cập nhật không xoá IndexedDB.
- Gọi `navigator.storage.persist()`. Safari iOS có thể xoá dữ liệu trang ít dùng nên Settings nhắc export định kỳ.
- Lần mở đầu cần có mạng để tải đề. Service worker chỉ chạy trên HTTPS hoặc localhost.
- Công nghệ: Vanilla JS/HTML/CSS, không bước build. Host GitHub Pages.

## 6. Kiểm thử và xử lý lỗi
- Logic thuần tách khỏi giao diện, unit test bằng `node --test` (ES modules, không thêm thư viện): `selector`, `scoring`, `mastery`, `stats`, `session`; `storage` nằm sau interface, test dùng bản in-memory.
- Script kiểm tra dữ liệu chạy như một test: `id` trùng, `domain` không hợp lệ, `answer` không thuộc `options`, thiếu `question_vi`/`text_vi`/`why`/`pmi_reasoning`, số câu không khớp `manifest.json`.
- Checklist thủ công trong repo: cài + tắt mạng; cập nhật dữ liệu giữ lịch sử; tiếp tục lượt dở; export/import; Lighthouse PWA; thử trên iPhone.
- Lỗi: file JSON hỏng thì bỏ qua file đó và cảnh báo tên file; IndexedDB không dùng được thì vẫn làm bài nhưng báo không lưu tiến độ; mở lần đầu không mạng và chưa có cache thì báo cần kết nối một lần.

## 7. Ngoài phạm vi v1
Đồng bộ nhiều thiết bị/backend, câu chọn nhiều đáp án, tự động hoá E2E (Playwright), dịch bằng AI lúc chạy.
