/* 每周计划工具 */
(function () {
  "use strict";

  var LS = window.LifeOS;
  var store = LS.store;
  var util = LS.util;
  var esc = util.escapeHtml;
  var KEY = "weekly-planner.weeks";
  var DAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
  var ICON_CHECK = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7"/></svg>';

  function emptyMit() {
    return { text: "", done: false };
  }

  function emptyWeek() {
    return {
      focus: ["", "", ""],
      events: "",
      days: [0, 1, 2, 3, 4, 5, 6].map(function () {
        return { mits: [emptyMit(), emptyMit(), emptyMit()] };
      }),
      summary: "",
      updatedAt: "",
    };
  }

  function sanitizeWeek(w) {
    var base = emptyWeek();
    if (!w || typeof w !== "object") return base;
    if (Array.isArray(w.focus)) {
      for (var i = 0; i < 3; i++) base.focus[i] = typeof w.focus[i] === "string" ? w.focus[i] : "";
    }
    base.events = typeof w.events === "string" ? w.events : "";
    base.summary = typeof w.summary === "string" ? w.summary : "";
    base.updatedAt = typeof w.updatedAt === "string" ? w.updatedAt : "";
    if (Array.isArray(w.days)) {
      for (var d = 0; d < 7; d++) {
        var src = w.days[d];
        if (src && Array.isArray(src.mits)) {
          for (var m = 0; m < 3; m++) {
            var it = src.mits[m];
            if (it && typeof it === "object") {
              base.days[d].mits[m] = { text: typeof it.text === "string" ? it.text : "", done: !!it.done };
            }
          }
        }
      }
    }
    return base;
  }

  function sanitizeWeeks(raw) {
    var out = {};
    if (!raw || typeof raw !== "object") return out;
    Object.keys(raw).forEach(function (k) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k)) out[k] = sanitizeWeek(raw[k]);
    });
    return out;
  }

  /* ---------------- 日期工具 ---------------- */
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

  var today = new Date();
  var thisMonday = mondayOf(today);

  var state = {
    weeks: sanitizeWeeks(store.read(KEY, {})),
    monday: new Date(thisMonday.getFullYear(), thisMonday.getMonth(), thisMonday.getDate()),
  };

  var els = {
    label: document.querySelector("[data-wp-label]"),
    range: document.querySelector("[data-wp-range]"),
    steplabel: document.querySelector("[data-wp-steplabel]"),
    stats: document.querySelector("[data-wp-stats]"),
    focus: document.querySelector("[data-wp-focus]"),
    events: document.querySelector("[data-wp-events]"),
    summary: document.querySelector("[data-wp-summary]"),
    days: document.querySelector("[data-wp-days]"),
  };

  function weekKey(d) {
    return iso(d || state.monday);
  }

  function getWeek() {
    var k = weekKey();
    if (!state.weeks[k]) state.weeks[k] = emptyWeek();
    return state.weeks[k];
  }

  var saveTimer = null;
  function saveDebounced() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      getWeek().updatedAt = new Date().toISOString();
      store.write(KEY, state.weeks);
    }, 400);
  }

  function saveNow() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    getWeek().updatedAt = new Date().toISOString();
    store.write(KEY, state.weeks);
  }

  /* ---------------- 渲染 ---------------- */
  function renderHead() {
    var start = state.monday;
    var end = addDays(start, 6);
    var nowKey = weekKey(thisMonday);
    var curKey = weekKey();
    els.label.textContent = start.getFullYear() + " 年 " + shortDate(start) + " — " + shortDate(end);
    els.range.textContent = "本周重点 · 每日三件最重要的事 · 完成状态";
    els.steplabel.textContent = curKey === nowKey ? "本周" : curKey < nowKey ? "过去的一周" : "未来的一周";
  }

  function renderFocus() {
    var w = getWeek();
    els.focus.innerHTML = [0, 1, 2]
      .map(function (i) {
        return (
          '<div class="wp-focus-item">' +
          '<span class="wp-focus-no">0' + (i + 1) + "</span>" +
          '<input class="input" type="text" maxlength="80" value="' + esc(w.focus[i]) + '" data-focus="' + i + '" placeholder="' + ["本周最想推进的一件事", "第二重要的目标", "如果只完成一件也算成功的事"][i] + '" aria-label="本周重点目标 ' + (i + 1) + '">' +
          "</div>"
        );
      })
      .join("");
    els.events.value = w.events;
    els.summary.value = w.summary;
  }

  function renderDays() {
    var w = getWeek();
    var todayIso = iso(today);
    els.days.innerHTML = [0, 1, 2, 3, 4, 5, 6]
      .map(function (d) {
        var date = addDays(state.monday, d);
        var dateIso = iso(date);
        var isToday = dateIso === todayIso;
        var mits = w.days[d].mits
          .map(function (m, i) {
            return (
              '<div class="wp-mit-row' + (m.done ? " is-done" : "") + '">' +
              '<button class="wp-mit-check' + (m.done ? " is-checked" : "") + '" type="button" data-mit-check="' + d + "-" + i + '" aria-label="' + (m.done ? "标记为未完成" : "标记为已完成") + '">' + ICON_CHECK + "</button>" +
              '<input type="text" maxlength="70" value="' + esc(m.text) + '" data-mit-text="' + d + "-" + i + '" placeholder="最重要的事 ' + (i + 1) + '" aria-label="' + DAYS[d] + " 最重要的事 " + (i + 1) + '">' +
              "</div>"
            );
          })
          .join("");
        return (
          '<div class="wp-day' + (isToday ? " is-today" : "") + '">' +
          '<div class="wp-day-head"><span class="wp-day-name">' + DAYS[d] + (isToday ? " · 今天" : "") + '</span><span class="wp-day-date">' + shortDate(date) + "</span></div>" +
          '<div class="wp-mit">' + mits + "</div>" +
          "</div>"
        );
      })
      .join("");
  }

  function computeStats() {
    var w = getWeek();
    var planned = 0;
    var done = 0;
    w.days.forEach(function (day) {
      day.mits.forEach(function (m) {
        if (m.text.trim()) planned++;
        if (m.done && m.text.trim()) done++;
      });
    });
    var rate = planned ? Math.round((done / planned) * 100) : 0;
    return { planned: planned, done: done, rate: rate };
  }

  function renderStats() {
    var s = computeStats();
    els.stats.innerHTML =
      '<div class="stat-card"><div class="stat-value">' + s.planned + '</div><div class="stat-label">已安排的重点事项</div></div>' +
      '<div class="stat-card"><div class="stat-value">' + s.done + '</div><div class="stat-label">已完成</div></div>' +
      '<div class="stat-card"><div class="stat-value">' + s.rate + '<small>%</small></div><div class="stat-label">完成率</div></div>';
  }

  function renderAll() {
    renderHead();
    renderFocus();
    renderDays();
    renderStats();
  }

  function switchWeek(offsetDays) {
    saveNow();
    state.monday = addDays(state.monday, offsetDays);
    renderAll();
  }

  /* ---------------- 事件 ---------------- */
  document.querySelector("[data-wp-prev]").addEventListener("click", function () {
    switchWeek(-7);
  });
  document.querySelector("[data-wp-next]").addEventListener("click", function () {
    switchWeek(7);
  });
  document.querySelector("[data-wp-today]").addEventListener("click", function () {
    saveNow();
    state.monday = new Date(thisMonday.getFullYear(), thisMonday.getMonth(), thisMonday.getDate());
    renderAll();
    util.toast("已回到本周");
  });

  els.focus.addEventListener("input", function (e) {
    var input = e.target.closest("[data-focus]");
    if (!input) return;
    var idx = Number(input.getAttribute("data-focus"));
    getWeek().focus[idx] = input.value;
    saveDebounced();
  });

  els.events.addEventListener("input", function () {
    getWeek().events = els.events.value;
    saveDebounced();
  });

  els.summary.addEventListener("input", function () {
    getWeek().summary = els.summary.value;
    saveDebounced();
  });

  els.days.addEventListener("input", function (e) {
    var input = e.target.closest("[data-mit-text]");
    if (!input) return;
    var parts = input.getAttribute("data-mit-text").split("-");
    var d = Number(parts[0]);
    var i = Number(parts[1]);
    getWeek().days[d].mits[i].text = input.value;
    saveDebounced();
    renderStats();
  });

  els.days.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-mit-check]");
    if (!btn) return;
    var parts = btn.getAttribute("data-mit-check").split("-");
    var d = Number(parts[0]);
    var i = Number(parts[1]);
    var mit = getWeek().days[d].mits[i];
    mit.done = !mit.done;
    saveNow();
    btn.classList.toggle("is-checked", mit.done);
    btn.setAttribute("aria-label", mit.done ? "标记为未完成" : "标记为已完成");
    var row = btn.closest(".wp-mit-row");
    if (row) row.classList.toggle("is-done", mit.done);
    renderStats();
  });

  LS.initDataBar({
    filePrefix: "weekly-planner",
    exportData: function () {
      saveNow();
      return { tool: "weekly-planner", exportedAt: new Date().toISOString(), weeks: state.weeks };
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
