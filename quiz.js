/* KENDO QUIZ — Thi thăng cấp kendo như thật
   Vanilla JS, không dependency. Dữ liệu: questions.json (70 câu từ QUESTIONS-BANK.md).
   Đề thi thật là tự luận — game chuyển thành trắc nghiệm "chọn ý đúng nhất".
   Đáp án trong ngân hàng lệch về B (53/70) nên mỗi đề TRỘN THỨ TỰ đáp án khi bốc đề.
   Thể thức (QUESTIONS-BANK.md § "Độ khó + danh hiệu"):
   - KYU: thi bất cứ lúc nào; đề = toàn bộ câu cấp đó + câu các cấp dưới (6 Kyu: 5 câu/5 phút; từ 5 Kyu: 10 câu/10 phút); đỗ ≥70% mở cấp trên.
   - DAN: không thi trực tiếp — tích điểm (đỗ Sơ +10, Trung +20, Cao +30; câu đúng luyện tập +1) rồi thi định kì Chủ nhật hàng tuần (00:00–23:59 giờ địa phương); đề 10 câu, 15 phút, ≥70% đỗ; trượt đợi kì sau.
   - 3 độ khó: Sơ cấp 10 câu/10 phút (pool kyu), Trung cấp 20 câu/20 phút (pool kyu + 1–3 Dan), Cao cấp 30 câu/30 phút (pool 70 câu).
   - Danh hiệu: Huy hiệu Kiếm (theo độ khó cao nhất đã đỗ), Huy hiệu Tâm (chuỗi đúng liên tiếp luyện tập 10/20/30), Huy hiệu Thăng cấp (đỗ 3/6/11 cấp), Shogo Renshi/Kyoshi/Hanshi.
   - Điểm KHÔNG bị trừ khi tiêu (chỉ làm ngưỡng đăng ký thi dan). */
'use strict';

const GUIDE_URL = 'https://neito112.github.io/kendo-guide/'; // sách hướng dẫn kendo (đang làm — link có hiệu lực khi sách deploy)
const STORE_KEY = 'kendoQuiz.v1';
const PASS_PCT = 70; // đỗ từ 70%

const LEVELS = [
  { id: '6kyu', name: '6 Kyu', kanji: '六級', kind: 'kyu', minutes: 5, nq: 5 },
  { id: '5kyu', name: '5 Kyu', kanji: '五級', kind: 'kyu', minutes: 10, nq: 10 },
  { id: '4kyu', name: '4 Kyu', kanji: '四級', kind: 'kyu', minutes: 10, nq: 10 },
  { id: '3kyu', name: '3 Kyu', kanji: '三級', kind: 'kyu', minutes: 10, nq: 10 },
  { id: '2kyu', name: '2 Kyu', kanji: '二級', kind: 'kyu', minutes: 10, nq: 10 },
  { id: '1kyu', name: '1 Kyu', kanji: '一級', kind: 'kyu', minutes: 10, nq: 10 },
  { id: '1dan', name: '1 Dan', kanji: '初段', kind: 'dan', minutes: 15, nq: 10 },
  { id: '2dan', name: '2 Dan', kanji: '二段', kind: 'dan', minutes: 15, nq: 10 },
  { id: '3dan', name: '3 Dan', kanji: '三段', kind: 'dan', minutes: 15, nq: 10 },
  { id: '4dan', name: '4 Dan', kanji: '四段', kind: 'dan', minutes: 15, nq: 10 },
  { id: '5dan', name: '5 Dan', kanji: '五段', kind: 'dan', minutes: 15, nq: 10 },
];

const DIFFS = [
  { id: 'easy', name: 'Sơ cấp', kanji: '初級', n: 10, minutes: 10, points: 10, pool: 'Pool kyu (30 câu)' },
  { id: 'medium', name: 'Trung cấp', kanji: '中級', n: 20, minutes: 20, points: 20, pool: 'Pool kyu + 1–3 Dan (54 câu)' },
  { id: 'hard', name: 'Cao cấp', kanji: '上級', n: 30, minutes: 30, points: 30, pool: 'Pool toàn bộ (70 câu)' },
];

const DAN_POINTS = { '1dan': 100, '2dan': 200, '3dan': 350, '4dan': 500, '5dan': 700 };

let DATA = null;          // questions.json
let progress = loadProgress();
let session = null;       // phiên thi đang chạy
let lastResult = null;    // kết quả vừa nộp (để xem lại)
let homeTimer = null;     // đồng hồ đếm ngược kì thi dan tuần

/* ---------------- tiện ích ---------------- */
function $(id) { return document.getElementById(id); }
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function todayStr() {
  return new Date().toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
function fmtTime(s) {
  s = Math.max(0, s);
  const m = Math.floor(s / 60), r = s % 60;
  return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
}
function loadProgress() {
  const d = { lastName: '', passed: {}, points: 0,
    diffPass: { easy: 0, medium: 0, hard: 0 },
    advStreak90: 0, advStreak95: 0, shogo: {},
    shinStreak: 0, shinBest: 0, danFail: null,
    practiceAwarded: {}, practiceCorrect: 0 };
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    const p = Object.assign(d, raw);
    p.diffPass = Object.assign({ easy: 0, medium: 0, hard: 0 }, raw.diffPass || {});
    p.shogo = raw.shogo || {};
    return p;
  } catch (e) { return d; }
}
function saveProgress() { localStorage.setItem(STORE_KEY, JSON.stringify(progress)); }
function levelById(id) { return LEVELS.find(l => l.id === id); }
function diffById(id) { return DIFFS.find(d => d.id === id); }
function chapterOf(n) { return DATA.chapters.find(c => c.n === n); }
function chapterLink(n) { return GUIDE_URL + '#chuong-' + n; }
function sourceLabel(tag) {
  if (/^(CKF|AUSKF|Kaminarikan|BUSHIZO|Kendostar|RMKIF)/.test(tag)) return 'Đề thi viết thật — ' + tag;
  if (tag === 'cơ bản') return 'Kiến thức nền tảng — sách hướng dẫn kĩ thuật kendo';
  if (tag === 'POSES') return 'Tư thế chuẩn — refs/POSES-STUDY.md';
  if (tag === 'DESIGN') return 'Luật FIK — DESIGN.md';
  return 'Nguồn: ' + tag;
}
function passNeeded(n) { return Math.ceil(n * PASS_PCT / 100); }

