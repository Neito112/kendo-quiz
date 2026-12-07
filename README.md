# Mini game trắc nghiệm Kendo — Thi thăng cấp như thật

Game trắc nghiệm kendo trên web (HTML/CSS/JS thuần), đồ họa anime cùng style game KENDO FIGHT.
Mở `index.html` bằng trình duyệt (hoặc `python3 -m http.server` trong thư mục này).

## Nguồn câu hỏi

- `questions.json` — 70 câu, parse từ `QUESTIONS-BANK.md` (nguồn duy nhất, đã kiểm chứng;
  không bịa thêm câu nào). Kyu: 6 cấp × 5 câu = 30. Dan: 5 cấp × 8 câu = 40.
- Đáp án trong bank lệch nặng về B (53/70) — tính chất của nguồn, không phải lỗi parser.
  Mỗi đề **trộn thứ tự đáp án** khi bốc (giữ cờ đúng) nên không đoán B mà đỗ được.
- Kiến thức nền: `~/workspace/kendo-fight/refs/POSES-STUDY.md`,
  `~/workspace/kendo-fight/refs/attire/ATTIRE-STUDY.md`,
  `~/workspace/kendo-fight/DESIGN.md`.

## Thể thức

### Thang thăng cấp (6 Kyu → 5 Dan)
- **Kyu**: thi bất cứ lúc nào. Đề mỗi cấp lấy từ pool cấp đó + **tất cả cấp dưới**
  (kiến thức tích lũy, như thi thật), câu của đúng cấp đó luôn có mặt.
  6 Kyu = 5 câu / 5 phút; từ 5 Kyu trở lên = 10 câu / 10 phút.
  Đỗ ≥ 70% trong thời gian mới mở cấp trên. Không nhảy cấp.
- **Dan**: KHÔNG thi trực tiếp bằng 1 đề như kyu. Lên dan bằng
  **ĐIỂM TÍCH LŨY + THI ĐỊNH KÌ HÀNG TUẦN**:
  - Điểm: đỗ đề Sơ cấp +10 · Trung cấp +20 · Cao cấp +30;
    mỗi câu đúng trong Luyện tập +1 (chỉ lần đầu đúng); trả lời đúng lặp lại
    không cộng điểm nhưng tính vào huy hiệu Rèn Luyện; xem lại câu sai không bị trừ.
    Điểm lưu localStorage, hiện trên đầu trang + màn Hồ sơ.
  - Ngưỡng điểm để đăng ký thi dan (cần giữ cấp dưới):
    1 Dan 100 · 2 Dan 200 · 3 Dan 350 · 4 Dan 500 · 5 Dan 700.
  - Kì thi dan mở **Chủ nhật hàng tuần, 00:00–23:59 giờ địa phương** của máy người chơi.
    Chỉ trong cửa sổ này mới thi dan được; trượt thì đợi kì sau (không thi lại ngay).
    Trang home có hộp kì thi tuần + đồng hồ đếm ngược tới kì tới.
  - Đề thi dan tuần: 10 câu (8 câu cấp dan đó + 2 câu cấp dưới), 15 phút, ≥ 70% đỗ,
    nhận chứng nhận cấp dan.

### Đề thi theo độ khó (tích điểm)
- Sơ cấp 初級: 10 câu / 10 phút, pool kyu (30 câu), đỗ +10 điểm.
- Trung cấp 中級: 20 câu / 20 phút, pool kyu + 1–3 Dan (54 câu), đỗ +20 điểm.
- Cao cấp 上級: 30 câu / 30 phút, pool toàn bộ 70 câu, đỗ +30 điểm.
- Đỗ = ≥ 70% trong thời gian.

### Luyện tập
- Chọn chương (theo chương sách hướng dẫn kendo), không tính giờ.
- Trả lời xong hiện ngay đáp án đúng + giải thích + nguồn + link ôn lại chương sách.
- Câu đúng +1 điểm, chuỗi đúng liên tiếp tính cho Huy hiệu Tâm; sai reset chuỗi về 0.

### Phòng thi
- Điền tên → đồng hồ đếm ngược → 10/20/30 câu ngẫu nhiên (đáp án đã trộn).
  Đang thi KHÔNG hiện đáp án; hết giờ tự nộp; xác nhận trước khi nộp.
- Kết quả: điểm, dấu đỏ 合格 (đỗ, ≥ 70%) hoặc 不合格 (trượt);
  đỗ nhận chứng nhận 合格証 (tên + cấp + ngày + dấu đỏ, in được);
  trượt gợi ý ôn lại chương sách tương ứng;
  xem lại từng câu với đáp án đúng + giải thích + nguồn + link tới chương sách.

### Danh hiệu (màn Hồ sơ hiện toàn bộ)
- **Huy hiệu Kiếm 剣** — cùng 1 huy hiệu, phân lv theo độ khó của đề đã đỗ:
  Lv1 = đỗ 1 đề Sơ cấp · Lv2 = đỗ 1 đề Trung cấp · Lv3 = đỗ 1 đề Cao cấp.
