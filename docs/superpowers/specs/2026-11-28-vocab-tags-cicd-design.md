# Học từ vựng, gọn tag và CI/CD — Thiết kế

Ngày: 2026-11-28 · Trạng thái: đã duyệt phần 1–4 trong hội thoại; phần 5 và CI/CD chốt theo mặc định (người dùng đặt mục tiêu `/goal` và yêu cầu không dừng hỏi)

Bổ sung cho `2026-11-22-pmp-practice-pwa-design.md`. Giữ nguyên các ràng buộc cũ: Vanilla JS, không build step cho code chạy, URL tương đối, UI tiếng Anh, render chỉ bằng text node, IndexedDB + bản bộ nhớ cho test.

## 1. Dữ liệu từ vựng và lưu trữ

`data/vocab.json`:
```json
{ "dataVersion": 1,
  "words": [ { "id": "vocab-0001", "term": "actual cost (AC)", "meaning": "chi phí thực tế" } ] }
```
- `id` ổn định, duy nhất. `term` và `meaning` bắt buộc, không trùng `term` (so sánh chữ thường). **Chỉ lưu từ và nghĩa** (theo yêu cầu người dùng): không lưu phiên âm, loại từ hay câu ví dụ.
- Nguồn dữ liệu: file xuất Quizlet `Quizlet_PMP_uu_tien_tat_ca.txt` (mỗi dòng `từ<TAB>nghĩa  ·  /phiên âm/  ·  (loại từ)`). Script `scripts/import-vocab.mjs` chỉ lấy phần nghĩa trước dấu ` · ` đầu tiên; nhập lại thì giữ nguyên `id` của từ đã có (khớp theo `term`), thêm từ mới với id kế tiếp, bỏ từ không còn trong file.
- `data/manifest.json` thêm khoá `vocab: "vocab.json"`. Service worker precache file này khi cài đặt; vẫn ưu tiên mạng khi cập nhật (nằm trong thư mục `data/`).
- Tiến độ mỗi từ: `{ id, level: 0-3, correct, wrong, lastSeen }`, thiếu bản ghi = level 0. Lưu trong store IndexedDB mới `vocab` (DB version 1 → 2, store cũ giữ nguyên).
- Giao diện lưu trữ thêm `getVocabProgress() → {[id]: {level, correct, wrong, lastSeen}}` và `putVocabProgress(map)`. `exportAll/importAll/clearAll` bao gồm `vocab`.
- File sao lưu: `EXPORT_VERSION = 2` thêm trường `vocab`. Import chấp nhận phiên bản 1 (không có `vocab`, coi như `{}`) và 2; phần tử `vocab` được kiểm tra chặt (id chuỗi, level nguyên 0–3, các số hữu hạn). Sai định dạng thì từ chối, không ghi đè.
- Từ không còn trong `vocab.json` thì tiến độ bị bỏ qua.

## 2. Màn hình

Tab **Vocab** (`#/vocab`), `#/vocab/flashcards`, `#/vocab/learn`. Mặt trước luôn là từ tiếng Anh; nghĩa tiếng Việt chỉ hiện sau khi lật hoặc trả lời.
- **Vocab:** tổng số từ, thanh phân bố 4 mức (New, Learning, Familiar, Mastered), bộ lọc mức (mặc định mọi mức trừ Mastered), số từ ứng với bộ lọc, nút Flashcards và Learn. Chưa có từ → "No vocabulary yet". Learn cần ≥ 4 từ.
- **Flashcards:** lật thẻ, nút loa, nút Know / Still learning, bộ đếm, tóm tắt cuối, nút "Study the unknown ones". Ghi tiến độ ngay sau mỗi thẻ.
- **Learn:** vòng tối đa 10 từ; hiện term và 4 nghĩa; chọn xong khoá, hiện đúng/sai + loa, nút Next; từ sai được hỏi lại cuối vòng; tóm tắt cuối vòng, nút Next round.
- **Đọc phát âm:** `speechSynthesis`, `lang = en-US`, chỉ khi bấm loa; ẩn nút nếu trình duyệt không hỗ trợ.
- Không lưu phiên để tiếp tục.

## 3. Quy tắc mức thuộc và Learn