/* ---------------- kì thi dan tuần (Chủ nhật, giờ địa phương) ---------------- */
function weekIdOf(date) {
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
}
function sundayStatus(now) {
  const d = now ? new Date(now) : new Date();
  if (d.getDay() === 0) {
    const end = new Date(d); end.setHours(23, 59, 59, 999);
    return { open: true, endsAt: end, weekId: weekIdOf(d) };
  }
  const daysTo = (7 - d.getDay()) % 7; // 1..6 ngày nữa tới Chủ nhật
  const next = new Date(d); next.setDate(d.getDate() + daysTo); next.setHours(0, 0, 0, 0);
  return { open: false, nextStart: next, weekId: weekIdOf(next) };
}
function countdownText(target) {
  let s = Math.max(0, Math.floor((target - new Date()) / 1000));
  const d = Math.floor(s / 86400); s -= d * 86400;
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60); s -= m * 60;
  return (d > 0 ? d + ' ngày ' : '') + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}
function danEligibility(levelId) {
  const i = LEVELS.findIndex(l => l.id === levelId);
  const prev = LEVELS[i - 1];
  if (!progress.passed[prev.id]) return { ok: false, reason: 'Cần đỗ ' + prev.name + ' trước' };
  const need = DAN_POINTS[levelId];
  if ((progress.points || 0) < need) return { ok: false, reason: 'Cần ' + need + ' điểm (đang có ' + (progress.points || 0) + ')' };
  const w = sundayStatus();
  if (!w.open) return { ok: false, reason: 'Kì thi dan mở Chủ nhật — còn ' + countdownText(w.nextStart) };
  if (progress.danFail && progress.danFail.levelId === levelId && progress.danFail.weekId === w.weekId)
    return { ok: false, reason: 'Đã trượt kì này — đợi Chủ nhật sau' };
  return { ok: true };
}
function isUnlockedKyu(levelId) {
  const i = LEVELS.findIndex(l => l.id === levelId);
  if (i === 0) return true;
  return !!progress.passed[LEVELS[i - 1].id];
}

/* ---------------- danh hiệu ---------------- */
function kenshiLevel() {
  if (progress.diffPass.hard > 0) return 3;
  if (progress.diffPass.medium > 0) return 2;
  if (progress.diffPass.easy > 0) return 1;
  return 0;
}
function shinLevel() {
  if (progress.shinBest >= 30) return 3;
  if (progress.shinBest >= 20) return 2;
  if (progress.shinBest >= 10) return 1;
  return 0;
}
function shinsaLevel() {
  const n = Object.keys(progress.passed).length;
  if (n >= 11) return 3;
  if (n >= 6) return 2;
  if (n >= 3) return 1;
  return 0;
}
function keikoLevel() {
  const n = progress.practiceCorrect || 0;
  if (n >= 100) return 3;
  if (n >= 50) return 2;
  if (n >= 10) return 1;
  return 0;
}
function checkShogo() {
  const awards = [];
  if (progress.passed['5dan'] && !progress.shogo.renshi && progress.advStreak90 >= 1) {
    progress.shogo.renshi = todayStr(); awards.push('Renshi 錬士');
  }
  if (progress.shogo.renshi && !progress.shogo.kyoshi && progress.advStreak90 >= 3) {
    progress.shogo.kyoshi = todayStr(); awards.push('Kyoshi 教士');
  }
  if (progress.shogo.kyoshi && !progress.shogo.hanshi && progress.advStreak95 >= 5) {
    progress.shogo.hanshi = todayStr(); awards.push('Hanshi 範士');
  }
  if (awards.length) saveProgress();
  return awards;
}

/* ---------------- pool đề ---------------- */
function lowerLevelIds(levelId) {
  const i = LEVELS.findIndex(l => l.id === levelId);
  return LEVELS.slice(0, i).map(l => l.id);
}
/* Đề thăng cấp KYU: toàn bộ câu của cấp đó + câu các cấp dưới (lấp đủ số câu). */
function kyuPool(levelId) {
  const lv = levelById(levelId);
  const own = shuffle(DATA.questions.filter(q => q.level === levelId));
  const below = shuffle(DATA.questions.filter(q => lowerLevelIds(levelId).includes(q.level)));
  return shuffle(own.concat(below.slice(0, Math.max(0, lv.nq - own.length)))).slice(0, lv.nq);
}
/* Đề thi dan tuần: 10 câu — 8 câu cấp dan đó + 2 câu cấp dưới. */
function danPool(levelId) {
  const own = shuffle(DATA.questions.filter(q => q.level === levelId));
  const below = shuffle(DATA.questions.filter(q => lowerLevelIds(levelId).includes(q.level)));
  return shuffle(own.concat(below.slice(0, 2))).slice(0, 10);
}
/* Đề theo độ khó. */
function diffPool(diffId) {
  if (diffId === 'easy') return shuffle(DATA.questions.filter(q => q.level.endsWith('kyu'))).slice(0, 10);
  if (diffId === 'medium') {
    const pool = DATA.questions.filter(q => q.level.endsWith('kyu') || ['1dan', '2dan', '3dan'].includes(q.level));
    return shuffle(pool).slice(0, 20);
  }
  return shuffle(DATA.questions).slice(0, 30);
}
function practicePool(chapterN) {
  return shuffle(DATA.questions.filter(q => q.chapter === chapterN)).slice(0, 10);
}
/* Trộn thứ tự đáp án của từng câu (giữ cờ đúng) */
function buildQuestions(rawList) {
  return rawList.map(q => ({
    src: q,
    opts: shuffle(q.options.map((text, i) => ({ text, correct: i === q.answer }))),
  }));
}

