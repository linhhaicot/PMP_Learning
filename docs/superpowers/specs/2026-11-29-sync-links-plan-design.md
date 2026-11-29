# Đồng bộ, liên kết từ vựng, tiến độ % và kế hoạch thi — Thiết kế

Ngày: 2026-11-29. Ngày thi: 2026-12-23 (còn 24 ngày kể từ 29/11).

## Mục tiêu
1. Đồng bộ từ đã học, lịch sử làm đề và câu sai giữa các thiết bị, để không phải học lại điều đã biết.
2. Liên kết từ vựng với domain/tag và mẫu câu hỏi thường gặp trong PMP.
3. Hiển thị tiến độ đã học theo % trên tổng số từ và số câu hỏi.
4. Kế hoạch học đến ngày thi 23/12, tự điều chỉnh theo tiến độ thực tế.

Ràng buộc: dự án cá nhân, ưu tiên tiện và đồng bộ tốt; không chú trọng bảo mật hay hiệu năng. Tính năng mới không được làm hỏng việc học từ vựng và luyện đề; app vẫn chạy offline và không phụ thuộc mạng.

## Thứ tự triển khai (mỗi bước độc lập, test xanh mới sang bước sau)
1. Tiến độ % và kế hoạch thi (không cần dịch vụ ngoài).
2. Liên kết từ vựng.
3. Đồng bộ Firebase.

## 1. Tiến độ % và kế hoạch thi

### Tiến độ (`js/logic/progress-summary.js`, thuần, có test)
- Từ vựng: `masteredPct` = số từ mức 3 / tổng từ; `masteryPct` = tổng mức / (3 × tổng từ); đếm theo từng mức. Từ chưa có tiến độ tính là mức 0.
- Câu hỏi: `seenPct` (làm ít nhất một lần), `masteredPct` (2 lần đúng liên tiếp, theo `mastery.js`), chia theo domain.
- Hiển thị ở đầu màn Vocab, ở Home và ở Stats.

### Kế hoạch (`js/plan/plan.js`, thuần, có test)
Hàm `planForToday({ today, examDate, vocab, questions, settings })` trả về `{ daysLeft, phase, targets, warnings }`.
- Ngày thi lưu trong Settings (`meta`), mặc định 2026-12-23, đồng bộ cùng tiến độ.
- Các giai đoạn tính theo số ngày còn lại: nền tảng (đến 11 ngày trước thi), tổng hợp (10 đến 4 ngày trước), nước rút (3 ngày trước đến 1 ngày trước), ngày thi. Với 23/12: 29/11–12/12, 13/12–19/12, 20/12–22/12, 23/12.
- Mock 175 câu (230 phút): đề xuất vào cuối tuần giai đoạn tổng hợp (13–14/12) và đầu nước rút (20/12). Giai đoạn nước rút không học từ mới, 22/12 nhẹ.
- Mục tiêu hằng ngày tính lại từ phần còn lại: từ mới = từ chưa thuộc chia cho số ngày học còn lại trong giai đoạn học từ; câu = câu chưa thuộc chia cho số ngày còn lại. Bỏ một ngày thì mục tiêu hôm sau tự tăng.
- Cảnh báo khi mục tiêu vượt ngưỡng (mặc định 60 câu hoặc 25 từ mới mỗi ngày).
- Home có thẻ "Today" với đếm ngược và 3 mục tick được (từ mới, ôn từ yếu, số câu), mỗi mục mở đúng chế độ. Số đã làm hôm nay lấy từ dữ liệu có sẵn (`attempts`, `vocab.lastSeen`).

## 2. Liên kết từ vựng

- `data/vocab.json` giữ nguyên: chỉ `id`, `term`, `meaning`.
- `data/vocab-links.json` (sinh bởi `scripts/build-vocab-links.mjs`, khai báo trong `data/manifest.json`):
  - `words`: `{ [wordId]: { domains: [], tags: [], questionIds: [<=5] } }`
  - `patterns`: `[{ id, pattern, vi, tip, questionIds }]` (khoảng 10 mẫu câu hỏi PMP lặp lại như "What should the project manager do FIRST?", do tôi viết, bạn sửa được).
- Từ khớp câu hỏi bằng so khớp nguyên từ, không phân biệt hoa thường, trên đề, đáp án và giải thích. Domain/tag chính chọn theo tần suất. Từ không khớp vẫn hợp lệ.
- `js/vocab/links.js` (thuần, có test): tra liên kết của một từ, lọc từ theo domain/tag, chọn các câu hỏi chứa từ yếu.
- UI: mặt sau flashcard và đáp án của Learn có dòng "Used in: <domain> · N questions", bấm mở một câu hỏi thật; Vocab lọc được theo domain/tag; nút "Practice questions with my weak words" (từ mức 0–1) tạo phiên luyện đề.
- `loadVocabLinks` không bao giờ throw; thiếu hoặc lỗi chỉ là cảnh báo, không ảnh hưởng flashcard, Learn, luyện đề. Mức thuộc không đổi cách tính. Chuỗi hiển thị bằng tiếng Anh theo quy tắc UI; phần tiếng Việt chỉ hiện sau khi trả lời.

## 3. Đồng bộ Firebase

- Firebase (Firestore + đăng nhập Google), cấu hình trong `js/sync/firebase-config.js`. Để trống thì sync tắt hoàn toàn.
- SDK nạp muộn bằng `import()` từ CDN, chỉ khi đã đăng nhập; nạp lỗi chỉ báo "Sync unavailable". Service worker không đổi.
- Dữ liệu `users/{uid}/…`: `vocab/{wordId}` `{level, correct, wrong, lastSeen}`; `stats/{questionId}`; `attempts/{id}` (chỉ thêm); `meta/settings` (ngày thi). Phiên đang làm dở không đồng bộ.
- Gộp (`js/sync/merge.js`, thuần, có test): với từ và câu hỏi, bản có `lastSeen` mới hơn thắng; `attempts` là hợp theo `id`; settings theo `updatedAt`. Không bao giờ ghi đè toàn bộ.
- Thời điểm: khi mở app, khi có mạng lại, và sau mỗi vòng học hoặc lượt làm đề (gộp lại, chờ vài giây). Không cần tập "dirty": mỗi lần đồng bộ so sánh bản trên máy với bản trên cloud và chỉ đẩy phần mới hơn, nên không mất gì khi tắt app giữa chừng. Ngày thi lưu trong `localStorage` (`examDate`, `examDateAt`). Bản ghi từng câu trả lời (`answers`) không đồng bộ, nên "Accuracy by domain" chỉ phản ánh phiên làm trên máy đó.
- Một quy tắc Firestore: mỗi người chỉ đọc/ghi `users/{uid}` của mình. Xuất/nhập file giữ làm bản sao lưu; nhập file đi qua cùng bước gộp.
- `js/sync/adapter.js` bọc Firebase để phần logic test được bằng adapter giả.

## Kiểm thử
- Test đơn vị cho `progress-summary`, `plan`, `links`, `merge`, parser/ validator của `vocab-links.json`, đưa vào `npm test`; `validate-data` kiểm tra `vocab-links.json` (id từ và câu hỏi tồn tại).
- Sau thay đổi file shell chạy `npm run build:sw`; CI giữ nguyên.
- UI kiểm thủ công theo `docs/manual-checklist.md` (thêm mục sync hai thiết bị, kế hoạch, liên kết).

## Ngoài phạm vi
Soạn nội dung bài học mới, đồng bộ phiên đang làm dở, thông báo đẩy nhắc học, bảo mật nâng cao.
