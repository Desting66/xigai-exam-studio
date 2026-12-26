/* 习概研习室 · 离线交互层 */
(function () {
  "use strict";

  var C = window.XG_CONFIG;
  var E = window.XG_ENGINE;
  var SELF_BANK = (window.XG_QUESTIONS || []).slice();
  var COURSE_BANK = (window.XG_COURSE_QUESTIONS || []).slice();
  var BANK = SELF_BANK.concat(COURSE_BANK);
  var NOTES = (window.XG_KNOWLEDGE || []).slice();
  var mainEl = document.getElementById("main-content");
  var toastEl = document.getElementById("toast-root");
  var modalEl = document.getElementById("modal-root");

  if (!C || !E || !BANK.length) {
    mainEl.innerHTML = '<div class="page"><div class="empty-state"><h1>题库数据未能加载</h1><p>请确认 data 文件夹与 index.html 位于同一目录。</p></div></div>';
    return;
  }

  var QBYID = {};
  BANK.forEach(function (q) { QBYID[q.id] = q; });
  var NOTE_BY_ID = {};
  NOTES.forEach(function (n) { NOTE_BY_ID[n.id] = n; });
  var CHAPTERS = {};
  C.blueprint.forEach(function (r) { CHAPTERS[r.id] = r; });
  var TYPE_BY_ID = {};
  C.paper.types.forEach(function (t) { TYPE_BY_ID[t.id] = t; });
  var TYPE_ORDER = ["single", "multi", "judge"];
  var TYPE_LETTER = { single: "单", multi: "多", judge: "判" };
  var MAX_WEIGHT = Math.max.apply(null, C.blueprint.map(function (r) { return r.weight; }));
  var BANK_LABELS = { course: "课程原题库", self: "精讲巩固题库", mixed: "混合题库" };
  function normalizeBankMode(mode) {
    if (mode === "self" || !COURSE_BANK.length) return SELF_BANK.length ? "self" : "course";
    if (mode === "mixed") return "mixed";
    return "course";
  }
  function activeBank() {
    var mode = normalizeBankMode(saved.preferences.bankMode);
    if (mode === "self") return SELF_BANK;
    if (mode === "mixed") return BANK;
    return COURSE_BANK;
  }
  function bankSwitchHTML(theme) {
    if (!COURSE_BANK.length) return "";
    var mode = normalizeBankMode(saved.preferences.bankMode);
    return '<div class="bank-switch ' + (theme || "") + '" role="group" aria-label="抽题来源"><span class="bank-switch-label">抽题来源</span>' +
      '<button type="button" data-action="set-bank" data-bank="course" class="' + (mode === "course" ? "active" : "") + '">课程原题库 <b>' + COURSE_BANK.length + '</b></button>' +
      '<button type="button" data-action="set-bank" data-bank="self" class="' + (mode === "self" ? "active" : "") + '">精讲巩固题库 <b>' + SELF_BANK.length + '</b></button>' +
      '<button type="button" data-action="set-bank" data-bank="mixed" class="' + (mode === "mixed" ? "active" : "") + '">混合刷题 <b>' + BANK.length + '</b></button></div>';
  }

  /* ------------------------------ 基础工具 ------------------------------ */

  var ICON_PATHS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 5.5v16"/><path d="M8 7h8M8 11h6"/>',
    pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-8M2 20h20"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    flag: '<path d="M5 21V4M5 5h12l-2 4 2 4H5"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 6.7"/><path d="M20 4v7h-7"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13"/>',
    download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16"/>',
    chevronLeft: '<path d="m15 5-7 7 7 7"/>',
    chevronRight: '<path d="m9 5 7 7-7 7"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    spark: '<path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    alert: '<path d="M12 3 2.5 20h19z"/><path d="M12 9v5M12 17.5v.1"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4M12 13v4M8 21h8M9 17h6"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>'
  };

  function icon(name, cls) {
    return '<svg class="icon ' + (cls || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON_PATHS[name] || ICON_PATHS.spark) + "</svg>";
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function pct(part, total) { return total ? Math.round(part / total * 100) : 0; }
  function pad(n) { return n < 10 ? "0" + n : String(n); }
  function hasAnswer(arr) { return Array.isArray(arr) && arr.length > 0; }
  function formatDuration(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    return h ? h + "小时" + pad(m) + "分" : m + "分" + pad(s) + "秒";
  }
  function shortDate(ts) {
    var d = new Date(ts);
    return (d.getMonth() + 1) + "月" + d.getDate() + "日";
  }
  function fullDate(ts) {
    var d = new Date(ts);
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }
  function chapterLabel(id) { return CHAPTERS[id] ? CHAPTERS[id].label : id; }
  function typeBadge(type) { return '<span class="tag tag-' + type + '">' + TYPE_BY_ID[type].short + '</span>'; }

  function answerLabel(q, indices) {
    if (!indices || !indices.length) return "未作答";
    if (q.type === "judge") return indices[0] === 0 ? "正确" : "错误";
    return indices.map(function (i) { return String.fromCharCode(65 + i); }).join("、");
  }

  /* ------------------------------ 本地存储 ------------------------------ */

  function freshState() {
    return { version: C.version, history: [], wrongBook: {}, questionStats: {}, activeExam: null, preferences: { bankMode: COURSE_BANK.length ? "course" : "self" } };
  }

  function loadState() {
    var base = freshState();
    try {
      var raw = localStorage.getItem(C.storageKey);
      if (!raw) return base;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return base;
      base.history = Array.isArray(parsed.history) ? parsed.history : [];
      base.wrongBook = parsed.wrongBook && typeof parsed.wrongBook === "object" ? parsed.wrongBook : {};
      base.questionStats = parsed.questionStats && typeof parsed.questionStats === "object" ? parsed.questionStats : {};
      base.activeExam = parsed.activeExam || null;
      base.preferences = { bankMode: normalizeBankMode(parsed.preferences && parsed.preferences.bankMode) };
      return base;
    } catch (err) {
      return base;
    }
  }

  var saved = loadState();
  saved.preferences.bankMode = normalizeBankMode(saved.preferences.bankMode);
  var storageOK = true;

  function persist() {
    try {
      localStorage.setItem(C.storageKey, JSON.stringify(saved));
      return true;
    } catch (err) {
      storageOK = false;
      return false;
    }
  }

  function activeWrongCount() { return Object.keys(saved.wrongBook).length; }

  function recordOutcome(qid, correct, selected, mode) {
    var when = Date.now();
    var st = saved.questionStats[qid] || { attempts: 0, correct: 0, wrong: 0 };
    st.attempts += 1;
    if (correct) st.correct += 1; else st.wrong += 1;
    st.lastAnsweredAt = when;
    saved.questionStats[qid] = st;
    var wb = saved.wrongBook[qid];
    if (correct) {
      if (wb) {
        wb.correctStreak = (wb.correctStreak || 0) + 1;
        wb.lastCorrectAt = when;
      }
    } else {
      saved.wrongBook[qid] = {
        wrongCount: (wb && wb.wrongCount ? wb.wrongCount : 0) + 1,
        lastWrongAt: when,
        lastSelected: E.normalizeAnswer(selected),
        lastMode: mode || "practice",
        correctStreak: 0
      };
    }
    return when;
  }

  /* ------------------------------ 全局界面状态 ------------------------------ */

  var ui = {
    view: "home",
    handbookChapter: "intro",
    practice: null,
    practiceSetup: { chapter: "all", type: "all", count: "20" },
    wrongFilter: { chapter: "all", type: "all" },
    resultExam: null,
    resultFilter: "mistakes",
    modal: null
  };
  var toastTimer = null;

  function toast(message) {
    if (!toastEl) return;
    toastEl.innerHTML = icon("check") + "<span>" + esc(message) + "</span>";
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2600);
  }

  function openModal(opts) {
    ui.modal = opts;
    renderModal();
  }
  function closeModal() {
    ui.modal = null;
    renderModal();
  }

  function renderModal() {
    if (!modalEl) return;
    if (!ui.modal) {
      modalEl.innerHTML = "";
      document.body.classList.remove("modal-open");
      return;
    }
    var m = ui.modal;
    document.body.classList.add("modal-open");
    modalEl.innerHTML =
      '<div class="modal-backdrop" data-action="modal-backdrop">' +
        '<div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
          '<button class="modal-x" type="button" data-action="modal-cancel" aria-label="关闭弹窗">' + icon("close") + '</button>' +
          '<span class="modal-symbol ' + (m.danger ? "danger" : "") + '">' + icon(m.danger ? "alert" : "spark") + '</span>' +
          '<h3 id="modal-title">' + esc(m.title) + '</h3>' +
          '<div class="modal-text">' + m.body + '</div>' +
          '<div class="modal-actions">' +
            '<button class="btn btn-ghost" type="button" data-action="modal-cancel">' + esc(m.cancelLabel || "再想想") + '</button>' +
            '<button class="btn ' + (m.danger ? "btn-danger" : "btn-primary") + ' modal-confirm" type="button" data-action="modal-confirm">' + esc(m.confirmLabel || "确定") + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    var btn = modalEl.querySelector(".modal-confirm");
    if (btn) btn.focus();
  }

  /* ------------------------------ 首页 ------------------------------ */

  function renderHome() {
    var wrong = activeWrongCount();
    var active = saved.activeExam;
    var last = saved.history[0];
    var activeOpen = active && !active.submitted;
    var answered = activeOpen ? active.questionIds.filter(function (id) { return hasAnswer(active.answers[id]); }).length : 0;
    var primary = activeOpen
      ? '<button class="btn btn-gold btn-lg" type="button" data-action="resume-exam">' + icon("pencil") + '继续模拟考试<span class="btn-note">已答 ' + answered + '/' + C.paper.totalQuestions + '</span>' + icon("arrowRight") + '</button>'
      : '<button class="btn btn-gold btn-lg" type="button" data-action="start-exam">' + icon("spark") + '开始随机组卷' + icon("arrowRight") + '</button>';
    var secondary = activeOpen
      ? '<button class="btn btn-hero-ghost btn-lg" type="button" data-action="new-exam">' + icon("refresh") + '放弃并重新组卷</button>'
      : (last
        ? '<button class="btn btn-hero-ghost btn-lg" type="button" data-action="review-last">' + icon("chart") + '查看上次解析</button>'
        : '<button class="btn btn-hero-ghost btn-lg" type="button" data-nav="handbook">' + icon("book") + '先看知识手册</button>');

    var typeCards = C.paper.types.map(function (t, i) {
      return '<article class="type-card type-' + t.id + '">' +
        '<div class="type-top"><span class="type-index">0' + (i + 1) + '</span><span class="type-round">' + TYPE_LETTER[t.id] + '</span></div>' +
        '<h3>' + esc(t.name) + '</h3><p>' + esc(t.rule) + '</p>' +
        '<div class="type-meter"><span style="width:' + pct(t.score, C.paper.totalScore) + '%"></span></div>' +
        '<div class="type-foot"><strong>' + t.count + '<small>题</small></strong><span>每题 ' + t.perScore + ' 分 · 共 ' + t.score + ' 分</span></div>' +
      '</article>';
    }).join("");

    var rows = C.blueprint.map(function (row, i) {
      var chips = [["s", "single", "单选", row.s], ["m", "multi", "多选", row.m], ["j", "judge", "判断", row.j]].map(function (x) {
        return '<span class="bp-chip chip-' + x[1] + (x[3] === 0 ? " is-zero" : "") + '">' + x[2] + ' <b>' + x[3] + '</b></span>';
      }).join("");
      return '<div class="bp-row">' +
        '<div class="bp-chapter"><span class="bp-no">' + pad(i + 1) + '</span><div><strong>' + esc(row.label) + '</strong><small>' + esc(row.title) + '</small></div></div>' +
        '<div class="bp-weight"><div class="bp-bar"><span style="width:' + (row.weight / MAX_WEIGHT * 100) + '%"></span></div><b>' + row.weight + '%</b></div>' +
        '<div class="bp-chips" aria-label="单选' + row.s + '题，多选' + row.m + '题，判断' + row.j + '题">' + chips + '</div>' +
      '</div>';
    }).join("");

    var activeNotice = activeOpen
      ? '<div class="resume-strip"><span class="resume-pulse"></span><div class="resume-copy"><strong>上一场模拟考试尚未交卷</strong><span>' + fullDate(active.startedAt) + ' 开始 · 已答 ' + answered + ' 题 · 进度已保存在本机</span></div><button class="btn btn-outline btn-sm" type="button" data-action="resume-exam">继续作答 ' + icon("arrowRight") + '</button></div>'
      : (last
        ? '<div class="resume-strip result-strip"><span class="resume-pulse"></span><div class="resume-copy"><strong>上次模考 ' + last.result.score + ' 分</strong><span>' + fullDate(last.submittedAt) + ' · 答对 ' + last.result.correctCount + '/' + last.result.totalQuestions + ' 题</span></div><button class="btn btn-outline btn-sm" type="button" data-action="review-last">查看逐题解析 ' + icon("arrowRight") + '</button></div>'
        : "");

    return '<div class="view page home-view">' +
      '<section class="home-hero">' +
        '<div class="hero-copy">' +
          '<div class="eyebrow-light"><span></span>2023年版 · 马克思主义理论研究和建设工程重点教材</div>' +
          '<h1 class="hero-title">把书读薄，<br><em>把题做透。</em></h1>' +
          '<p class="hero-lead">《习近平新时代中国特色社会主义思想概论》智能刷题站。严格按课程抽题策略随机组卷，把每一次练习都变成一次清晰的诊断。</p>' +
          bankSwitchHTML("bank-switch-dark") +
          '<div class="hero-actions">' + primary + secondary + '</div>' +
          '<div class="hero-proof"><span>' + icon("check") + '严格按章节权重抽题</span><span>' + icon("check") + '自动评分与逐题回看</span><span>' + icon("check") + '错题自动归档</span></div>' +
        '</div>' +
        '<div class="hero-art" aria-hidden="true">' +
          '<div class="orbit orbit-a"></div><div class="orbit orbit-b"></div><div class="orbit orbit-c"></div>' +
          '<div class="exam-ticket">' +
            '<div class="ticket-head"><span>模拟考试 · 随机组卷</span><span class="ticket-version">2023</span></div>' +
            '<div class="ticket-main"><div class="score-ring" style="--p:100"><div><strong>100</strong><span>满分</span></div></div><div class="ticket-caption"><span>考试蓝图</span><strong>完全对齐</strong><small>65 题 · 100 分</small></div></div>' +
            '<div class="ticket-rows">' +
              '<div><span class="t-dot d-single"></span><span>单项选择</span><b>25 × 2</b></div>' +
              '<div><span class="t-dot d-multi"></span><span>多项选择</span><b>5 × 3</b></div>' +
              '<div><span class="t-dot d-judge"></span><span>判断题</span><b>35 × 1</b></div>' +
            '</div>' +
            '<div class="ticket-foot"><span>每次从题库随机抽题</span><span>XG · 2023</span></div>' +
          '</div>' +
          '<div class="hero-stamp">随机<br>组卷</div>' +
          '<span class="float-glyph glyph-a">学</span><span class="float-glyph glyph-b">思</span>' +
        '</div>' +
      '</section>' +
      activeNotice +
      '<section class="quick-stats" aria-label="学习数据概览">' +
        '<div class="stat-card"><span class="stat-icon i-red">' + icon("layers") + '</span><div><span>题库总量</span><strong>' + BANK.length + '</strong><small>课程 ' + COURSE_BANK.length + ' + 精讲 ' + SELF_BANK.length + '</small></div></div>' +
        '<div class="stat-card"><span class="stat-icon i-gold">' + icon("book") + '</span><div><span>知识手册</span><strong>' + NOTES.length + '</strong><small>个章节模块</small></div></div>' +
        '<div class="stat-card"><span class="stat-icon i-green">' + icon("target") + '</span><div><span>模拟考试</span><strong>' + C.paper.totalScore + '</strong><small>分 · 严格按蓝图</small></div></div>' +
        '<div class="stat-card"><span class="stat-icon i-ink">' + icon("bookmark") + '</span><div><span>待巩固错题</span><strong>' + wrong + '</strong><small>道 · 自动收录解析</small></div></div>' +
      '</section>' +
      '<section class="section home-section">' +
        '<div class="section-head"><div><span class="section-kicker">EXAM BLUEPRINT</span><h2>一张卷，怎么抽？</h2><p>每一次开始都是独立随机组卷：先按章节权重分配题量，再从对应章节题库中随机抽取。题型、题量和分值都与截图中的抽题策略一致。</p></div><div class="equation"><span>25×2</span><i>+</i><span>5×3</span><i>+</i><span>35×1</span><i>=</i><b>100</b></div></div>' +
        '<div class="type-grid">' + typeCards + '</div>' +
        '<div class="blueprint-panel">' +
          '<div class="blueprint-head"><div><span class="section-kicker">CHAPTER WEIGHTS</span><h3>十八章分值分布</h3></div><div class="bp-legend"><span><i class="dot-single"></i>单选</span><span><i class="dot-multi"></i>多选</span><span><i class="dot-judge"></i>判断</span></div></div>' +
          '<div class="blueprint-list">' + rows + '</div>' +
          '<div class="blueprint-note">' + icon("alert") + '<span>截图首行写作“绪论”，教材目录与知识手册使用“导论”；二者在本站中对应同一模块。</span></div>' +
        '</div>' +
      '</section>' +
      '<section class="section home-section">' +
        '<div class="section-head compact"><div><span class="section-kicker">STUDY LOOP</span><h2>三步，把每次模考变成提分</h2></div></div>' +
        '<div class="loop-grid">' +
          '<article class="loop-card"><span class="loop-no">01</span><div class="loop-icon">' + icon("spark") + '</div><h3>随机组卷 · 限时自测</h3><p>严格按蓝图抽题，交卷前不显示答案。建议先独立完成，再查看结果。</p></article>' +
          '<article class="loop-card"><span class="loop-no">02</span><div class="loop-icon">' + icon("alert") + '</div><h3>回看解析 · 错题归档</h3><p>答错或未答的题自动进入错题本，记录你的上次选项，并给出正确答案、教材出处或考点解析。</p></article>' +
          '<article class="loop-card"><span class="loop-no">03</span><div class="loop-icon">' + icon("refresh") + '</div><h3>回炉重练 · 数据追踪</h3><p>回到知识手册查漏补缺，再重练错题。学习报告按章节记录正确率，帮你找到薄弱环节。</p></article>' +
        '</div>' +
      '</section>' +
    '</div>';
  }

  /* ------------------------------ 知识手册 ------------------------------ */

  function renderHandbook() {
    var rail = C.blueprint.map(function (row, i) {
      return '<button type="button" class="rail-item' + (row.id === ui.handbookChapter ? " active" : "") + '" data-action="select-chapter" data-chapter="' + row.id + '">' +
        '<span class="rail-no">' + pad(i + 1) + '</span><span class="rail-text"><strong>' + esc(row.label) + '</strong><small>' + esc(row.title) + '</small></span><span class="rail-weight">' + row.weight + '%</span>' +
      '</button>';
    }).join("");
    var row = CHAPTERS[ui.handbookChapter] || C.blueprint[0];
    var note = NOTE_BY_ID[row.id];
    if (!note) {
      return '<div class="page"><div class="empty-state"><h1>本章知识手册暂未加载</h1><p>请稍后重试。</p></div></div>';
    }
    var idx = C.blueprint.findIndex(function (x) { return x.id === row.id; });
    var prev = C.blueprint[(idx - 1 + C.blueprint.length) % C.blueprint.length];
    var next = C.blueprint[(idx + 1) % C.blueprint.length];
    var sections = (note.sections || []).map(function (sec, i) {
      return '<section class="ks-section"><div class="ks-number">' + pad(i + 1) + '</div><div class="ks-content"><h4>' + esc(sec.title) + '</h4><ul>' + (sec.points || []).map(function (pt) { return '<li>' + esc(pt) + '</li>'; }).join("") + '</ul></div></section>';
    }).join("");
    var must = (note.mustKnow || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("");
    var coursePool = COURSE_BANK.filter(function (q) { return q.chapter === row.id; }).length;
    var selfPool = SELF_BANK.filter(function (q) { return q.chapter === row.id; }).length;
    var chapterPool = coursePool + selfPool;
    return '<div class="view page handbook-view">' +
      '<header class="page-head"><div><span class="section-kicker">KNOWLEDGE HANDBOOK</span><h1>知识手册</h1><p>先搭框架，再记细节。按教材目录整理导论与十七章的核心知识点，点击左侧章节即可切换。</p></div><div class="page-head-chip">' + icon("book") + '<span><b>' + NOTES.length + '</b> 个模块 · 紧扣2023年版</span></div></header>' +
      '<div class="handbook-layout">' +
        '<aside class="chapter-rail" aria-label="章节目录"><div class="rail-title">章节目录<span>权重</span></div>' + rail + '</aside>' +
        '<div class="handbook-main">' +
          '<article class="knowledge-card">' +
            '<header class="knowledge-head">' +
              '<div class="knowledge-tags"><span class="chapter-pill">' + esc(row.label) + (row.alias ? ' <small>' + esc(row.alias) + '</small>' : '') + '</span><span class="weight-pill">考试权重 ' + row.weight + '%</span></div>' +
              '<h2>' + esc(row.title) + '</h2>' +
              '<p class="overview">' + esc(note.overview) + '</p>' +
              '<div class="draw-rule"><span>本章一张卷随机抽取</span><b class="s">单选 ' + row.s + '</b><b class="m">多选 ' + row.m + '</b><b class="j">判断 ' + row.j + '</b><em>本章题库 ' + chapterPool + ' 题（课程 ' + coursePool + ' · 精讲 ' + selfPool + '）</em></div>' +
            '</header>' +
            '<div class="knowledge-body"><div class="kb-title"><h3>章节知识图谱</h3><span>' + (note.sections || []).length + ' 个板块</span></div><div class="knowledge-sections">' + sections + '</div></div>' +
            '<aside class="must-know"><div class="must-head"><span class="must-symbol">' + icon("spark") + '</span><div><strong>考前速记</strong><small>MUST REMEMBER</small></div></div><ul>' + must + '</ul></aside>' +
            '<footer class="knowledge-foot"><button class="btn btn-primary" type="button" data-action="practice-chapter" data-chapter="' + row.id + '">' + icon("pencil") + '随机练本章 · ' + chapterPool + ' 题' + icon("arrowRight") + '</button><div class="chapter-turn"><button type="button" class="btn btn-ghost btn-sm" data-action="select-chapter" data-chapter="' + prev.id + '">' + icon("chevronLeft") + prev.label + '</button><button type="button" class="btn btn-ghost btn-sm" data-action="select-chapter" data-chapter="' + next.id + '">' + next.label + icon("chevronRight") + '</button></div></footer>' +
          '</article>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* ------------------------------ 题目选项渲染 ------------------------------ */

  function optionsReviewHTML(q, selected, mode) {
    selected = E.normalizeAnswer(selected);
    var html = '<div class="options ' + (q.type === "multi" ? "is-multi" : "") + ' ' + (mode === "review" ? "reviewing" : "") + '">';
    q.options.forEach(function (opt, i) {
      var isSel = selected.indexOf(i) !== -1;
      var isAns = q.answer.indexOf(i) !== -1;
      var cls = "";
      if (mode === "review") {
        if (isAns) cls += " is-correct";
        if (isSel && !isAns) cls += " is-wrong";
        if (isSel) cls += " is-selected";
      }
      var mark = "";
      if (mode === "review") {
        if (isAns && isSel) mark = '<span class="option-mark">' + icon("check") + '</span>';
        else if (isAns) mark = '<span class="option-flag">应选</span>';
        else if (isSel) mark = '<span class="option-mark">' + icon("close") + '</span>';
      }
      html += '<div class="option' + cls + '"><span class="option-key">' + String.fromCharCode(65 + i) + '</span><span class="option-text">' + esc(opt) + '</span>' + mark + '</div>';
    });
    return html + '</div>';
  }

  function explanationHTML(q) {
    var label = q.source === "course" ? "考点解析与教材出处" : "考点解析";
    return '<div class="explanation' + (q.source === "course" ? " explanation-course" : "") + '"><div class="explanation-head"><span class="explain-label">' + icon("spark") + label + '</span><span class="topic-tag">' + esc(q.topic || "") + '</span></div><p>' + esc(q.explanation) + '</p></div>';
  }

  /* ------------------------------ 模拟考试 ------------------------------ */

  function beginExam() {
    try {
      var mode = normalizeBankMode(saved.preferences.bankMode);
      saved.activeExam = E.createExam(activeBank(), C);
      saved.activeExam.bankMode = mode;
      saved.activeExam.bankLabel = BANK_LABELS[mode];
      persist();
      ui.resultExam = null;
      ui.view = "exam";
      render();
      window.scrollTo(0, 0);
    } catch (err) {
      toast(err.message || "组卷失败，请检查题库");
    }
  }

  function currentExam() { return saved.activeExam; }

  function questionNumberLabel(index) { return String(index + 1); }

  function examAnsweredCount(exam) { return exam.questionIds.filter(function (id) { return hasAnswer(exam.answers[id]); }).length; }

  function renderExam() {
    var exam = currentExam();
    if (!exam || exam.submitted) { ui.view = "home"; return renderHome(); }
    var total = exam.questionIds.length;
    var idx = Math.max(0, Math.min(exam.currentIndex || 0, total - 1));
    exam.currentIndex = idx;
    var qid = exam.questionIds[idx];
    var q = QBYID[qid];
    if (!q) { return '<div class="page"><div class="empty-state"><h1>题目数据缺失</h1><p>请重新加载页面或重新组卷。</p></div></div>'; }
    var selected = E.normalizeAnswer(exam.answers[qid]);
    var multi = q.type === "multi";
    var opts = q.options.map(function (opt, i) {
      var on = selected.indexOf(i) !== -1;
      return '<button type="button" class="option option-btn' + (on ? " is-selected" : "") + '" data-action="exam-option" data-index="' + i + '" aria-pressed="' + on + '"><span class="option-key">' + String.fromCharCode(65 + i) + '</span><span class="option-text">' + esc(opt) + '</span><span class="option-check">' + (multi ? icon("check") : "") + '</span></button>';
    }).join("");
    var answered = examAnsweredCount(exam);
    var flag = !!exam.flagged[qid];
    var groups = { single: [], multi: [], judge: [] };
    exam.questionIds.forEach(function (id, i) { groups[QBYID[id].type].push(i); });
    var palette = TYPE_ORDER.map(function (type) {
      if (!groups[type].length) return "";
      return '<div class="palette-group"><div class="palette-label"><span>' + TYPE_BY_ID[type].name + '</span><small>' + groups[type].length + ' 题</small></div><div class="palette-grid">' + groups[type].map(function (i) {
        var qx = QBYID[exam.questionIds[i]];
        var cls = (i === idx ? " is-current" : "") + (hasAnswer(exam.answers[qx.id]) ? " is-answered" : "") + (exam.flagged[qx.id] ? " is-flagged" : "");
        return '<button type="button" class="palette-btn' + cls + '" data-action="exam-goto" data-index="' + i + '" aria-label="第' + (i + 1) + '题，' + (hasAnswer(exam.answers[qx.id]) ? "已作答" : "未作答") + '">' + (i + 1) + '</button>';
      }).join("") + '</div></div>';
    }).join("");
    return '<div class="view page exam-view">' +
      '<div class="exam-topline"><div><span class="section-kicker">MOCK EXAM</span><h1>模拟考试 <span>' + esc(exam.bankLabel || BANK_LABELS.course) + ' · 随机组卷</span></h1></div><div class="exam-tools"><span class="timer">' + icon("clock") + '<span id="exam-timer">' + formatDuration((Date.now() - exam.startedAt) / 1000) + '</span></span><button type="button" class="btn btn-ghost btn-sm" data-action="exam-exit">' + icon("arrowLeft") + '暂存退出</button></div></div>' +
      '<div class="exam-progressline"><span>已完成 <b>' + answered + '</b> / ' + total + ' 题</span><div class="exam-longbar"><i style="width:' + pct(answered, total) + '%"></i></div><span>满分 100 分</span></div>' +
      '<div class="exam-layout">' +
        '<div class="exam-main">' +
          '<section class="question-card">' +
            '<div class="question-meta"><div class="meta-left">' + typeBadge(q.type) + '<span class="question-score">' + TYPE_BY_ID[q.type].perScore + ' 分</span><span class="meta-divider"></span><span class="chapter-ref">' + esc(chapterLabel(q.chapter)) + '</span></div><div class="meta-right"><span class="question-count">第 <b>' + (idx + 1) + '</b> / ' + total + ' 题</span><button type="button" class="flag-btn' + (flag ? " is-on" : "") + '" data-action="toggle-flag" aria-pressed="' + flag + '">' + icon("flag") + (flag ? "已标记" : "标记") + '</button></div></div>' +
            '<div class="question-stem">' + esc(q.stem) + '</div>' +
            (multi ? '<div class="multi-hint">' + icon("alert") + '本题有多个正确选项。多选、少选、错选均不得分。</div>' : '') +
            '<div class="options ' + (multi ? "is-multi" : "") + '">' + opts + '</div>' +
            '<div class="question-foot"><button type="button" class="btn btn-ghost" data-action="exam-prev"' + (idx === 0 ? " disabled" : "") + '>' + icon("arrowLeft") + '上一题</button><span class="keyboard-hint">快捷键：1–6 选择 · ←/→ 翻题 · Enter 下一题</span><button type="button" class="btn ' + (idx === total - 1 ? "btn-primary" : "btn-dark") + '" data-action="exam-next">' + (idx === total - 1 ? "检查并交卷" : "下一题") + icon("arrowRight") + '</button></div>' +
          '</section>' +
        '</div>' +
        '<aside class="exam-side"><div class="answer-sheet"><div class="sheet-head"><div><span class="section-kicker">ANSWER SHEET</span><h2>答题卡</h2></div><span class="sheet-count">' + answered + '/' + total + '</span></div>' + palette + '<div class="sheet-legend"><span><i class="lg answered"></i>已答</span><span><i class="lg flagged"></i>标记</span><span><i class="lg current"></i>当前</span></div><button type="button" class="btn btn-primary btn-block" data-action="exam-submit">' + icon("check") + '交卷并评分</button><p class="sheet-tip">未作答的题目按错误计入，并在交卷后自动收入错题本。</p></div></aside>' +
      '</div>' +
    '</div>';
  }

  function selectExamOption(index) {
    var exam = currentExam();
    if (!exam || exam.submitted) return;
    var qid = exam.questionIds[exam.currentIndex];
    var q = QBYID[qid];
    if (!q || index < 0 || index >= q.options.length) return;
    if (q.type === "multi") {
      var cur = E.normalizeAnswer(exam.answers[qid]);
      var at = cur.indexOf(index);
      if (at === -1) cur.push(index); else cur.splice(at, 1);
      exam.answers[qid] = cur.sort(function (a, b) { return a - b; });
    } else {
      exam.answers[qid] = [index];
    }
    persist();
    syncExamOptionButtons();
    updateExamChrome();
    if (document.activeElement && document.activeElement.classList && document.activeElement.classList.contains("option-btn")) document.activeElement.blur();
  }

  // Smooth exam updates: only the affected classes / counters change. No page
  // rebuild, no entry animation, no scroll jump while choosing an option.
  function syncExamOptionButtons() {
    var exam = currentExam();
    if (!exam) return;
    var q = QBYID[exam.questionIds[exam.currentIndex]];
    var selected = E.normalizeAnswer(exam.answers[q.id]);
    document.querySelectorAll(".exam-view .question-card .option-btn").forEach(function (btn) {
      var on = selected.indexOf(Number(btn.dataset.index)) !== -1;
      btn.classList.toggle("is-selected", on);
      btn.setAttribute("aria-pressed", String(on));
    });
  }

  function updateExamChrome() {
    var exam = currentExam();
    if (!exam) return;
    var total = exam.questionIds.length;
    var answered = examAnsweredCount(exam);
    var countEl = document.querySelector(".exam-progressline span b");
    if (countEl) countEl.textContent = String(answered);
    var barEl = document.querySelector(".exam-progressline .exam-longbar i");
    if (barEl) barEl.style.width = pct(answered, total) + "%";
    var sheetCount = document.querySelector(".exam-view .answer-sheet .sheet-count");
    if (sheetCount) sheetCount.textContent = answered + "/" + total;
    document.querySelectorAll(".exam-view .palette-btn").forEach(function (btn, i) {
      var id = exam.questionIds[i];
      var flags = { "is-answered": hasAnswer(exam.answers[id]), "is-current": i === exam.currentIndex, "is-flagged": !!exam.flagged[id] };
      Object.keys(flags).forEach(function (name) { btn.classList.toggle(name, flags[name]); });
      btn.setAttribute("aria-label", "第" + (i + 1) + "题，" + (flags["is-answered"] ? "已作答" : "未作答") + (flags["is-flagged"] ? "，已标记" : ""));
    });
  }

  function gotoExamQuestion(index) {
    var exam = currentExam();
    if (!exam) return;
    exam.currentIndex = Math.max(0, Math.min(index, exam.questionIds.length - 1));
    persist();
    // Swap only the question card; keep the page shell, sidebar and scroll stable.
    var tpl = document.createElement("template");
    tpl.innerHTML = renderExam();
    var freshCard = tpl.content.querySelector(".question-card");
    var oldCard = document.querySelector(".exam-view .question-card");
    if (freshCard && oldCard) oldCard.replaceWith(freshCard);
    updateExamChrome();
    if (window.scrollY > 72) window.scrollTo(0, 0);
  }

  function requestSubmitExam() {
    var exam = currentExam();
    if (!exam || exam.submitted) return;
    var unanswered = exam.questionIds.length - examAnsweredCount(exam);
    var flaggedCount = Object.keys(exam.flagged || {}).filter(function (id) { return exam.flagged[id]; }).length;
    var body = '<p>交卷后将立即评分，并生成逐题回看与解析。</p>' +
      '<div class="modal-stats"><div><strong>' + examAnsweredCount(exam) + '</strong><span>已作答</span></div><div><strong>' + unanswered + '</strong><span>未作答</span></div><div><strong>' + flaggedCount + '</strong><span>已标记</span></div></div>' +
      (unanswered ? '<p class="modal-warn">' + icon("alert") + '还有 ' + unanswered + ' 题未作答。未答题按错误计分，并自动收入错题本。</p>' : '<p class="modal-ok">' + icon("check") + '所有题目均已作答，可以放心交卷。</p>') +
      '<p class="modal-muted">交卷后不能再修改本次答案。</p>';
    openModal({ title: "确认交卷？", body: body, confirmLabel: "交卷并评分", cancelLabel: "继续检查", onConfirm: submitExam });
  }

  function submitExam() {
    var exam = currentExam();
    if (!exam || exam.submitted) return;
    var now = Date.now();
    var summary = E.scoreExam(exam, BANK, C);
    exam.submitted = true;
    exam.submittedAt = now;
    exam.elapsedSec = Math.max(1, Math.round((now - exam.startedAt) / 1000));
    exam.result = summary;
    summary.items.forEach(function (it) { recordOutcome(it.qid, it.correct, it.selected, "exam"); });
    saved.history.unshift(exam);
    if (saved.history.length > 40) saved.history.length = 40;
    saved.activeExam = null;
    ui.resultExam = exam;
    ui.resultFilter = (summary.wrongCount + summary.unanswered) > 0 ? "mistakes" : "all";
    ui.view = "result";
    persist();
    render();
    window.scrollTo(0, 0);
  }

  /* ------------------------------ 练习模式 ------------------------------ */

  function poolFor(filter) {
    return activeBank().filter(function (q) {
      return (!filter.chapter || filter.chapter === "all" || q.chapter === filter.chapter) &&
        (!filter.type || filter.type === "all" || q.type === filter.type);
    });
  }

  function beginPractice(opts) {
    opts = opts || {};
    var pool;
    if (opts.ids) {
      pool = opts.ids.map(function (id) { return QBYID[id]; }).filter(Boolean);
    } else {
      pool = poolFor({ chapter: opts.chapter || "all", type: opts.type || "all" });
    }
    if (!pool.length) { toast("当前范围内暂无题目，请更换筛选条件"); return; }
    var wanted = opts.count === "all" || opts.count == null ? pool.length : Math.min(Number(opts.count) || 20, pool.length);
    var ids = E.shuffle(pool).slice(0, wanted).map(function (q) { return q.id; });
    ui.practice = {
      ids: ids, index: 0, selected: [], checked: false, isCorrect: null,
      correctCount: 0, wrongCount: 0, answered: 0, finished: false,
      origin: opts.origin || "practice",
      filter: { chapter: opts.chapter || "all", type: opts.type || "all", count: String(opts.count || "20") },
      label: opts.label || "",
      bankMode: opts.ids ? null : normalizeBankMode(saved.preferences.bankMode)
    };
    if (opts.ids) ui.practice.originIds = opts.ids.slice();
    ui.view = "practice";
    render();
    window.scrollTo(0, 0);
  }

  function practiceSetupSummary() {
    var pool = poolFor(ui.practiceSetup);
    return pool.length;
  }

  function renderPracticeSetup() {
    var setup = ui.practiceSetup;
    var chapterOpts = '<option value="all"' + (setup.chapter === "all" ? " selected" : "") + '>全部章节</option>' + C.blueprint.map(function (r) {
      return '<option value="' + r.id + '"' + (setup.chapter === r.id ? " selected" : "") + '>' + esc(r.label) + ' · ' + esc(r.title) + '</option>';
    }).join("");
    var typeOpts = '<option value="all"' + (setup.type === "all" ? " selected" : "") + '>全部题型</option>' + C.paper.types.map(function (t) {
      return '<option value="' + t.id + '"' + (setup.type === t.id ? " selected" : "") + '>' + esc(t.name) + '</option>';
    }).join("");
    var counts = [["10", "10 题"], ["20", "20 题"], ["30", "30 题"], ["50", "50 题"], ["all", "全部题目"]];
    var countOpts = counts.map(function (x) { return '<option value="' + x[0] + '"' + (String(setup.count) === x[0] ? " selected" : "") + '>' + x[1] + '</option>'; }).join("");
    var available = practiceSetupSummary();
    return '<div class="view page practice-view">' +
      '<header class="page-head"><div><span class="section-kicker">FOCUSED PRACTICE</span><h1>章节练习</h1><p>自己选范围，练完立即看解析。答错的题会自动进入错题本；与正式模考不同，这里每道题确认后即可查看答案。</p></div><div class="page-head-chip">' + icon("pencil") + '<span>即时反馈 · 自动归错</span></div></header>' +
      '<div class="practice-bank-line">' + bankSwitchHTML("bank-switch-light") + '<span class="bank-switch-note">' + (normalizeBankMode(saved.preferences.bankMode) === "course" ? '课程原题库720道均已配逐题解析与教材页码；想进一步梳理易混点可切换“精讲巩固题库”。' : normalizeBankMode(saved.preferences.bankMode) === "self" ? '精讲巩固题库的282道题均配有详细考点解析与易混点说明。' : '混合题库共1002道，每次从当前总题库按蓝图随机抽取。') + '</span></div>' +
      '<div class="practice-setup-grid">' +
        '<section class="setup-card">' +
          '<div class="setup-title"><span class="setup-step">STEP 01</span><h2>定制本次练习</h2></div>' +
          '<label class="field"><span class="field-label">' + icon("book") + '章节范围</span><select id="practice-chapter" class="select">' + chapterOpts + '</select></label>' +
          '<div class="field-row"><label class="field"><span class="field-label">' + icon("layers") + '题型</span><select id="practice-type" class="select">' + typeOpts + '</select></label><label class="field"><span class="field-label">' + icon("target") + '本次题量</span><select id="practice-count" class="select">' + countOpts + '</select></label></div>' +
          '<div class="pool-preview"><div><span>当前范围可抽取</span><strong>' + available + '<small> 道</small></strong></div><div class="pool-note">' + (available ? '实际出题数取“本次题量”与可抽题量中的较小值，题目顺序随机。' : '这个筛选组合下暂无题目，可能是该章按蓝图不设多选题。') + '</div></div>' +
          '<button type="button" class="btn btn-primary btn-lg btn-block" data-action="start-practice"' + (available ? '' : ' disabled') + '>' + icon("spark") + '开始随机练习' + icon("arrowRight") + '</button>' +
        '</section>' +
        '<aside class="practice-guide"><span class="section-kicker">HOW IT WORKS</span><h2>练习，不止于对答案</h2><ol class="guide-list"><li><span>1</span><div><strong>先选后确认</strong><p>单选、判断选一个；多选可选多个。多选题同样采用“多选、少选、错选均不得分”。</p></div></li><li><span>2</span><div><strong>即时反馈</strong><p>确认后立刻标出正误、正确答案与教材出处或考点解析。</p></div></li><li><span>3</span><div><strong>错题留痕</strong><p>答错自动收入错题本，下次可以在错题本里集中重练。</p></div></li></ol></aside>' +
      '</div>' +
    '</div>';
  }

  // Practice mode is also updated locally: selecting/toggling an option only
  // flips the affected button classes; confirming swaps the question card and
  // side progress in place, keeping the action button in the same position.
  function selectPracticeOption(index) {
    var p = ui.practice;
    if (!p || p.checked) return;
    var q = QBYID[p.ids[p.index]];
    if (!q || index < 0 || index >= q.options.length) return;
    if (q.type === "multi") {
      var cur = E.normalizeAnswer(p.selected);
      var pos = cur.indexOf(index);
      if (pos === -1) cur.push(index); else cur.splice(pos, 1);
      p.selected = cur.sort(function (a, b) { return a - b; });
    } else {
      p.selected = [index];
    }
    document.querySelectorAll(".practice-view .question-card .option-btn").forEach(function (btn) {
      var on = p.selected.indexOf(Number(btn.dataset.index)) !== -1;
      btn.classList.toggle("is-selected", on);
      btn.setAttribute("aria-pressed", String(on));
    });
    var checkBtn = document.querySelector(".practice-view [data-action='check-practice']");
    if (checkBtn) checkBtn.disabled = !p.selected.length;
    if (document.activeElement && document.activeElement.classList && document.activeElement.classList.contains("option-btn")) document.activeElement.blur();
  }

  function refreshPracticeRegions() {
    var p = ui.practice;
    if (!p || p.finished) return;
    var tpl = document.createElement("template");
    tpl.innerHTML = renderPractice();
    var freshCard = tpl.content.querySelector(".question-card");
    var oldCard = document.querySelector(".practice-view .question-card");
    if (freshCard && oldCard) oldCard.replaceWith(freshCard);
    var freshSide = tpl.content.querySelector(".practice-side-card");
    var oldSide = document.querySelector(".practice-view .practice-side-card");
    if (freshSide && oldSide) oldSide.replaceWith(freshSide);
    var freshTop = tpl.content.querySelector(".practice-topbar");
    var oldTop = document.querySelector(".practice-view .practice-topbar");
    if (freshTop && oldTop) oldTop.replaceWith(freshTop);
  }

  function checkPracticeAnswer() {
    var p = ui.practice;
    if (!p || p.checked) return;
    if (!p.selected.length) { toast("请先选择答案"); return; }
    var q = QBYID[p.ids[p.index]];
    p.isCorrect = E.isCorrect(q, p.selected);
    p.checked = true;
    p.answered += 1;
    if (p.isCorrect) p.correctCount += 1; else p.wrongCount += 1;
    recordOutcome(q.id, p.isCorrect, p.selected, "practice");
    persist();
    refreshPracticeRegions();
    if (p.isCorrect) toast("回答正确，继续保持"); else toast("已收录到错题本，记得回看解析");
  }

  function nextPracticeQuestion() {
    var p = ui.practice;
    if (!p) return;
    if (p.index >= p.ids.length - 1) {
      p.finished = true;
      render();
      window.scrollTo(0, 0);
      return;
    }
    p.index += 1;
    p.selected = [];
    p.checked = false;
    p.isCorrect = null;
    refreshPracticeRegions();
    if (window.scrollY > 0) window.scrollTo(0, 0);
  }

  function renderPractice() {
    if (!ui.practice) return renderPracticeSetup();
    var p = ui.practice;
    if (p.finished) return renderPracticeSummary();
    var q = QBYID[p.ids[p.index]];
    if (!q) { ui.practice = null; return renderPracticeSetup(); }
    var selected = E.normalizeAnswer(p.selected);
    var multi = q.type === "multi";
    var opts = q.options.map(function (opt, i) {
      var on = selected.indexOf(i) !== -1;
      var cls = "";
      if (p.checked) {
        if (q.answer.indexOf(i) !== -1) cls += " is-correct";
        if (on && q.answer.indexOf(i) === -1) cls += " is-wrong";
      }
      if (on) cls += " is-selected";
      var mark = "";
      if (p.checked) {
        if (on && q.answer.indexOf(i) === -1) mark = '<span class="option-mark">' + icon("close") + '</span>';
        else if (q.answer.indexOf(i) !== -1) mark = '<span class="option-mark">' + icon("check") + '</span>';
      }
      return '<button type="button" class="option option-btn' + cls + '" data-action="practice-option" data-index="' + i + '"' + (p.checked ? " disabled" : "") + ' aria-pressed="' + on + '"><span class="option-key">' + String.fromCharCode(65 + i) + '</span><span class="option-text">' + esc(opt) + '</span><span class="option-check">' + (multi && !p.checked ? icon("check") : "") + mark + '</span></button>';
    }).join("");
    var feedback = "";
    if (p.checked) {
      var canRemove = p.origin === "wrong" && p.isCorrect && saved.wrongBook[q.id];
      feedback = '<div class="feedback ' + (p.isCorrect ? "ok" : "bad") + '">' +
        '<div class="feedback-head"><div class="feedback-title">' + icon(p.isCorrect ? "check" : "close") + (p.isCorrect ? "回答正确" : "回答错误") + '</div><div class="feedback-answers"><span>你的答案 <b>' + esc(answerLabel(q, selected)) + '</b></span><span>正确答案 <b>' + esc(answerLabel(q, q.answer)) + '</b></span></div></div>' +
        explanationHTML(q) +
        (p.isCorrect ? '' : '<div class="wrong-note">' + icon("bookmark") + '本题已收入错题本，之后可以在错题本中集中重练。</div>') +
        (canRemove ? '<button type="button" class="btn btn-ghost btn-sm mastered-btn" data-action="remove-wrong" data-qid="' + q.id + '">' + icon("check") + '已经掌握，移出错题本</button>' : '') +
      '</div>';
    }
    var progress = pct(p.index, p.ids.length);
    var dots = p.ids.map(function (id, i) {
      var c = i === p.index ? " is-current" : (i < p.index ? " is-done" : "");
      return '<button type="button" class="practice-dot' + c + '" data-action="practice-goto" data-index="' + i + '"' + (i === p.index ? "" : " disabled") + ' aria-label="第' + (i + 1) + '题">' + (i + 1) + '</button>';
    }).join("");
    return '<div class="view page practice-view">' +
      '<div class="practice-topbar"><button type="button" class="btn btn-ghost btn-sm" data-action="exit-practice">' + icon("arrowLeft") + '退出本次练习</button><div class="practice-title"><span class="section-kicker">' + (p.origin === "wrong" || p.origin === "result" ? "WRONG-ANSWER RETRY" : "FOCUSED PRACTICE") + '</span><h1>' + esc(p.label || "章节练习") + '</h1></div><span class="practice-position">第 <b>' + (p.index + 1) + '</b> / ' + p.ids.length + ' 题</span></div>' +
      '<div class="exam-layout practice-layout">' +
        '<div class="exam-main"><section class="question-card">' +
          '<div class="question-meta"><div class="meta-left">' + typeBadge(q.type) + '<span class="question-score">' + TYPE_BY_ID[q.type].perScore + ' 分</span><span class="meta-divider"></span><span class="chapter-ref">' + esc(chapterLabel(q.chapter)) + '</span></div><div class="meta-right"><span class="topic-mini">' + esc(q.topic || "") + '</span></div></div>' +
          '<div class="question-stem">' + esc(q.stem) + '</div>' +
          (multi ? '<div class="multi-hint">' + icon("alert") + '本题有多个正确选项。选完后点击“确认答案”。</div>' : '') +
          '<div class="options ' + (multi ? "is-multi" : "") + '">' + opts + '</div>' +
          '<div class="question-foot"><span class="practice-foot-note">' + (p.checked ? '已自动保存 · ' + (p.index === p.ids.length - 1 ? 'Enter 查看总结' : 'Enter 下一题') : '快捷键：1–6 选择 · Enter 确认') + '</span><div class="practice-foot-btns">' + (p.checked ? '<button type="button" class="btn btn-primary" data-action="next-practice">' + (p.index === p.ids.length - 1 ? '完成练习' : '下一题') + icon("arrowRight") + '</button>' : '<button type="button" class="btn btn-primary" data-action="check-practice"' + (selected.length ? '' : ' disabled') + '>' + icon("check") + '确认答案</button>') + '</div></div>' +
          feedback +
        '</section></div>' +
        '<aside class="exam-side"><div class="answer-sheet practice-side-card"><div class="sheet-head"><div><span class="section-kicker">SESSION</span><h2>本次进度</h2></div><span class="sheet-count">' + p.answered + '/' + p.ids.length + '</span></div><div class="practice-meter"><span style="width:' + progress + '%"></span></div><div class="practice-scorebox"><div class="ps-good"><span>答对</span><b>' + p.correctCount + '</b></div><div class="ps-bad"><span>答错</span><b>' + p.wrongCount + '</b></div></div><div class="side-subtitle">题目导航</div><div class="practice-dots">' + dots + '</div><p class="sheet-tip">' + (p.origin === "wrong" || p.origin === "result" ? "重练时答对不会自动移出错题本；确认掌握后，可在反馈中手动移出。" : "本次练习结束后，可以在学习报告中查看正确率。") + '</p></div></aside>' +
      '</div>' +
    '</div>';
  }

  function renderPracticeSummary() {
    var p = ui.practice;
    var total = p.answered || 0;
    var accuracy = total ? Math.round(p.correctCount / total * 100) : 0;
    var rating = accuracy >= 90 ? "这一组掌握得很扎实" : accuracy >= 75 ? "整体不错，再看一眼错题" : accuracy >= 60 ? "基础已具备，重点回炉" : "别灰心，回手册补一补再来";
    var isWrongMode = p.origin === "wrong" || p.origin === "result";
    return '<div class="view page practice-view"><div class="summary-card">' +
      '<div class="summary-art"><div class="score-ring big" style="--p:' + accuracy + '"><div><strong>' + accuracy + '<small>%</small></strong><span>本次正确率</span></div></div></div>' +
      '<div class="summary-copy"><span class="section-kicker">PRACTICE COMPLETE</span><h1>' + rating + '</h1><p>本次练习完成 ' + total + ' 道题，答对 ' + p.correctCount + ' 道，答错 ' + p.wrongCount + ' 道。' + (p.wrongCount ? '错题已经收入错题本，并附有参考答案与出处或详细解析。' : '全部答对，继续保持！') + '</p>' +
      '<div class="summary-stats"><div><span>答对</span><strong class="good">' + p.correctCount + '</strong></div><div><span>答错</span><strong class="bad">' + p.wrongCount + '</strong></div><div><span>完成题量</span><strong>' + total + '</strong></div></div>' +
      '<div class="summary-actions"><button type="button" class="btn btn-primary" data-action="practice-again">' + icon("refresh") + '再练一组</button>' + (isWrongMode ? '<button type="button" class="btn btn-outline" data-nav="wrong">' + icon("bookmark") + '返回错题本</button>' : '<button type="button" class="btn btn-outline" data-action="practice-setup">' + icon("pencil") + '更换练习范围</button>') + '<button type="button" class="btn btn-ghost" data-nav="handbook">' + icon("book") + '回到知识手册</button></div>' +
      '</div></div></div>';
  }

  function startWrongPractice(ids, label) {
    if (!ids || !ids.length) { toast("当前没有可重练的错题"); return; }
    beginPractice({ ids: ids, origin: "wrong", label: label || "错题重练" });
  }

  /* ------------------------------ 错题本 ------------------------------ */

  function wrongList(filter) {
    filter = filter || { chapter: "all", type: "all" };
    return Object.keys(saved.wrongBook).map(function (qid) { return { qid: qid, rec: saved.wrongBook[qid], q: QBYID[qid] }; })
      .filter(function (x) { return x.q && (filter.chapter === "all" || x.q.chapter === filter.chapter) && (filter.type === "all" || x.q.type === filter.type); })
      .sort(function (a, b) { return (b.rec.lastWrongAt || 0) - (a.rec.lastWrongAt || 0); });
  }

  function renderWrong() {
    var wf = ui.wrongFilter;
    var all = wrongList({ chapter: "all", type: "all" });
    var list = wrongList(wf);
    var filteredIds = list.map(function (x) { return x.qid; });
    var chapterOptions = '<option value="all"' + (wf.chapter === "all" ? " selected" : "") + '>全部章节</option>' + C.blueprint.filter(function (r) { return all.some(function (x) { return x.q.chapter === r.id; }); }).map(function (r) {
      return '<option value="' + r.id + '"' + (wf.chapter === r.id ? " selected" : "") + '>' + esc(r.label) + '</option>';
    }).join("");
    var typeOptions = '<option value="all"' + (wf.type === "all" ? " selected" : "") + '>全部题型</option>' + C.paper.types.filter(function (t) { return all.some(function (x) { return x.q.type === t.id; }); }).map(function (t) {
      return '<option value="' + t.id + '"' + (wf.type === t.id ? " selected" : "") + '>' + esc(t.name) + '</option>';
    }).join("");
    var cards = list.map(function (x, i) {
      var q = x.q, rec = x.rec;
      return '<details class="wrong-card"' + (i < 2 ? " open" : "") + '><summary><div class="wrong-sum-main"><div class="wrong-meta">' + typeBadge(q.type) + '<span class="chapter-ref">' + esc(chapterLabel(q.chapter)) + '</span><span class="wrong-count">错 ' + rec.wrongCount + ' 次</span>' + ((rec.correctStreak || 0) > 0 ? '<span class="streak-tag">' + icon("check") + '重练已答对 ' + rec.correctStreak + ' 次</span>' : '') + '</div><h3>' + esc(q.stem) + '</h3><div class="wrong-last">上次作答：<b>' + esc(answerLabel(q, rec.lastSelected)) + '</b><span>·</span>' + (rec.lastWrongAt ? fullDate(rec.lastWrongAt) : '') + '</div></div><span class="details-arrow">' + icon("chevronDown") + '</span></summary>' +
        '<div class="wrong-body">' + optionsReviewHTML(q, rec.lastSelected, "review") + '<div class="answer-compare"><span>上次选择 <b class="bad">' + esc(answerLabel(q, rec.lastSelected)) + '</b></span><span>正确答案 <b class="good">' + esc(answerLabel(q, q.answer)) + '</b></span></div>' + explanationHTML(q) + '<div class="wrong-actions"><button type="button" class="btn btn-primary btn-sm" data-action="retry-one" data-qid="' + q.id + '">' + icon("refresh") + '重做本题</button><button type="button" class="btn btn-ghost btn-sm btn-text-danger" data-action="remove-wrong" data-qid="' + q.id + '">' + icon("check") + '已掌握，移出错题本</button></div></div>' +
      '</details>';
    }).join("");
    var empty = '<div class="empty-state"><div class="empty-icon">' + icon("bookmark") + '</div><h2>' + (all.length ? '当前筛选下没有错题' : '错题本还是空的') + '</h2><p>' + (all.length ? '换一个章节或题型筛选试试。' : '去完成一场模拟考试或章节练习，答错的题会自动归档在这里，并附上你的上次答案、正确答案与解析。') + '</p><div class="empty-actions">' + (all.length ? '<button type="button" class="btn btn-outline" data-action="reset-wrong-filter">查看全部错题</button>' : '<button type="button" class="btn btn-primary" data-action="start-exam">' + icon("spark") + '开始模拟考试</button><button type="button" class="btn btn-outline" data-nav="practice">' + icon("pencil") + '去章节练习</button>') + '</div></div>';
    return '<div class="view page wrong-view">' +
      '<header class="page-head"><div><span class="section-kicker">MISTAKE NOTEBOOK</span><h1>错题本 <span class="count-bubble">' + all.length + '</span></h1><p>错题不是负担，而是下一次提分的路线图。这里保留你的错误选项、正确答案、教材出处或考点解析，可单题重做，也可集中重练。</p></div><div class="page-head-chip">' + icon("bookmark") + '<span>自动收录 · 本地保存</span></div></header>' +
      (all.length ? '<div class="wrong-toolbar"><div class="wrong-filters"><label>' + icon("layers") + '<select id="wrong-chapter" class="select select-sm" aria-label="按章节筛选错题">' + chapterOptions + '</select></label><label>' + icon("book") + '<select id="wrong-type" class="select select-sm" aria-label="按题型筛选错题">' + typeOptions + '</select></label><span class="filter-count">显示 <b>' + list.length + '</b> / ' + all.length + ' 题</span></div><div class="wrong-toolbar-actions"><button type="button" class="btn btn-primary" data-action="start-wrong-practice"' + (filteredIds.length ? '' : ' disabled') + '>' + icon("refresh") + '开始重练（' + filteredIds.length + '）</button><button type="button" class="btn btn-ghost btn-sm" data-action="reset-wrong-filter">重置筛选</button><button type="button" class="btn btn-ghost btn-sm btn-text-danger" data-action="clear-wrong">' + icon("trash") + '清空错题本</button></div></div>' : '') +
      (list.length ? '<div class="wrong-list">' + cards + '</div><div class="list-end">' + icon("check") + '已显示出全部错题，共 ' + list.length + ' 道</div>' : empty) +
    '</div>';
  }

  /* ------------------------------ 学习报告 ------------------------------ */

  function reportStats() {
    var attempts = 0, correct = 0, unique = 0;
    Object.keys(saved.questionStats).forEach(function (qid) {
      var st = saved.questionStats[qid];
      if (!QBYID[qid] || !st) return;
      attempts += st.attempts || 0; correct += st.correct || 0;
      if ((st.attempts || 0) > 0) unique += 1;
    });
    var scores = saved.history.map(function (x) { return x.result.score; });
    return { attempts: attempts, correct: correct, unique: unique, accuracy: attempts ? Math.round(correct / attempts * 100) : null, examCount: saved.history.length, avg: scores.length ? Math.round(scores.reduce(function (a, b) { return a + b; }, 0) / scores.length) : null, best: scores.length ? Math.max.apply(null, scores) : null };
  }

  function renderReport() {
    var rs = reportStats();
    var recent = saved.history.slice(0, 8).reverse();
    var trend = recent.length ? '<div class="trend-chart" aria-label="最近模拟考试成绩趋势">' + recent.map(function (exam) {
      var s = exam.result.score;
      return '<button type="button" class="trend-col" data-action="review-exam" data-id="' + esc(exam.id) + '" title="点击查看本次解析"><span class="trend-value">' + s + '</span><div class="trend-track"><span class="trend-bar" style="height:' + Math.max(4, s) + '%"></span></div><span class="trend-date">' + (new Date(exam.submittedAt).getMonth() + 1) + '/' + new Date(exam.submittedAt).getDate() + '</span></button>';
    }).join("") + '</div>' : '<div class="chart-empty"><span>' + icon("chart") + '</span><p>完成一次模拟考试后，这里会出现成绩趋势。</p></div>';

    var chapRows = C.blueprint.map(function (row, i) {
      var qs = BANK.filter(function (q) { return q.chapter === row.id; });
      var a = 0, c = 0;
      qs.forEach(function (q) { var st = saved.questionStats[q.id]; if (st) { a += st.attempts || 0; c += st.correct || 0; } });
      var acc = a ? Math.round(c / a * 100) : null;
      var tone = acc == null ? "empty" : acc >= 85 ? "great" : acc >= 70 ? "okay" : "weak";
      return '<div class="mastery-row"><div class="mastery-label"><span class="m-no">' + pad(i + 1) + '</span><div><strong>' + esc(row.label) + '</strong><small>' + esc(row.title) + '</small></div></div><div class="mastery-meter"><span class="' + tone + '" style="width:' + (acc == null ? 0 : acc) + '%"></span></div><div class="mastery-value ' + tone + '">' + (acc == null ? '<em>未练</em>' : '<b>' + acc + '%</b><small>' + c + '/' + a + '</small>') + '</div></div>';
    }).join("");

    var typeRows = C.paper.types.map(function (t) {
      var qs = BANK.filter(function (q) { return q.type === t.id; });
      var a = 0, c = 0;
      qs.forEach(function (q) { var st = saved.questionStats[q.id]; if (st) { a += st.attempts || 0; c += st.correct || 0; } });
      var acc = a ? Math.round(c / a * 100) : null;
      return '<div class="type-mastery"><span class="tm-badge tag-' + t.id + '">' + t.short + '</span><div class="tm-info"><strong>' + esc(t.name) + '</strong><small>' + (a ? c + ' / ' + a + ' 次作答正确' : '还没有作答记录') + '</small></div><div class="tm-number">' + (acc == null ? '—' : acc + '%') + '</div></div>';
    }).join("");

    var historyRows = saved.history.slice(0, 12).map(function (exam) {
      var r = exam.result;
      return '<tr><td><span class="history-date">' + fullDate(exam.submittedAt) + '</span></td><td><span class="history-score ' + (r.score >= 80 ? 'high' : r.score >= 60 ? 'mid' : 'low') + '">' + r.score + '<small>/100</small></span></td><td><span class="history-ok">' + r.correctCount + ' 对</span> / <span>' + r.wrongCount + ' 错</span> / <span>' + r.unanswered + ' 未答</span></td><td>' + formatDuration(exam.elapsedSec) + '</td><td><button type="button" class="btn btn-ghost btn-xs" data-action="review-exam" data-id="' + esc(exam.id) + '">查看解析' + icon("arrowRight") + '</button></td></tr>';
    }).join("");

    return '<div class="view page report-view">' +
      '<header class="page-head"><div><span class="section-kicker">LEARNING INSIGHTS</span><h1>学习报告</h1><p>所有作答记录只保存在这台设备的浏览器中。用数据找到薄弱章节，把时间花在最需要的地方。</p></div><div class="page-head-chip">' + icon("chart") + '<span>已练 ' + rs.unique + ' / ' + BANK.length + ' 题</span></div></header>' +
      '<section class="report-stats">' +
        '<div class="report-stat main-stat"><span>模拟考试次数</span><strong>' + rs.examCount + '<small>次</small></strong><em>最高 ' + (rs.best == null ? '—' : rs.best + ' 分') + '</em></div>' +
        '<div class="report-stat"><span>模考平均分</span><strong>' + (rs.avg == null ? '—' : rs.avg) + '</strong><em>' + (rs.examCount ? '满分 100' : '完成一场后生成') + '</em></div>' +
        '<div class="report-stat"><span>累计正确率</span><strong>' + (rs.accuracy == null ? '—' : rs.accuracy + '<small>%</small>') + '</strong><em>' + rs.correct + ' / ' + rs.attempts + ' 次作答</em></div>' +
        '<div class="report-stat"><span>待巩固错题</span><strong>' + activeWrongCount() + '<small>道</small></strong><em>已覆盖 ' + rs.unique + ' 道不同题目</em></div>' +
      '</section>' +
      '<section class="report-grid">' +
        '<article class="report-card trend-card"><div class="report-card-head"><div><span class="section-kicker">SCORE TREND</span><h2>最近模考成绩</h2></div><span class="card-hint">点击柱形查看解析</span></div>' + trend + '</article>' +
        '<article class="report-card type-card-report"><div class="report-card-head"><div><span class="section-kicker">BY QUESTION TYPE</span><h2>题型正确率</h2></div></div>' + typeRows + '<div class="report-tip">' + icon("spark") + '<span>判断题分值低但题量大，是稳住基础分的关键。</span></div></article>' +
      '</section>' +
      '<section class="report-card mastery-card"><div class="report-card-head"><div><span class="section-kicker">CHAPTER MASTERY</span><h2>章节掌握度</h2><p>按你在模考和章节练习中的全部作答计算，正确率越低越值得优先回炉。</p></div><div class="mastery-legend"><span><i class="great"></i>85%以上 扎实</span><span><i class="okay"></i>70–84% 巩固</span><span><i class="weak"></i>70%以下 重点复习</span></div></div><div class="mastery-list">' + chapRows + '</div></section>' +
      '<section class="report-card history-card"><div class="report-card-head"><div><span class="section-kicker">EXAM HISTORY</span><h2>模考记录</h2></div><span class="card-hint">保留最近 ' + Math.min(saved.history.length, 12) + ' 次</span></div>' +
        (saved.history.length ? '<div class="table-wrap"><table class="history-table"><thead><tr><th>交卷时间</th><th>成绩</th><th>答题情况</th><th>用时</th><th></th></tr></thead><tbody>' + historyRows + '</tbody></table></div>' : '<div class="chart-empty small"><span>' + icon("clock") + '</span><p>还没有模考记录，先去完成第一场模拟考试吧。</p><button type="button" class="btn btn-primary btn-sm" data-action="start-exam">开始组卷</button></div>') +
      '</section>' +
      '<section class="data-tools"><div><strong>学习数据管理</strong><span>进度保存在此浏览器的本地存储中，清除浏览器数据会同时清除记录。可以导出 JSON 做备份。</span></div><div><button type="button" class="btn btn-outline btn-sm" data-action="export-data">' + icon("download") + '导出学习数据</button><button type="button" class="btn btn-ghost btn-sm btn-text-danger" data-action="reset-data">' + icon("trash") + '重置全部学习数据</button></div></section>' +
    '</div>';
  }

  /* ------------------------------ 考试结果与逐题解析 ------------------------------ */

  function resultRating(score) {
    if (score >= 90) return { title: "掌握扎实，继续保持", text: "你在这场模拟考试中表现非常出色。可以重点回看少数错题，把细节打磨到位。" };
    if (score >= 80) return { title: "基础牢固，查漏补缺", text: "整体掌握不错。建议把错题与未答题的解析看透，再用章节练习补强薄弱环节。" };
    if (score >= 70) return { title: "整体不错，重点复盘", text: "基础已经建立。把错题涉及的知识点回到手册重新梳理一遍，提分空间很大。" };
    if (score >= 60) return { title: "已经入门，集中补弱", text: "先别急着刷更多题。对照学习报告找到低正确率章节，读一遍手册后再重练错题。" };
    return { title: "从头梳理，稳扎稳打", text: "一次模考不定义你。建议先按知识手册过一遍框架，再做章节练习，最后回来重新组卷。" };
  }

  function renderResult() {
    var exam = ui.resultExam;
    if (!exam) return renderHome();
    var r = exam.result || E.scoreExam(exam, BANK, C);
    var rating = resultRating(r.score);
    var mistakeItems = r.items.filter(function (x) { return x.status !== "correct"; });
    var currentFilter = ui.resultFilter || "mistakes";
    var shown = currentFilter === "all" ? r.items : currentFilter === "mistakes" ? mistakeItems : r.items.filter(function (x) { return x.correct; });
    var tabs = [["mistakes", "错题与未答", mistakeItems.length], ["all", "全部题目", r.totalQuestions], ["correct", "已答对", r.correctCount]].map(function (x) {
      return '<button type="button" class="filter-tab' + (currentFilter === x[0] ? " active" : "") + '" data-action="result-filter" data-filter="' + x[0] + '">' + x[1] + '<b>' + x[2] + '</b></button>';
    }).join("");
    var typeSummary = r.byType.map(function (t) {
      var acc = pct(t.correct, t.total);
      return '<div class="result-type type-' + t.id + '"><div class="rt-head"><span class="tag tag-' + t.id + '">' + TYPE_BY_ID[t.id].short + '</span><strong>' + t.correct + ' / ' + t.total + '<small> 题</small></strong></div><div class="rt-meter"><span style="width:' + acc + '%"></span></div><div class="rt-foot"><span>得分 <b>' + t.earned + '</b> / ' + t.possible + '</span><span>正确率 ' + acc + '%</span></div></div>';
    }).join("");
    var reviewCards = shown.map(function (it) {
      var q = QBYID[it.qid];
      if (!q) return "";
      var originalNo = exam.questionIds.indexOf(it.qid) + 1;
      var statusLabel = it.status === "correct" ? "答对" : it.status === "wrong" ? "答错" : "未作答";
      var statusIcon = it.status === "correct" ? "check" : it.status === "wrong" ? "close" : "alert";
      return '<article class="review-card status-' + it.status + '"><header class="review-head"><div class="review-meta">' + typeBadge(q.type) + '<span class="question-score">' + TYPE_BY_ID[q.type].perScore + ' 分</span><span class="meta-divider"></span><span class="chapter-ref">' + esc(chapterLabel(q.chapter)) + '</span><span class="review-topic">' + esc(q.topic || "") + '</span></div><div class="review-status"><span class="review-no">原卷第 ' + originalNo + ' 题</span><span class="status-badge">' + icon(statusIcon) + statusLabel + '</span></div></header>' +
        '<h3 class="review-stem">' + esc(q.stem) + '</h3>' + optionsReviewHTML(q, it.selected, "review") +
        '<div class="answer-compare"><span>你的答案 <b class="' + (it.correct ? "good" : "bad") + '">' + esc(answerLabel(q, it.selected)) + '</b></span><span>正确答案 <b class="good">' + esc(answerLabel(q, q.answer)) + '</b></span>' + (it.correct ? '' : '<span class="earned-zero">本题得分 <b>0</b> / ' + TYPE_BY_ID[q.type].perScore + '</span>') + '</div>' + explanationHTML(q) + '</article>';
    }).join("");
    var reviewEmpty = '<div class="review-empty">' + icon("check") + '<h3>' + (currentFilter === "mistakes" ? "太棒了，本次没有错题或未答题！" : "这个筛选下暂时没有题目") + '</h3><p>' + (currentFilter === "mistakes" ? "切换到“全部题目”可以查看每一题的解析。" : "") + '</p></div>';
    var labels = { "single": "单选", "multi": "多选", "judge": "判断" };
    return '<div class="view page result-view">' +
      '<section class="result-hero"><div class="result-left"><span class="eyebrow-light"><span></span>模拟考试报告 · ' + fullDate(exam.submittedAt) + '</span><div class="result-title-row"><div class="score-ring result-ring" style="--p:' + r.score + '"><div><strong>' + r.score + '</strong><span>分</span></div></div><div><h1>' + rating.title + '</h1><p>' + rating.text + '</p></div></div><div class="result-actions"><button type="button" class="btn btn-gold" data-action="new-exam">' + icon("refresh") + '再组一套题' + icon("arrowRight") + '</button><button type="button" class="btn btn-hero-ghost" data-action="retry-result-mistakes"' + (mistakeItems.length ? '' : ' disabled') + '>' + icon("pencil") + '重练本次错题（' + mistakeItems.length + '）</button><button type="button" class="btn btn-hero-link" data-nav="report">查看学习报告' + icon("arrowRight") + '</button></div></div>' +
      '<div class="result-numbers"><div><span>满分</span><strong>100</strong></div><div><span>答对</span><strong>' + r.correctCount + '</strong></div><div><span>答错</span><strong>' + r.wrongCount + '</strong></div><div><span>未作答</span><strong>' + r.unanswered + '</strong></div><div><span>用时</span><strong>' + formatDuration(exam.elapsedSec) + '</strong></div></div></section>' +
      '<section class="result-types">' + typeSummary + '</section>' +
      '<div class="review-header"><div><span class="section-kicker">QUESTION REVIEW</span><h2>逐题回看</h2><p>错题已自动收进错题本。绿色为正确答案，红色为你的错误选择；每题均有参考答案与出处，精讲题库附详细考点解析。</p></div><div class="filter-tabs" role="tablist" aria-label="筛选解析">' + tabs + '</div></div>' +
      '<div class="review-list" id="review-list">' + (shown.length ? reviewCards : reviewEmpty) + '</div>' +
      '<div class="result-bottom"><button type="button" class="btn btn-outline" data-action="new-exam">' + icon("refresh") + '再组一套新题</button><button type="button" class="btn btn-ghost" data-nav="home">' + icon("home") + '返回首页</button></div>' +
    '</div>';
  }

  /* ------------------------------ 视图调度与事件 ------------------------------ */

  function render(preserveScroll) {
    var y = window.scrollY;
    var html;
    switch (ui.view) {
      case "exam": html = renderExam(); break;
      case "handbook": html = renderHandbook(); break;
      case "practice": html = renderPractice(); break;
      case "wrong": html = renderWrong(); break;
      case "report": html = renderReport(); break;
      case "result": html = renderResult(); break;
      default: html = renderHome();
    }
    mainEl.innerHTML = html;
    mainEl.dataset.view = ui.view;
    updateChrome();
    if (preserveScroll) window.scrollTo(0, y);
  }

  function updateChrome() {
    var activeNav = { home: "home", handbook: "handbook", practice: "practice", wrong: "wrong", report: "report", exam: "", result: "" }[ui.view];
    document.querySelectorAll(".nav-item").forEach(function (b) { b.classList.toggle("active", b.dataset.nav === activeNav); });
    var badge = document.getElementById("nav-wrong-badge");
    var n = activeWrongCount();
    if (badge) { badge.hidden = n === 0; badge.textContent = n > 99 ? "99+" : String(n); }
  }

  function go(view) {
    if (view === "result") { if (!ui.resultExam) view = "home"; }
    ui.view = view;
    render();
    window.scrollTo(0, 0);
  }

  function resetWrongFilter() { ui.wrongFilter = { chapter: "all", type: "all" }; render(); }

  function exportData() {
    try {
      var blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), app: "习概研习室", data: saved }, null, 2)], { type: "application/json;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      var d = new Date();
      a.href = url;
      a.download = "习概学习数据-" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + ".json";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      toast("学习数据已导出");
    } catch (err) { toast("导出失败，请检查浏览器下载权限"); }
  }

  function onClick(e) {
    var modalBackdrop = e.target.classList && e.target.classList.contains("modal-backdrop") ? e.target : null;
    if (modalBackdrop) { closeModal(); return; }
    var el = e.target.closest ? e.target.closest("[data-action],[data-nav]") : null;
    if (!el) return;
    if (el.dataset.nav) {
      var target = el.dataset.nav;
      if (target === "practice" && ui.view === "exam") { toast("考试进度已暂存，请先交卷或点击“暂存退出”"); return; }
      if (ui.view === "exam" && target !== "exam") { toast("考试进度已暂存，可从首页继续作答"); }
      go(target);
      return;
    }
    var action = el.dataset.action;
    switch (action) {
      case "set-bank":
        saved.preferences.bankMode = normalizeBankMode(el.dataset.bank);
        persist();
        if (ui.view === "practice") ui.practice = null;
        render();
        toast("抽题来源已切换为“" + BANK_LABELS[saved.preferences.bankMode] + "”");
        break;
      case "start-exam": beginExam(); break;
      case "resume-exam": if (saved.activeExam && !saved.activeExam.submitted) { ui.view = "exam"; render(); window.scrollTo(0, 0); } break;
      case "new-exam":
        if (saved.activeExam && !saved.activeExam.submitted) {
          openModal({ title: "放弃当前考试并重新组卷？", body: "<p>当前未交卷的答题进度会被放弃，并且不会计入历史成绩。</p><p class='modal-muted'>错题本与已提交的历史成绩不受影响。</p>", confirmLabel: "放弃并重新组卷", cancelLabel: "继续当前考试", danger: true, onConfirm: function () { beginExam(); } });
        } else { beginExam(); }
        break;
      case "review-last": if (saved.history[0]) { ui.resultExam = saved.history[0]; ui.resultFilter = (ui.resultExam.result.wrongCount + ui.resultExam.result.unanswered) > 0 ? "mistakes" : "all"; go("result"); } break;
      case "review-exam": {
        var found = saved.history.filter(function (x) { return x.id === el.dataset.id; })[0];
        if (found) { ui.resultExam = found; ui.resultFilter = (found.result.wrongCount + found.result.unanswered) > 0 ? "mistakes" : "all"; go("result"); }
        break;
      }
      case "select-chapter": if (CHAPTERS[el.dataset.chapter]) { ui.handbookChapter = el.dataset.chapter; go("handbook"); } break;
      case "practice-chapter": {
        var ch = el.dataset.chapter;
        beginPractice({ chapter: ch, type: "all", count: "all", label: chapterLabel(ch) + " · 章节练习" });
        break;
      }
      case "start-practice": beginPractice({ chapter: ui.practiceSetup.chapter, type: ui.practiceSetup.type, count: ui.practiceSetup.count, label: "自定义随机练习" }); break;
      case "practice-option": selectPracticeOption(Number(el.dataset.index)); break;
      case "check-practice": checkPracticeAnswer(); break;
      case "next-practice": nextPracticeQuestion(); break;
      case "practice-goto": {
        var pg = ui.practice; var gi = Number(el.dataset.index);
        if (pg && gi <= pg.index && gi >= 0) { pg.index = gi; pg.selected = []; pg.checked = false; pg.isCorrect = null; render(); window.scrollTo(0, 0); }
        break;
      }
      case "exit-practice":
        ui.practice = null; go("practice");
        break;
      case "practice-again": {
        var old = ui.practice; if (!old) break;
        if (old.origin === "wrong" || old.origin === "result") {
          var ids = old.origin === "result" && old.originIds ? old.originIds.filter(function (id) { return !!saved.wrongBook[id]; }) : wrongList(old.filter).map(function (x) { return x.qid; });
          if (!ids.length) { toast("错题本中已没有符合范围的题目"); ui.practice = null; go("wrong"); break; }
          beginPractice({ ids: ids, origin: "wrong", label: old.label, filter: old.filter });
        } else {
          beginPractice({ chapter: old.filter.chapter, type: old.filter.type, count: old.filter.count, label: old.label });
        }
        break;
      }
      case "practice-setup": ui.practice = null; render(); window.scrollTo(0, 0); break;
      case "exam-option": selectExamOption(Number(el.dataset.index)); break;
      case "exam-prev": { var ex = currentExam(); if (ex) gotoExamQuestion(Math.max(0, ex.currentIndex - 1)); break; }
      case "exam-next": {
        var en = currentExam(); if (!en) break;
        if (en.currentIndex >= en.questionIds.length - 1) requestSubmitExam(); else gotoExamQuestion(en.currentIndex + 1);
        break;
      }
      case "exam-goto": gotoExamQuestion(Number(el.dataset.index)); break;
      case "toggle-flag": {
        var ef = currentExam(); if (!ef) break; var fq = ef.questionIds[ef.currentIndex]; ef.flagged = ef.flagged || {}; ef.flagged[fq] = !ef.flagged[fq]; persist();
        var flagBtn = document.querySelector(".exam-view .flag-btn");
        if (flagBtn) { var flaggedNow = !!ef.flagged[fq]; flagBtn.classList.toggle("is-on", flaggedNow); flagBtn.setAttribute("aria-pressed", String(flaggedNow)); flagBtn.innerHTML = icon("flag") + (flaggedNow ? "已标记" : "标记"); }
        updateExamChrome();
        break;
      }
      case "exam-submit": requestSubmitExam(); break;
      case "exam-exit": persist(); ui.view = "home"; render(); window.scrollTo(0, 0); toast("考试进度已暂存，可随时继续"); break;
      case "modal-cancel": closeModal(); break;
      case "modal-confirm": { var m = ui.modal; if (!m) break; ui.modal = null; renderModal(); if (m.onConfirm) m.onConfirm(); break; }
      case "modal-backdrop": break;
      case "result-filter": ui.resultFilter = el.dataset.filter; render(); document.getElementById("review-list").scrollIntoView({ behavior: "smooth", block: "start" }); break;
      case "retry-result-mistakes": if (ui.resultExam) { var ids2 = ui.resultExam.result.items.filter(function (x) { return !x.correct; }).map(function (x) { return x.qid; }); beginPractice({ ids: ids2, origin: "result", label: "本次模考 · 错题重练" }); } break;
      case "start-wrong-practice": startWrongPractice(wrongList(ui.wrongFilter).map(function (x) { return x.qid; }), "错题本 · 集中重练"); break;
      case "retry-one": if (el.dataset.qid && saved.wrongBook[el.dataset.qid]) beginPractice({ ids: [el.dataset.qid], origin: "wrong", label: "错题重做" }); break;
      case "remove-wrong": {
        var rid = el.dataset.qid; if (rid && saved.wrongBook[rid]) { delete saved.wrongBook[rid]; persist(); toast("已移出错题本，继续保持"); if (ui.view === "wrong") render(true); else if (ui.view === "practice") { var masteredBtn = document.querySelector(".practice-view .mastered-btn"); if (masteredBtn) masteredBtn.remove(); updateChrome(); } }
        break;
      }
      case "reset-wrong-filter": resetWrongFilter(); break;
      case "clear-wrong":
        if (!activeWrongCount()) break;
        openModal({ title: "清空全部错题？", body: "<p>将移除错题本中的 <strong>" + activeWrongCount() + "</strong> 道题，历史成绩和正确率统计不会受影响。</p><p class='modal-muted'>此操作无法撤销。</p>", confirmLabel: "确认清空错题本", cancelLabel: "保留", danger: true, onConfirm: function () { saved.wrongBook = {}; persist(); ui.wrongFilter = { chapter: "all", type: "all" }; render(); toast("错题本已清空"); } });
        break;
      case "export-data": exportData(); break;
      case "reset-data":
        openModal({ title: "重置全部学习数据？", body: "<p>将会清除：模拟考试记录、正在暂存的考试、错题本、题型与章节正确率统计。</p><p class='modal-muted'>此操作无法撤销。题库、知识手册和导出的备份文件不受影响。</p>", confirmLabel: "确认重置全部数据", cancelLabel: "取消", danger: true, onConfirm: function () { saved = freshState(); persist(); ui.practice = null; ui.resultExam = null; ui.wrongFilter = { chapter: "all", type: "all" }; ui.view = "home"; render(); window.scrollTo(0, 0); toast("学习数据已重置"); } });
        break;
      default: break;
    }
  }

  function onChange(e) {
    var t = e.target;
    if (!t || !t.id) return;
    if (t.id === "practice-chapter") { ui.practiceSetup.chapter = t.value; render(true); }
    else if (t.id === "practice-type") { ui.practiceSetup.type = t.value; render(true); }
    else if (t.id === "practice-count") { ui.practiceSetup.count = t.value; render(true); }
    else if (t.id === "wrong-chapter") { ui.wrongFilter.chapter = t.value; render(); }
    else if (t.id === "wrong-type") { ui.wrongFilter.type = t.value; render(); }
  }

  function onKeyDown(e) {
    if (ui.modal) { if (e.key === "Escape") closeModal(); return; }
    if (e.isComposing) return;
    var tag = (e.target && e.target.tagName) || "";
    if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
    var nativeActivation = (tag === "BUTTON" || tag === "A") && (e.key === "Enter" || e.key === " ");
    if (ui.view === "practice" && ui.practice && !ui.practice.finished && !e.ctrlKey && !e.metaKey && !e.altKey) {
      var pp = ui.practice; var pq = QBYID[pp.ids[pp.index]];
      var pnum = -1;
      if (/^[1-6]$/.test(e.key)) pnum = Number(e.key) - 1;
      else if (/^[a-fA-F]$/.test(e.key)) pnum = "abcdef".indexOf(e.key.toLowerCase());
      if (pnum >= 0 && pnum < pq.options.length) { e.preventDefault(); selectPracticeOption(pnum); return; }
      if (e.key === "Enter" && !nativeActivation) {
        e.preventDefault();
        if (pp.checked) nextPracticeQuestion(); else if (pp.selected.length) checkPracticeAnswer();
        return;
      }
    }
    if (ui.view === "exam" && saved.activeExam && !saved.activeExam.submitted && !e.ctrlKey && !e.metaKey && !e.altKey) {
      var ex = saved.activeExam; var q = QBYID[ex.questionIds[ex.currentIndex]];
      var num = -1;
      if (/^[1-6]$/.test(e.key)) num = Number(e.key) - 1;
      else if (/^[a-fA-F]$/.test(e.key)) num = "abcdef".indexOf(e.key.toLowerCase());
      if (num >= 0 && num < q.options.length) { e.preventDefault(); selectExamOption(num); return; }
      if (e.key === "ArrowLeft") { e.preventDefault(); gotoExamQuestion(Math.max(0, ex.currentIndex - 1)); return; }
      if (e.key === "ArrowRight") { e.preventDefault(); if (ex.currentIndex >= ex.questionIds.length - 1) requestSubmitExam(); else gotoExamQuestion(ex.currentIndex + 1); return; }
      if (e.key === "Enter" && !nativeActivation) { e.preventDefault(); if (ex.currentIndex >= ex.questionIds.length - 1) requestSubmitExam(); else gotoExamQuestion(ex.currentIndex + 1); return; }
    }
  }

  function tick() {
    if (ui.view === "exam") {
      var exam = saved.activeExam;
      var el = document.getElementById("exam-timer");
      if (exam && !exam.submitted && el) el.textContent = formatDuration((Date.now() - exam.startedAt) / 1000);
    }
  }

  /* ------------------------------ 启动 ------------------------------ */

  function initChrome() {
    document.querySelectorAll(".nav-item[data-nav]").forEach(function (b) {
      var name = b.dataset.navIcon;
      if (name && !b.querySelector(".nav-icon")) { b.insertAdjacentHTML("afterbegin", icon(name, "nav-icon")); }
    });
    document.querySelectorAll(".nav-item").forEach(function (b) { b.setAttribute("aria-label", b.textContent.trim()); });
    var stored = persist();
    if (!stored) toast("浏览器限制了本地存储，本次学习进度可能无法在刷新后保留");
  }

  document.addEventListener("click", onClick);
  document.addEventListener("change", onChange);
  document.addEventListener("keydown", onKeyDown);
  setInterval(tick, 1000);
  initChrome();
  render();
})();