/* ---------------- màn hình ---------------- */
function show(id) {
  stopHomeCountdown();
  document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
  $(id).classList.remove('hidden');
  window.scrollTo(0, 0);
  if (id === 'screen-home') startHomeCountdown();
}
function stopHomeCountdown() { if (homeTimer) { clearInterval(homeTimer); homeTimer = null; } }
function startHomeCountdown() { stopHomeCountdown(); updateWeeklyBox(); homeTimer = setInterval(updateWeeklyBox, 1000); }

function updateWeeklyBox() {
  const box = $('weekly-box');
  if (!box) return;
  const w = sundayStatus();
  if (w.open) {
    box.className = 'weekly open';
    box.innerHTML = '<b>⛩ KÌ THI DAN TUẦN ĐANG MỞ</b> — hôm nay Chủ nhật, thi dan đến 23:59 giờ địa phương. Trượt thì đợi kì sau.';
  } else {
    box.className = 'weekly closed';
    box.innerHTML = '<b>⛩ Kì thi dan tuần sau mở sau: ' + countdownText(w.nextStart) + '</b> — Chủ nhật hàng tuần (00:00–23:59 giờ địa phương). Từ 1 Dan trở lên chỉ thi trong cửa sổ này; trượt đợi kì sau.';
  }
}

function updatePointsBadge() {
  const b = $('points-badge');
  if (b) b.textContent = '★ ' + (progress.points || 0) + ' điểm';
}
function renderHome() {
  updatePointsBadge();
  updateWeeklyBox();

  // Đề theo độ khó
  const dg = $('diff-grid');
  dg.innerHTML = '';
  DIFFS.forEach(df => {
    const n = progress.diffPass[df.id] || 0;
    const card = document.createElement('div');
    card.className = 'rank-card';
    card.innerHTML =
      '<div class="kanji">' + df.kanji + '</div>' +
      '<div class="name">Đề ' + df.name + '</div>' +
      '<div class="meta">' + df.n + ' câu · ' + df.minutes + ' phút · đỗ ≥ ' + PASS_PCT + '%</div>' +
      '<div class="meta">' + df.pool + '</div>' +
      '<div class="meta badge">Đỗ +' + df.points + ' điểm' + (n > 0 ? ' · đã đỗ ' + n + ' lần' : '') + '</div>';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn small';
    btn.textContent = 'Thi đề ' + df.name;
    btn.addEventListener('click', () => openIntro(null, null, df.id));
    card.appendChild(btn);
    dg.appendChild(card);
  });

  // Thang thăng cấp
  const lad = $('ladder');
  lad.innerHTML = '';
  LEVELS.forEach(lv => {
    const passed = progress.passed[lv.id];
    const isDan = lv.kind === 'dan';
    const open = isDan ? danEligibility(lv.id).ok : isUnlockedKyu(lv.id);
    const reason = isDan && !passed && !open ? danEligibility(lv.id).reason : null;
    const card = document.createElement('div');
    card.className = 'rank-card' + (isDan ? ' dan' : '') + (passed ? ' passed' : '') + (!open && !passed ? ' locked' : '');
    card.innerHTML =
      '<div class="kanji">' + lv.kanji + '</div>' +
      '<div class="name">' + lv.name + '</div>' +
      '<div class="meta">' + lv.minutes + ' phút · ' + lv.nq + ' câu · đỗ ≥ ' + PASS_PCT + '%</div>' +
      (passed
        ? '<div class="meta badge">合格 ' + passed.score + '/' + lv.nq + ' · ' + esc(passed.date) + '</div>'
        : (reason
          ? '<div class="meta">🔒 ' + esc(reason) + '</div>'
          : '<div class="meta">' + (isDan ? 'Kì thi Chủ nhật' : (open ? 'Thi bất cứ lúc nào' : '🔒 Đỗ ' + LEVELS[LEVELS.findIndex(l => l.id === lv.id) - 1].name + ' để mở')) + '</div>'));
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn small' + (passed ? ' ghost' : '');
    btn.textContent = passed ? 'Thi lại' : (open ? (isDan ? 'Thi dan tuần' : 'Thi ngay') : 'Đang khóa');
    btn.disabled = !open && !passed ? true : false;
    if (!open && !passed) btn.disabled = true;
    if (passed && isDan && !danEligibility(lv.id).ok) btn.disabled = true; // thi lại dan cũng cần đúng kì + đủ điểm
    btn.addEventListener('click', () => openIntro(lv.id));
    card.appendChild(btn);
    lad.appendChild(card);
  });

  // Luyện tập theo chương
  const cg = $('chapter-grid');
  cg.innerHTML = '';
  DATA.chapters.forEach(ch => {
    const n = DATA.questions.filter(q => q.chapter === ch.n).length;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chapter-card';
    b.innerHTML = '<div class="ch-n">CHƯƠNG ' + ch.n + '</div><div class="ch-t">' + esc(ch.title) + '</div><div class="ch-c">' + n + ' câu · không tính giờ · câu đúng +1 điểm (lần đầu)</div>';
    b.addEventListener('click', () => openIntro(null, ch.n));
    cg.appendChild(b);
  });
}

