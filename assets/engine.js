/* 纯逻辑引擎：随机组卷、判分、题型/章节统计。可在浏览器或 Node 中加载。 */
(function (root) {
  "use strict";

  var TYPE_KEYS = { single: "s", multi: "m", judge: "j" };

  function shuffle(items, rng) {
    rng = rng || Math.random;
    var a = items.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function sample(items, n, rng) {
    if (n > items.length) throw new Error("题库数量不足：" + n + " > " + items.length);
    return shuffle(items, rng).slice(0, n);
  }

  function normalizeAnswer(answer) {
    var seen = {};
    return (Array.isArray(answer) ? answer : []).filter(function (n) {
      var ok = Number.isInteger(n) && n >= 0 && !seen[n];
      seen[n] = true;
      return ok;
    }).sort(function (a, b) { return a - b; });
  }

  function sameAnswer(a, b) {
    a = normalizeAnswer(a); b = normalizeAnswer(b);
    return a.length === b.length && a.every(function (v, i) { return v === b[i]; });
  }

  function isCorrect(q, selected) {
    var sel = normalizeAnswer(selected);
    return sel.length > 0 && sameAnswer(sel, q.answer);
  }

  /**
   * 严格按 config.blueprint：每一行指定章节的单选、多选、判断题抽取数量。
   * 返回的题目按题型分组（单选在前、多选居中、判断在后），各题型内部随机排序。
   */
  function createExam(bank, config, rng, now) {
    rng = rng || Math.random;
    now = now || Date.now();
    var questionIds = [];
    Object.keys(TYPE_KEYS).forEach(function (type) {
      var key = TYPE_KEYS[type];
      var picked = [];
      config.blueprint.forEach(function (row) {
        var count = row[key] || 0;
        if (!count) return;
        var pool = bank.filter(function (q) { return q.chapter === row.id && q.type === type; });
        if (pool.length < count) {
          throw new Error("题库不足：" + row.label + " " + type + " 需要 " + count + " 题，现有 " + pool.length + " 题");
        }
        picked = picked.concat(sample(pool, count, rng).map(function (q) { return q.id; }));
      });
      questionIds = questionIds.concat(shuffle(picked, rng));
    });
    var nonce = Math.floor(rng() * 1e9).toString(36);
    return {
      id: "exam-" + now + "-" + nonce,
      createdAt: now,
      startedAt: now,
      submitted: false,
      questionIds: questionIds,
      answers: {},
      flagged: {},
      currentIndex: 0
    };
  }

  /** 交卷后用题库答案计算分数；多选采用“多选、少选、错选均不得分”。 */
  function scoreExam(exam, bank, config) {
    var qById = {};
    bank.forEach(function (q) { qById[q.id] = q; });
    var typeInfo = {};
    config.paper.types.forEach(function (t) {
      typeInfo[t.id] = { id: t.id, name: t.name, perScore: t.perScore, total: 0, correct: 0, earned: 0, possible: 0 };
    });
    var chapterInfo = {};
    config.blueprint.forEach(function (row) {
      chapterInfo[row.id] = { id: row.id, label: row.label, total: 0, correct: 0, earned: 0, possible: 0 };
    });
    var items = [];
    var earned = 0;
    var correctCount = 0;
    exam.questionIds.forEach(function (qid) {
      var q = qById[qid];
      if (!q) throw new Error("找不到题目：" + qid);
      var selected = normalizeAnswer(exam.answers && exam.answers[qid]);
      var ok = selected.length > 0 && sameAnswer(selected, q.answer);
      var status = !selected.length ? "unanswered" : (ok ? "correct" : "wrong");
      var ti = typeInfo[q.type];
      var ci = chapterInfo[q.chapter];
      var per = ti.perScore;
      ti.total += 1; ti.possible += per; ci.total += 1; ci.possible += per;
      if (ok) {
        ti.correct += 1; ti.earned += per; ci.correct += 1; ci.earned += per;
        earned += per; correctCount += 1;
      }
      items.push({ qid: qid, chapter: q.chapter, type: q.type, selected: selected, correctAnswer: normalizeAnswer(q.answer), correct: ok, status: status });
    });
    var totalQuestions = exam.questionIds.length;
    return {
      score: earned,
      totalScore: config.paper.totalScore,
      correctCount: correctCount,
      wrongCount: items.filter(function (x) { return x.status === "wrong"; }).length,
      unanswered: items.filter(function (x) { return x.status === "unanswered"; }).length,
      totalQuestions: totalQuestions,
      byType: config.paper.types.map(function (t) { return typeInfo[t.id]; }),
      byChapter: config.blueprint.map(function (row) { return chapterInfo[row.id]; }),
      items: items
    };
  }

  function formatAnswer(q, indices) {
    indices = normalizeAnswer(indices);
    if (!indices.length) return "未作答";
    return indices.map(function (i) { return String.fromCharCode(65 + i); }).join("、");
  }

  root.XG_ENGINE = {
    shuffle: shuffle,
    sample: sample,
    normalizeAnswer: normalizeAnswer,
    sameAnswer: sameAnswer,
    isCorrect: isCorrect,
    createExam: createExam,
    scoreExam: scoreExam,
    formatAnswer: formatAnswer
  };
})(typeof window !== "undefined" ? window : globalThis);
