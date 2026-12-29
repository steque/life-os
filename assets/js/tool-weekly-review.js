/* 每周复盘工具 */
(function () {
  "use strict";

  var LS = window.LifeOS;
  var store = LS.store;
  var util = LS.util;
  var esc = util.escapeHtml;
  var KEY = "weekly-review.weeks";

  var QUESTIONS = [
    { q: "本周最重要的成果是什么？", hint: "写下 2—3 件你真正完成、并且在乎的事，不必是大事。" },
    { q: "哪些事情真正推动了目标？", hint: "对照本周的重点目标，看看哪些行动带来了实际进展。" },
    { q: "哪些时间被浪费了？", hint: "诚实地记录，不批评自己，只描述事实与情境。" },
    { q: "精力状态如何？", hint: "睡眠、情绪和专注度怎么样？什么时候能量最高，什么时候最低？" },
    { q: "哪些事情没有完成？原因是什么？", hint: "区分「没时间」「不想做」「计划不合理」和「被突发事件打断」。" },
    { q: "本周学到了什么？", hint: "一条经验、一个认知，或者一个下次可以复用的做法。" },
    { q: "下周最重要的三件事是什么？", hint: "只写三件，按重要性排序。" },
    { q: "有什么事情应该停止做？", hint: "一个消耗你但产出很低的活动、承诺或习惯。" },
  ];

  function emptyAnswers() {
    return ["", "", "", "", "", "", "", ""];
  }

  function sanitizeWeeks(raw) {
    var out = {};
    if (!raw || typeof raw !== "object") return out;
    Object.keys(raw).forEach(function (k) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) return;
      var src = raw[k];
      var answers = emptyAnswers();
      if (src && Array.isArray(src.answers)) {
        for (var i = 0; i < 8; i++) answers[i] = typeof src.answers[i] === "string" ? src.answers[i] : "";
      }
      out[k] = { answers: answers, updatedAt: src && src.updatedAt ? String(src.updatedAt) : "" };
    });
    return out;
  }

  function mondayOf(date) {
    var d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    var day = d.getDay();
    var diff = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + diff);
    return d;
  }

  function addDays(date, n) {
    var d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    d.setDate(d.getDate() + n);
    return d;
  }

  function iso(d) {
    return util.isoDate(d);
  }

  function shortDate(d) {
    return d.getMonth() + 1 + "月" + d.getDate() + "日";
  }

  function rangeLabel(monday) {
    var end = addDays(monday, 6);
    return monday.getFullYear() + " 年 " + shortDate(monday) + " — " + shortDate(end);
  }

  var today = new Date();
  var todayIso = iso(today);
  var thisMonday = mondayOf(today);

  var state = {
    weeks: sanitizeWeeks(store.read(KEY, {})),
    monday: new Date(thisMonday.getFullYear(), thisMonday.getMonth(), thisMonday.getDate()),
  };

  var els = {
    label: document.querySelector("[data-wr-label]"),
    range: document.querySelector("[data-wr-range]"),
    steplabel: document.querySelector("[data-wr-steplabel]"),
    questions: document.querySelector("[data-wr-questions]"),
    bar: document.querySelector("[data-wr-bar]"),
    count: document.querySelector("[data-wr-count]"),
    saved: document.querySelector("[data-wr-saved]"),
    history: document.querySelector("[data-wr-history]"),
  };

  function weekKey(d) {
    return iso(d || state.monday);
  }

  function getWeek() {
    var k = weekKey();
    if (!state.weeks[k]) state.weeks[k] = { answers: emptyAnswers(), updatedAt: "" };
    return state.weeks[k];
  }

  var saveTimer = null;
  function saveDebounced() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      saveNow();
    }, 500);
  }

  function saveNow() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    var w = getWeek();
    w.updatedAt = new Date().toISOString();
    store.write(KEY, state.weeks);
    var d = new Date(w.updatedAt);
    els.saved.textContent = "已保存 " + util.pad(d.getHours()) + ":" + util.pad(d.getMinutes());
  }

  function answeredCount(answers) {
    return answers.filter(function (a) {
      return a && a.trim();
    }).length;
  }

  function renderQuestions() {
    var w = getWeek();
    els.questions.innerHTML = QUESTIONS.map(function (item, i) {
      var val = w.answers[i] || "";
      return (
        '<div class="wr-q' + (val.trim() ? " is-answered" : "") + '" data-wr-item="' + i + '">' +
        '<div class="wr-q-head"><span class="wr-q-no">' + (i + 1) + "</span>" +
        '<div><label class="wr-q-label" for="wrq' + i + '">' + esc(item.q) + '<span class="wr-q-hint">' + esc(item.hint) + "</span></label></div></div>" +
        '<textarea class="textarea" id="wrq' + i + '" data-wr-q="' + i + '" placeholder="在这里写下你的复盘……" aria-label="' + esc(item.q) + '">' + esc(val) + "</textarea>" +
        "</div>"
      );
    }).join("");
  }

  function updateProgress() {
    var w = getWeek();
    var n = answeredCount(w.answers);
    els.count.textContent = String(n);
    els.bar.style.width = (n / 8) * 100 + "%";
  }

  function renderHead() {
    var start = state.monday;
    var curKey = weekKey();
    var nowKey = weekKey(thisMonday);
    els.label.textContent = start.getFullYear() + " 年 " + shortDate(start) + " — " + shortDate(addDays(start, 6));
    els.range.textContent = "回答下面八个问题，把这一周的经验变成下一周的调整。";
    els.steplabel.textContent = curKey === nowKey ? "本周" : curKey < nowKey ? "过去的一周" : "未来的一周";
    var w = getWeek();
    if (w.updatedAt) {
      var d = new Date(w.updatedAt);
      els.saved.textContent = isNaN(d.getTime()) ? "已保存" : "已保存 " + util.pad(d.getHours()) + ":" + util.pad(d.getMinutes());
    } else {
      els.saved.textContent = "尚未填写";
    }
  }

  function renderHistory() {
    var keys = Object.keys(state.weeks)
      .filter(function (k) {
        return answeredCount(state.weeks[k].answers) > 0;
      })
      .sort(function (a, b) {
        return b.localeCompare(a);
      });
    var curKey = weekKey();
    if (!keys.length) {
      els.history.innerHTML = '<p style="font-size:13px;color:var(--ink-500);line-height:1.7">完成第一次复盘并输入内容后，这里会出现按周保存的历史记录，方便你随时回看。</p>';
      return;
    }
    els.history.innerHTML = keys
      .slice(0, 12)
      .map(function (k) {
        var parts = k.split("-").map(Number);
        var monday = new Date(parts[0], parts[1] - 1, parts[2]);
        var w = state.weeks[k];
        return (
          '<div class="wr-history-item' + (k === curKey ? " is-current" : "") + '">' +
          "<div><button type=\"button\" data-wr-open=\"" + k + "\">" + rangeLabel(monday) + '</button><span class="sub">已回答 ' + answeredCount(w.answers) + " / 8 · " + (k === curKey ? "当前查看" : "点击打开") + "</span></div>" +
          "</div>"
        );
      })
      .join("");
  }

  function renderAll() {
    renderHead();
    renderQuestions();
    updateProgress();
    renderHistory();
  }

  function switchWeek(offsetDays) {
    saveNow();
    state.monday = addDays(state.monday, offsetDays);
    renderAll();
  }

  function toMarkdown() {
    var w = getWeek();
    var start = state.monday;
    var end = addDays(start, 6);
    var lines = [];
    lines.push("# 每周复盘 · " + rangeLabel(start));
    lines.push("");
    lines.push("- 日期范围：" + iso(start) + " 至 " + iso(end));
    lines.push("- 导出时间：" + iso(today) + " " + util.pad(today.getHours()) + ":" + util.pad(today.getMinutes()));
    lines.push("");
    QUESTIONS.forEach(function (item, i) {
      var ans = (w.answers[i] || "").trim();
      lines.push("## " + (i + 1) + ". " + item.q);
      lines.push("");
      lines.push(ans ? ans : "（未填写）");
      lines.push("");
    });
    return lines.join("\n");
  }

  /* ---------------- 事件 ---------------- */
  document.querySelector("[data-wr-prev]").addEventListener("click", function () {
    switchWeek(-7);
  });
  document.querySelector("[data-wr-next]").addEventListener("click", function () {
    switchWeek(7);
  });
  document.querySelector("[data-wr-today]").addEventListener("click", function () {
    saveNow();
    state.monday = new Date(thisMonday.getFullYear(), thisMonday.getMonth(), thisMonday.getDate());
    renderAll();
    util.toast("已回到本周");
  });

  els.questions.addEventListener("input", function (e) {
    var ta = e.target.closest("[data-wr-q]");
    if (!ta) return;
    var idx = Number(ta.getAttribute("data-wr-q"));
    var w = getWeek();
    w.answers[idx] = ta.value;
    var item = ta.closest("[data-wr-item]");
    if (item) item.classList.toggle("is-answered", !!ta.value.trim());
    updateProgress();
    els.saved.textContent = "正在保存…";
    saveDebounced();
  });

  document.querySelector("[data-wr-export]").addEventListener("click", function () {
    saveNow();
    util.download("weekly-review-" + weekKey() + ".md", toMarkdown(), "text/markdown;charset=utf-8");
    util.toast("Markdown 文件已导出");
  });

  document.querySelector("[data-wr-copy]").addEventListener("click", function () {
    saveNow();
    var text = toMarkdown();
    var done = function () {
      util.toast("Markdown 已复制到剪贴板");
    };
    var fallback = function () {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        done();
      } catch (err) {
        util.toast("复制失败，请使用「导出 Markdown」");
      }
      document.body.removeChild(ta);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else {
      fallback();
    }
  });

  document.querySelector("[data-wr-clearweek]").addEventListener("click", function () {
    if (!window.confirm("确定清空这一周填写的全部复盘内容吗？")) return;
    var k = weekKey();
    delete state.weeks[k];
    store.write(KEY, state.weeks);
    saveTimer = null;
    renderAll();
    util.toast("本周内容已清空");
  });

  els.history.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-wr-open]");
    if (!btn) return;
    var k = btn.getAttribute("data-wr-open");
    var parts = k.split("-").map(Number);
    saveNow();
    state.monday = new Date(parts[0], parts[1] - 1, parts[2]);
    renderAll();
  });

  LS.initDataBar({
    filePrefix: "weekly-review",
    exportData: function () {
      saveNow();
      return { tool: "weekly-review", exportedAt: new Date().toISOString(), weeks: state.weeks };
    },
    importData: function (data) {
      var weeks = data && data.weeks ? data.weeks : data;
      state.weeks = sanitizeWeeks(weeks || {});
      store.write(KEY, state.weeks);
    },
    clearData: function () {
      state.weeks = {};
      store.remove(KEY);
    },
    onChange: function () {
      renderAll();
    },
  });

  renderAll();
})();