/* ---------------- hồ sơ ---------------- */
function renderProfile() {
  $('profile-points').textContent = (progress.points || 0) + ' điểm';
  // tiến tới ngưỡng dan tiếp theo
  const nextDan = LEVELS.find(l => l.kind === 'dan' && !progress.passed[l.id]);
  const prog = $('profile-next-dan');
  if (!nextDan) {
    prog.innerHTML = 'Đã đỗ cả 5 Dan — đỉnh thang cấp!';
  } else {
    const need = DAN_POINTS[nextDan.id];
    const have = progress.points || 0;
    const pct = Math.min(100, Math.round(have / need * 100));
    const prevOk = !!progress.passed[LEVELS[LEVELS.findIndex(l => l.id === nextDan.id) - 1].id];
    prog.innerHTML = 'Tới ' + nextDan.name + ': cần ' + need + ' điểm (đang có ' + have + ') — ' + (prevOk ? '' : 'cần đỗ ' + LEVELS[LEVELS.findIndex(l => l.id === nextDan.id) - 1].name + ' trước · ') +
      '<div class="progress-bar"><div style="width:' + pct + '%"></div></div>';
  }
  // cấp đã đỗ
  $('profile-ranks').innerHTML = LEVELS.map(lv => {
    const p = progress.passed[lv.id];
    return '<span class="chip' + (p ? ' got' : '') + '">' + lv.kanji + ' ' + lv.name + (p ? ' ✓' : '') + '</span>';
  }).join(' ');
  // huy hiệu
  const kl = kenshiLevel(), sl = shinLevel(), shl = shinsaLevel(), kkl = keikoLevel();
  $('profile-badges').innerHTML =
    badgeRow('Huy hiệu Kiếm 剣', kl, ['Chưa đỗ đề độ khó nào', 'Lv1 — đã đỗ đề Sơ cấp', 'Lv2 — đã đỗ đề Trung cấp', 'Lv3 — đã đỗ đề Cao cấp']) +
    badgeRow('Huy hiệu Tâm 心', sl, ['Chưa đạt — cần 10 câu đúng liên tiếp ở Luyện tập', 'Lv1 — 10 câu đúng liên tiếp (tốt nhất: ' + progress.shinBest + ')', 'Lv2 — 20 câu đúng liên tiếp (tốt nhất: ' + progress.shinBest + ')', 'Lv3 — 30 câu đúng liên tiếp (tốt nhất: ' + progress.shinBest + ')']) +
    badgeRow('Huy hiệu Thăng cấp 審', shl, ['Chưa đạt — cần đỗ 3 cấp', 'Lv1 — đã đỗ 3 cấp', 'Lv2 — đã đỗ 6 cấp', 'Lv3 — đã đỗ cả 11 cấp']) +
    badgeRow('Huy hiệu Rèn Luyện 稽', kkl, ['Chưa đạt — cần 10 câu đúng ở Luyện tập', 'Lv1 — Mài Kiếm 磨剣 · 10 câu đúng (đang có ' + (progress.practiceCorrect || 0) + ')', 'Lv2 — Rèn Thép 鍛錬 · 50 câu đúng (đang có ' + (progress.practiceCorrect || 0) + ')', 'Lv3 — Bách Luyện 百錬 · 100 câu đúng (đang có ' + (progress.practiceCorrect || 0) + ')']);
  // shogo
  const sg = progress.shogo;
  $('profile-shogo').innerHTML =
    shogoRow('Renshi 錬士', sg.renshi, 'Cần 5 Dan + đỗ 1 đề Cao cấp ≥90%') +
    shogoRow('Kyoshi 教士', sg.kyoshi, 'Cần Renshi + đỗ 3 đề Cao cấp liên tiếp ≥90%') +
    shogoRow('Hanshi 範士', sg.hanshi, 'Cần Kyoshi + đỗ 5 đề Cao cấp liên tiếp ≥95%') +
    '<p class="profile-note">Thi thật còn cần thâm niên + tiến cử của liên đoàn; game thay bằng chuỗi đề thi.</p>';
  // thống kê
  $('profile-stats').innerHTML =
    'Đề Sơ cấp đã đỗ: ' + (progress.diffPass.easy || 0) + ' · Trung cấp: ' + (progress.diffPass.medium || 0) + ' · Cao cấp: ' + (progress.diffPass.hard || 0) +
    '<br>Chuỗi đúng liên tiếp ở Luyện tập: hiện tại ' + (progress.shinStreak || 0) + ' · tốt nhất ' + (progress.shinBest || 0) +
    '<br>Chuỗi đề Cao cấp ≥90%: ' + (progress.advStreak90 || 0) + ' · ≥95%: ' + (progress.advStreak95 || 0) +
    '<br>Câu đúng ở Luyện tập (tích lũy, tính cả trả lời lặp): ' + (progress.practiceCorrect || 0);
}
function badgeRow(name, lv, texts) {
  return '<div class="badge-row"><b>' + name + '</b> — ' + (lv > 0 ? 'Lv' + lv + ' ✓' : 'chưa đạt') + '<br><span class="muted">' + texts[lv] + '</span></div>';
}
function shogoRow(name, date, cond) {
  return '<div class="badge-row"><b>' + name + '</b> — ' + (date ? 'đã đạt ' + esc(date) + ' ✓' : 'chưa đạt') + '<br><span class="muted">' + cond + '</span></div>';
}