- **Huy hiệu Tâm 心** — chuỗi đúng liên tiếp ở Luyện tập: Lv1 = 10 · Lv2 = 20 · Lv3 = 30.
- **Huy hiệu Thăng cấp 審** — Lv1 = đỗ 3 cấp liên tiếp · Lv2 = đỗ 6 cấp ·
  Lv3 = đỗ cả 11 cấp (6 Kyu → 5 Dan).
- **Shogo** — Renshi 錬士 (cần 5 Dan + đỗ Cao cấp ≥ 90%);
  Kyoshi 教士 (cần Renshi + đỗ 3 đề Cao cấp liên tiếp ≥ 90%);
  Hanshi 範士 (cần Kyoshi + đỗ 5 đề Cao cấp liên tiếp ≥ 95%).
  Ghi rõ trong game: thi thật còn cần thâm niên + tiến cử của liên đoàn;
  game thay bằng chuỗi đề thi.

## Lưu ý trung thực (hiện ở màn chọn cấp)
1. Đề dan thật là **TỰ LUẬN**, game chuyển thành trắc nghiệm.
2. Cấp kyu hầu hết liên đoàn **không có thi viết** — phần kyu trong game là
   "dạng bài thi kyu".

## Các quyết định diễn giải (bank không nói rõ — ghi lại để Tiến/đội sau đọc)
- **Điểm KHÔNG bị trừ khi tiêu** — chỉ làm ngưỡng đăng ký thi dan.
- **Đề dan tuần**: 8 câu cấp dan đó + 2 câu cấp dưới.
- **Đề kyu**: toàn bộ câu cấp đó + lấp đủ từ các cấp dưới.
- **Luyện tập +1 điểm/câu đúng, CHỈ LẦN ĐẦU ĐÚNG** (Tiến chốt 07/12 22:47) — trả lời
  đúng lặp lại không cộng điểm. Luyện tập nhiều vẫn có thành tích: **huy hiệu Rèn Luyện 稽**
  theo tổng câu đúng luyện tập tích lũy (tính cả trả lời lặp): Lv1 **Mài Kiếm 磨剣** (10 câu),
  Lv2 **Rèn Thép 鍛錬** (50 câu), Lv3 **Bách Luyện 百錬** (100 câu).
- **Shogo streaks**: 2 bộ đếm riêng — `advStreak90` (chuỗi đề Cao cấp ≥ 90%) và
  `advStreak95` (chuỗi ≥ 95%); đề Cao cấp đỗ dưới ngưỡng hoặc trượt thì reset bộ đếm
  tương ứng về 0; đề Sơ/Trung không làm đứt chuỗi Cao cấp.
- **Trượt dan tuần**: ghi `danFail = {levelId, weekId}` (weekId = ngày Chủ nhật đó);
  cùng tuần không thi lại được cấp đó. Thi lại cấp dan đã đỗ cũng cần đúng kì
  Chủ nhật + đủ điểm.
- Link chương sách trong màn xem lại: `https://neito112.github.io/kendo-guide/` —
  sách chưa deploy nên link tạm thời chết; khi sách deploy thì có hiệu lực.

## File
- `index.html`, `style.css`, `quiz.js` — app.
- `questions.json` — 70 câu (parse từ bank bằng `/tmp/parse_bank.py`).
- `QUESTIONS-BANK.md` — ngân hàng câu hỏi + thể thức đầy đủ.
- `assets/` — art copy từ `~/workspace/kendo-fight-2d/art/` (chỉ đọc, không sửa gốc):
  nền võ đường anime + kiếm sĩ anime (chudan/trước/sau/giơ kiếm).

## Kiểm chứng
- Driver CDP `/tmp/quiz_test2.mjs` (Chrome headless, server `python3 -m http.server 8901`):
  **30/30 assert pass** — Q0 (70 câu) → Q1 (kyu 5 câu/5:00, luyện tập feedback + điểm,
  đề Sơ cấp) → Q2 (chứng nhận, lưu tiến độ, Hồ sơ, huy hiệu) → Q3 (đỗ/trượt kyu,
  đề độ khó, thi dan tuần với Date giả lập Chủ nhật 13/12/2026, chặn thi lại cùng tuần,
  Shogo Renshi/Kyoshi/Hanshi). Ảnh chụp: `/tmp/quiz-shots/10-*.png` … `18-*.png`.
- Bug đã sửa: `classList.add(' correct')` (token có khoảng trắng đầu) làm exception
  ngay lần render đầu sau khi trả lời ở Luyện tập → palette rỗng, feedback không hiện.
  Đã sửa thành token sạch; kiểm chứng bằng mắt ở `12-practice-feedback.png`.