Mức: 0 New, 1 Learning, 2 Familiar, 3 Mastered.
- Flashcards Know: +1 (tối đa 3). Still learning: `max(1, level − 1)`.
- Learn đúng ngay lần đầu: +1 (tối đa 3). Sai: `max(1, level − 1)` và xếp lại cuối hàng đợi. Đúng ở lần hỏi lại: không đổi mức.
- Mọi hành động tăng `correct` hoặc `wrong` và cập nhật `lastSeen`. Không giới hạn số lần lên mức mỗi ngày.
- Chọn từ cho vòng Learn: lọc theo mức, mức thấp trước, xáo trộn trong cùng mức, lấy tối đa 10. Đáp án nhiễu: 3 nghĩa ngẫu nhiên từ từ khác, bỏ nghĩa trùng (chuẩn hoá chữ thường, bỏ khoảng trắng thừa).
- Hàm thuần trong `js/vocab/`: `levels.js` (`applyFlashcardAnswer`, `applyLearnAnswer`, `levelCounts`), `deck.js` (`filterWords`, `buildLearnRound`, `pickDistractors`), `round.js` (máy trạng thái hàng đợi Learn), `validate.js` (`validateVocab`).

## 4. Gọn tag trên Home

- Script một lần `scripts/normalize-tags.mjs` dùng bảng `TAG_ALIASES` trong `js/logic/tags.js`: `virtual-teams→virtual-team`, `issues→issue`, `closure→closing`, `adaptive→adaptive-planning`, `change/org-change/organizational-change→change-management`. Test dữ liệu kiểm tra không còn tag bí danh.
- `js/logic/tags.js`: `countTags(questions)`, `visibleTags(counts, { expanded, selected, topN = 10, minCount = 2 })`. Thu gọn: `topN` tag nhiều câu nhất (bằng nhau → theo chữ cái); mở rộng: mọi tag có ≥ `minCount` câu; tag đang chọn luôn hiện.
- Home dùng hàm này, thêm nút **Show more (N)** / **Show fewer**. Ngữ nghĩa lọc giữ nguyên (khớp domain hoặc tag). Hằng `TAGS` trong `config.js` bị xoá.

## 5. Kiểm thử và xử lý lỗi

- Unit test (`node --test`): `levels`, `deck`, `round`, `validateVocab`, `tags`, `exportImport` v1/v2, bộ nhớ lưu trữ vocab, `loadVocab`, dữ liệu `vocab.json` + manifest hợp lệ.
- UI và IndexedDB thật chỉ kiểm tra thủ công (mở rộng `docs/manual-checklist.md`).
- `vocab.json` thiếu/hỏng: màn Vocab báo lỗi, phần luyện đề không bị ảnh hưởng, cảnh báo ghi vào Settings.
- Lỗi lưu tiến độ từ vựng: toast, không chặn việc học.

## 6. CI/CD (GitHub Actions)

- Workflow `.github/workflows/ci-cd.yml`:
  - Kích hoạt: `push` mọi nhánh, `pull_request`, `workflow_dispatch`.
  - Job `test` (Node 22, không cài thư viện vì repo không có dependency): `npm test`, `npm run validate`, kiểm tra `sw-manifest.js` không cũ (`npm run build:sw` rồi `git diff --exit-code`), `npm run build`.
  - Job `deploy` (`needs: test`, chỉ chạy khi push lên `main`): tải artifact `dist/` và triển khai bằng `actions/deploy-pages`. Quyền tối thiểu `contents: read`, `pages: write`, `id-token: write`; `concurrency` để không deploy chồng.
- `npm run build` (`scripts/build-dist.mjs`) tạo `dist/` chỉ chứa file chạy: `index.html`, `manifest.webmanifest`, `sw.js`, `sw-manifest.js`, `css/`, `js/`, `icons/`, `data/`, `.nojekyll`. Test đảm bảo mọi file trong `sw-manifest.js` có mặt trong `dist/` và `tests/`, `docs/`, `scripts/` không có.
- Pages chuyển từ "deploy from a branch" sang "GitHub Actions" (`build_type: workflow`).
- Cần quyền token `workflow` của GitHub CLI để đẩy file workflow.

## 7. Ngoài phạm vi

Chế độ Written/Match, lịch ôn theo ngày, import trong app, IPA/loại từ/câu ví dụ, liên kết từ ↔ câu hỏi, lưu phiên từ vựng.