/* ---------------- vào phòng thi ---------------- */
function openIntro(levelId, chapterN, diffId) {
  const mode = levelId ? (levelById(levelId).kind === 'dan' ? 'dan' : 'exam')
    : diffId ? 'diff' : 'practice';
  session = { mode, levelId: levelId || null, chapterN: chapterN || null, diffId: diffId || null, name: (progress.lastName || '') };
  let title, kind, rules;
  if (mode === 'exam' || mode === 'dan') {
    const lv = levelById(levelId);
    title = (mode === 'dan' ? 'Kì thi dan tuần — ' : 'Đề thi thăng cấp — ') + lv.name + ' ' + lv.kanji;
    kind = mode === 'dan' ? 'THI DAN TUẦN' : 'THI KYU';
    rules = mode === 'dan' ? [
      'Đề gồm 10 câu trắc nghiệm (8 câu cấp ' + lv.name + ' + 2 câu cấp dưới), chọn 1 đáp án đúng nhất.',
      'Thời gian: 15 phút — hết giờ tự động nộp bài.',
      'Đang thi KHÔNG hiện đáp án. Nộp xong mới chấm + xem lại từng câu.',
      'Đỗ từ 7/10 (70%) — nhận chứng nhận ' + lv.name + '. Trượt thì đợi kì thi Chủ nhật tuần sau.',
    ] : [
      'Đề gồm ' + lv.nq + ' câu trắc nghiệm, chọn 1 đáp án đúng nhất (câu của cấp ' + lv.name + ' luôn có mặt, còn lại là câu các cấp dưới).',
      'Thời gian: ' + lv.minutes + ' phút — hết giờ tự động nộp bài.',
      'Đang thi KHÔNG hiện đáp án. Nộp xong mới chấm + xem lại từng câu.',
      'Đỗ từ ' + passNeeded(lv.nq) + '/' + lv.nq + ' (' + PASS_PCT + '%) — mở cấp trên.',
    ];
  } else if (mode === 'diff') {
    const df = diffById(diffId);
    title = 'Đề ' + df.name + ' ' + df.kanji;
    kind = 'ĐỀ THEO ĐỘ KHÓ';
    rules = [
      'Đề gồm ' + df.n + ' câu trắc nghiệm (' + df.pool + '), chọn 1 đáp án đúng nhất.',
      'Thời gian: ' + df.minutes + ' phút — hết giờ tự động nộp bài.',
      'Đang thi KHÔNG hiện đáp án. Nộp xong mới chấm + xem lại từng câu.',
      'Đỗ từ ' + passNeeded(df.n) + '/' + df.n + ' (' + PASS_PCT + '%) — nhận +' + df.points + ' điểm tích lũy' + (diffId === 'hard' ? ' + tính vào chuỗi Shogo' : '') + '.',
    ];
  } else {
    title = 'Luyện tập — Chương ' + chapterN + ': ' + chapterOf(chapterN).title;
    kind = 'LUYỆN TẬP';
    rules = [
      'Không tính giờ — cứ từ từ.',
      'Trả lời xong 1 câu hiện ngay đáp án đúng + giải thích để ôn.',
      'Mỗi câu chỉ +1 điểm lần đầu trả lời đúng; trả lời đúng lặp lại không cộng điểm nhưng vẫn tính vào huy hiệu Rèn Luyện. Chuỗi đúng liên tiếp tính vào Huy hiệu Tâm. Trả lời sai không bị trừ điểm.',
      'Tối đa 10 câu mỗi lượt. Điểm luyện tập không tính vào thang cấp.',
    ];
  }
  $('intro-title').textContent = title;
  $('intro-kind').textContent = kind;
  $('intro-rules').innerHTML = rules.map(r => '<li>' + esc(r) + '</li>').join('');
  $('input-name').value = session.name;
  show('screen-intro');
}

function startExam() {
  const name = ($('input-name').value || '').trim() || 'Thí sinh';
  progress.lastName = name; saveProgress();
  let raw, minutes, title;
  if (session.mode === 'practice') {
    raw = practicePool(session.chapterN);
    minutes = null;
    title = 'Luyện tập — Chương ' + session.chapterN;
  } else if (session.mode === 'diff') {
    const df = diffById(session.diffId);
    raw = diffPool(session.diffId);
    minutes = df.minutes;
    title = 'Đề ' + df.name + ' ' + df.kanji;
  } else if (session.mode === 'dan') {
    const lv = levelById(session.levelId);
    raw = danPool(session.levelId);
    minutes = lv.minutes;
    title = 'Kì thi dan tuần — ' + lv.name + ' ' + lv.kanji;
  } else {
    const lv = levelById(session.levelId);
    raw = kyuPool(session.levelId);
    minutes = lv.minutes;
    title = 'Đề thi ' + lv.name + ' ' + lv.kanji;
  }
  session.questions = buildQuestions(raw);
  session.answers = new Array(session.questions.length).fill(null);
  session.idx = 0;
  session.name = name;
  session.startedAt = Date.now();
  session.timeLeft = minutes === null ? null : minutes * 60;
  session.timerId = null;
  session.submitted = false;
  session.practicePoints = 0;
  $('exam-title').textContent = title;
  $('exam-who').textContent = 'Thí sinh: ' + name;
  $('btn-submit').textContent = session.mode === 'practice' ? 'Kết thúc luyện tập' : 'Nộp bài';
  $('exam-timer').textContent = session.timeLeft === null ? '∞' : fmtTime(session.timeLeft);
  $('exam-timer').classList.remove('low');
  renderQuestion();
  show('screen-exam');
  if (session.timeLeft !== null) {
    session.timerId = setInterval(() => {
      session.timeLeft--;
      const t = $('exam-timer');
      t.textContent = fmtTime(Math.max(0, session.timeLeft));
      if (session.timeLeft <= 60) t.classList.add('low');
      if (session.timeLeft <= 0) {
        clearInterval(session.timerId);
        finishExam(true);
      }
    }, 1000);
  }
}

/* ---------------- làm bài ---------------- */
function renderQuestion() {
  const q = session.questions[session.idx];
  const total = session.questions.length;
  const modeLabel = session.mode === 'practice' ? ' · Luyện tập — không tính giờ'
    : session.mode === 'diff' ? ' · Đề ' + diffById(session.diffId).name
    : ' · ' + levelById(session.levelId).name;
  $('q-count').textContent = 'Câu ' + (session.idx + 1) + ' / ' + total + modeLabel;
  $('q-text').textContent = q.src.q;

  // palette
  const pal = $('palette');
  pal.innerHTML = '';
  session.questions.forEach((qq, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pal' + (session.answers[i] !== null ? ' answered' : '') + (i === session.idx ? ' current' : '');
    if (session.mode === 'practice' && session.answers[i] !== null) {
      b.classList.add(qq.opts[session.answers[i]].correct ? 'correct' : 'wrong');
    }
    b.textContent = i + 1;
    b.addEventListener('click', () => { session.idx = i; renderQuestion(); });
    pal.appendChild(b);
  });

  // options
  const box = $('options');
  box.innerHTML = '';
  const answered = session.answers[session.idx] !== null;
  q.opts.forEach((opt, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'opt' + (answered && session.answers[session.idx] === i ? ' selected' : '');
    if (session.mode === 'practice' && answered) {
      b.disabled = true;
      if (opt.correct) b.classList.add('right');
      else if (session.answers[session.idx] === i) b.classList.add('wrong');
    }
    b.innerHTML = '<span class="letter">' + 'ABCD'[i] + '</span><span>' + esc(opt.text) + '</span>';
    b.addEventListener('click', () => chooseOption(i));
    box.appendChild(b);
  });

  // feedback (chỉ luyện tập, sau khi trả lời)
  const fb = $('feedback');
  if (session.mode === 'practice' && answered) {
    const chosen = q.opts[session.answers[session.idx]];
    fb.classList.remove('hidden', 'bad');
    if (!chosen.correct) fb.classList.add('bad');
    const awarded = session.pointAwardedIdx && session.pointAwardedIdx[session.idx];
    fb.innerHTML = '<b>' + (chosen.correct ? (awarded ? 'Đúng rồi! +1 điểm.' : 'Đúng rồi! Câu này đã tính điểm rồi — vẫn cộng vào huy hiệu Rèn Luyện.') : 'Sai rồi — đáp án đúng là ' + 'ABCD'[q.opts.findIndex(o => o.correct)] + '.') + '</b><br>' +
      esc(q.src.explain) +
      '<div class="src">Nguồn: ' + esc(sourceLabel(q.src.source)) + ' · Ôn lại: <a href="' + chapterLink(q.src.chapter) + '" target="_blank" rel="noopener">Chương ' + q.src.chapter + ' — ' + esc(chapterOf(q.src.chapter).title) + '</a></div>';
  } else {
    fb.classList.add('hidden');
  }

  $('btn-prev').disabled = session.idx === 0;
  $('btn-next').disabled = session.idx === total - 1;
  $('btn-next').textContent = session.idx === total - 1 ? 'Câu cuối' : 'Câu sau →';
}

function chooseOption(i) {
  if (session.submitted) return;
  if (session.mode === 'practice' && session.answers[session.idx] !== null) return;
  session.answers[session.idx] = i;
  if (session.mode === 'practice') {
    const q = session.questions[session.idx];
    const correct = q.opts[i].correct;
    if (correct) {
      progress.practiceCorrect = (progress.practiceCorrect || 0) + 1;
      if (!progress.practiceAwarded[q.src.id]) {
        progress.practiceAwarded[q.src.id] = true;
        progress.points = (progress.points || 0) + 1;
        session.practicePoints = (session.practicePoints || 0) + 1;
        session.pointAwardedIdx = session.pointAwardedIdx || {};
        session.pointAwardedIdx[session.idx] = true;
      }
      progress.shinStreak = (progress.shinStreak || 0) + 1;
      progress.shinBest = Math.max(progress.shinBest || 0, progress.shinStreak);
    } else {
      progress.shinStreak = 0;
    }
    saveProgress();
    updatePointsBadge();
  }
  renderQuestion();
}

function askSubmit() {
  const total = session.questions.length;
  const unanswered = session.answers.filter(a => a === null).length;
  $('modal-text').textContent = unanswered > 0
    ? 'Còn ' + unanswered + ' câu chưa trả lời. Nộp bài luôn hay thi tiếp?'
    : 'Đã trả lời đủ ' + total + ' câu. Nộp bài để chấm điểm?';
  $('modal').classList.remove('hidden');
}

function finishExam(auto) {
  if (session.submitted) return;
  session.submitted = true;
  if (session.timerId) clearInterval(session.timerId);
  const qs = session.questions;
  const details = qs.map((q, i) => {
    const chosen = session.answers[i];
    const correctOpt = q.opts.find(o => o.correct);
    return { q: q.src, chosen, correct: chosen !== null && q.opts[chosen].correct,
      chosenText: chosen !== null ? q.opts[chosen].text : null,
      correctLetter: 'ABCD'[q.opts.indexOf(correctOpt)], correctText: correctOpt.text };
  });
  const score = details.filter(d => d.correct).length;
  const usedSec = Math.round((Date.now() - session.startedAt) / 1000);
  const awards = [];
  const mode = session.mode;

  if (mode === 'exam' || mode === 'dan') {
    const lv = levelById(session.levelId);
    const passed = score >= passNeeded(qs.length);
    if (passed) {
      progress.passed[lv.id] = { name: session.name, score, date: todayStr() };
      awards.push('Đỗ ' + lv.name + ' — nhận chứng nhận ' + lv.name);
    } else if (mode === 'dan') {
      const w = sundayStatus();
      progress.danFail = { levelId: lv.id, weekId: w.weekId };
      awards.push('Trượt kì thi dan tuần này — đợi Chủ nhật sau mới thi lại được.');
    }
    saveProgress();
  } else if (mode === 'diff') {
    const df = diffById(session.diffId);
    const passed = score >= passNeeded(qs.length);
    if (passed) {
      progress.points = (progress.points || 0) + df.points;
      progress.diffPass[df.id] = (progress.diffPass[df.id] || 0) + 1;
      awards.push('Đỗ đề ' + df.name + ' — +' + df.points + ' điểm (tổng ' + progress.points + ' điểm)');
      const pct = Math.round(score / qs.length * 100);
      if (session.diffId === 'hard') {
        progress.advStreak90 = pct >= 90 ? (progress.advStreak90 || 0) + 1 : 0;
        progress.advStreak95 = pct >= 95 ? (progress.advStreak95 || 0) + 1 : 0;
      }
      saveProgress();
      checkShogo().forEach(t => awards.push('Danh hiệu mới: ' + t + '!'));
    } else {
      if (session.diffId === 'hard') { progress.advStreak90 = 0; progress.advStreak95 = 0; saveProgress(); }
    }
  } else if (mode === 'practice') {
    // điểm + chuỗi đã cộng ngay lúc trả lời từng câu
    awards.push('Luyện tập xong — +' + (session.practicePoints || 0) + ' điểm (tổng ' + (progress.points || 0) + ' điểm). Chuỗi đúng liên tiếp: ' + (progress.shinStreak || 0) + ' (tốt nhất: ' + (progress.shinBest || 0) + ').');
  }
  if (mode === 'exam' || mode === 'dan') checkShogo().forEach(t => awards.push('Danh hiệu mới: ' + t + '!'));

  lastResult = { session: { mode, levelId: session.levelId, chapterN: session.chapterN, diffId: session.diffId, name: session.name }, details, score, usedSec, awards };
  renderResult(auto);
}

/* ---------------- kết quả ---------------- */
function renderResult(auto) {
  updatePointsBadge();
  const r = lastResult;
  const mode = r.session.mode;
  const total = r.details.length;
  const need = passNeeded(total);
  const passed = mode === 'practice' ? null : r.score >= need;
  const stamp = $('result-stamp');
  if (mode === 'practice') {
    stamp.textContent = '練習';
    stamp.classList.add('fail');
  } else {
    stamp.textContent = passed ? '合格' : '不合格';
    stamp.classList.toggle('fail', !passed);
  }
  $('result-score').textContent = r.score + '/' + total + ' · ' + Math.round(r.score / total * 100) + '%';
  const label = mode === 'practice' ? 'Luyện tập — Chương ' + r.session.chapterN
    : mode === 'diff' ? 'Đề ' + diffById(r.session.diffId).name
    : (mode === 'dan' ? 'Kì thi dan tuần — ' : 'Đề thi ') + levelById(r.session.levelId).name + ' ' + levelById(r.session.levelId).kanji;
  $('result-sub').textContent = label + ' · Thí sinh: ' + r.session.name + ' · Thời gian làm bài: ' + fmtTime(r.usedSec) + (auto ? ' (hết giờ, tự động nộp)' : '');
  const msg = $('result-msg');
  const certWrap = $('cert-wrap');
  certWrap.innerHTML = '';
  if (mode === 'practice') {
    msg.textContent = 'Luyện tập xong. Xem lại từng câu bên dưới để nhớ lâu hơn — câu nào sai thì mở chương sách tương ứng mà ôn.';
  } else if (passed) {
    const lv = (mode === 'exam' || mode === 'dan') ? levelById(r.session.levelId) : null;
    if (lv) {
      msg.textContent = 'Đỗ rồi! ' + (mode === 'dan' ? 'Cấp ' + lv.name + ' đã đạt trong kì thi tuần. ' : 'Cấp ' + lv.name + ' đã mở đường lên cấp tiếp theo. ') + 'Chứng nhận bên dưới — bấm in để lưu lại.';
      const cert = document.createElement('div');
      cert.className = 'cert';
      cert.id = 'cert-print';
      cert.innerHTML =
        '<h3>合格証</h3><div class="cert-sub">CHỨNG NHẬN ĐẬU KỲ THI THĂNG CẤP KENDO</div>' +
        '<div class="cert-body">Chứng nhận<br><b>' + esc(r.session.name) + '</b><br>đã đỗ kỳ thi thăng cấp<br><b>' + lv.name + ' ' + lv.kanji + '</b><br>trong game trắc nghiệm Kendo<br>đạt ' + r.score + '/' + total + ' câu</div>' +
        '<div class="cert-date">Ngày ' + todayStr() + ' · Kendo Quiz — thi như thật</div>' +
        '<div class="cert-seal">合格</div>';
      certWrap.appendChild(cert);
      const printBtn = document.createElement('button');
      printBtn.type = 'button';
      printBtn.className = 'btn small';
      printBtn.style.marginTop = '12px';
      printBtn.textContent = 'In chứng nhận';
      printBtn.addEventListener('click', () => window.print());
      certWrap.appendChild(printBtn);
      const next = LEVELS[LEVELS.findIndex(l => l.id === lv.id) + 1];
      if (next && next.kind === 'kyu') {
        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'btn small red';
        nextBtn.style.marginTop = '12px';
        nextBtn.style.marginLeft = '8px';
        nextBtn.textContent = 'Thi tiếp ' + next.name + ' →';
        nextBtn.addEventListener('click', () => openIntro(next.id));
        certWrap.appendChild(nextBtn);
      }
    } else {
      msg.textContent = 'Đỗ đề ' + diffById(r.session.diffId).name + ' rồi!';
    }
  } else {
    if (mode === 'dan') {
      msg.textContent = 'Chưa đỗ kì thi dan tuần — cần từ ' + need + '/' + total + '. Trượt kì này thì đợi Chủ nhật tuần sau mới thi lại được.';
    } else if (mode === 'diff') {
      msg.textContent = 'Chưa đỗ đề ' + diffById(r.session.diffId).name + ' — cần từ ' + need + '/' + total + '. Ôn lại rồi thi lại, không mất điểm.';
    } else {
      msg.textContent = 'Chưa đỗ — cần từ ' + need + '/' + total + '. Đừng nản: xem lại từng câu, ôn đúng chương rồi thi lại. Cần ôn lại:';
    }
    const wrongChapters = [...new Set(r.details.filter(d => !d.correct).map(d => d.q.chapter))].sort((a, b) => a - b);
    const chips = document.createElement('div');
    chips.className = 'review-chips';
    wrongChapters.forEach(n => {
      const a = document.createElement('a');
      a.className = 'chip';
      a.href = chapterLink(n);
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = 'Chương ' + n + ' — ' + chapterOf(n).title;
      chips.appendChild(a);
    });
    msg.appendChild(chips);
  }
  if (r.awards && r.awards.length) {
    const aw = document.createElement('div');
    aw.className = 'awards';
    aw.innerHTML = r.awards.map(a => '<div>★ ' + esc(a) + '</div>').join('');
    msg.appendChild(aw);
  }
  $('btn-retry').textContent = mode === 'exam' || mode === 'dan' ? 'Thi lại cấp này'
    : mode === 'diff' ? 'Thi lại đề này' : 'Luyện lại chương này';
  show('screen-result');
}

/* ---------------- xem lại ---------------- */
function renderReview() {
  const r = lastResult;
  $('review-title').textContent = 'Xem lại từng câu — ' + (r.session.mode === 'exam' || r.session.mode === 'dan'
    ? 'Đề thi ' + levelById(r.session.levelId).name
    : r.session.mode === 'diff' ? 'Đề ' + diffById(r.session.diffId).name
    : 'Luyện tập Chương ' + r.session.chapterN);
  const list = $('review-list');
  list.innerHTML = '';
  r.details.forEach((d, i) => {
    const q = d.q;
    const div = document.createElement('div');
    div.className = 'review-q';
    let html = '<h4>Câu ' + (i + 1) + '. ' + esc(q.q) + '</h4>';
    html += '<div class="ans">Đáp án đúng: <span class="ok">' + d.correctLetter + ') ' + esc(d.correctText) + '</span></div>';
    if (d.chosen === null) {
      html += '<div class="ans">Bạn chưa trả lời câu này.</div>';
    } else if (d.correct) {
      html += '<div class="ans">Bạn chọn: <span class="ok">' + 'ABCD'[d.chosen] + ') ' + esc(d.chosenText) + ' — đúng.</span></div>';
    } else {
      html += '<div class="ans">Bạn chọn: <span class="no">' + 'ABCD'[d.chosen] + ') ' + esc(d.chosenText) + ' — sai.</span></div>';
    }
    html += '<div class="explain">' + esc(q.explain) + '</div>';
    html += '<div class="src">Nguồn: ' + esc(sourceLabel(q.source)) + ' · Ôn lại: <a href="' + chapterLink(q.chapter) + '" target="_blank" rel="noopener">Chương ' + q.chapter + ' — ' + esc(chapterOf(q.chapter).title) + '</a></div>';
    div.innerHTML = html;
    list.appendChild(div);
  });
  show('screen-review');
}

/* ---------------- khởi động ---------------- */
function init() {
  fetch('questions.json')
    .then(res => { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); })
    .then(data => {
      DATA = data;
      renderHome();
      show('screen-home');
    })
    .catch(err => {
      document.querySelector('.wrap').insertAdjacentHTML('beforeend',
        '<p style="color:#c0392b;font-weight:700">Không tải được questions.json (' + esc(err.message) + '). Mở bằng máy chủ web (vd: python3 -m http.server) thay vì mở file trực tiếp.</p>');
    });

  $('btn-home-top').addEventListener('click', () => { renderHome(); show('screen-home'); });
  $('btn-profile-top').addEventListener('click', () => { renderProfile(); show('screen-profile'); });
  $('btn-profile-home').addEventListener('click', () => { renderHome(); show('screen-home'); });
  $('btn-start-exam').addEventListener('click', startExam);
  $('btn-intro-back').addEventListener('click', () => { renderHome(); show('screen-home'); });
  $('btn-prev').addEventListener('click', () => { if (session.idx > 0) { session.idx--; renderQuestion(); } });
  $('btn-next').addEventListener('click', () => { if (session.idx < session.questions.length - 1) { session.idx++; renderQuestion(); } });
  $('btn-submit').addEventListener('click', askSubmit);
  $('modal-cancel').addEventListener('click', () => $('modal').classList.add('hidden'));
  $('modal-ok').addEventListener('click', () => { $('modal').classList.add('hidden'); finishExam(false); });
  $('btn-review').addEventListener('click', renderReview);
  $('btn-retry').addEventListener('click', () => {
    const m = lastResult.session.mode;
    if (m === 'exam' || m === 'dan') openIntro(lastResult.session.levelId);
    else if (m === 'diff') openIntro(null, null, lastResult.session.diffId);
    else openIntro(null, lastResult.session.chapterN);
  });
  $('btn-result-home').addEventListener('click', () => { renderHome(); show('screen-home'); });
  $('btn-review-back').addEventListener('click', () => show('screen-result'));
  $('btn-review-home').addEventListener('click', () => { renderHome(); show('screen-home'); });

  document.addEventListener('keydown', e => {
    if (!session || session.submitted) return;
    if ($('screen-exam').classList.contains('hidden')) return;
    if (e.target.tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    const map = { a: 0, b: 1, c: 2, d: 3, 1: 0, 2: 1, 3: 2, 4: 3 };
    if (k in map) chooseOption(map[k]);
    else if (k === 'arrowleft' && session.idx > 0) { session.idx--; renderQuestion(); }
    else if (k === 'arrowright' && session.idx < session.questions.length - 1) { session.idx++; renderQuestion(); }
  });
}

/* Handle chỉ đọc phục vụ kiểm thử tự động (không ảnh hưởng game). */
window.__kendoQuiz = {
  get session() { return session; },
  get progress() { return progress; },
  get data() { return DATA; },
  sundayStatus, danEligibility, kenshiLevel, shinLevel, shinsaLevel,
};

init();
