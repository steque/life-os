/* 习惯追踪器 */
(function () {
  "use strict";

  var LS = window.LifeOS;
  var store = LS.store;
  var util = LS.util;
  var esc = util.escapeHtml;
  var KEY_HABITS = "habit-tracker.habits";
  var KEY_CHECKS = "habit-tracker.checks";
  var COLORS = ["#4f7a63", "#3f6f96", "#a8623f", "#6b5b95", "#b08a4a", "#4c8a86", "#5d6f8a", "#7a6a55"];
  var WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
  var WEEKDAY_LABEL = { 1: "一", 2: "二", 3: "三", 4: "四", 5: "五", 6: "六", 0: "日" };
  var ICON_CHECK = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7"/></svg>';
  var ICON_DEL = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6.5 7l.9 12.5A1.5 1.5 0 0 0 8.9 21h6.2a1.5 1.5 0 0 0 1.5-1.5L17.5 7"/></svg>';

  function sanitizeHabits(raw) {
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(function (h) {
        return h && h.name;
      })
      .map(function (h, idx) {
        var days = [];
        if (Array.isArray(h.days)) {
          h.days.forEach(function (d) {
            var n = Number(d);
            if (n >= 0 && n <= 6 && days.indexOf(n) === -1) days.push(n);
          });
        }
        var freq = h.freq === "workdays" || h.freq === "custom" || h.freq === "daily" ? h.freq : "daily";
        if (freq === "daily") days = [0, 1, 2, 3, 4, 5, 6];
        if (freq === "workdays") days = [1, 2, 3, 4, 5];
        if (freq === "custom" && !days.length) days = [0, 1, 2, 3, 4, 5, 6];
        return {
          id: h.id || util.uid(),
          name: String(h.name).slice(0, 40),
          freq: freq,
          days: days,
          color: h.color || COLORS[idx % COLORS.length],
          createdAt: h.createdAt || new Date().toISOString(),
        };
      });
  }

  function sanitizeChecks(raw) {
    var out = {};
    if (!raw || typeof raw !== "object") return out;
    Object.keys(raw).forEach(function (hid) {
      if (!raw[hid] || typeof raw[hid] !== "object") return;
      out[hid] = {};
      Object.keys(raw[hid]).forEach(function (date) {
        if (raw[hid][date] && /^\d{4}-\d{2}-\d{2}$/.test(date)) out[hid][date] = true;
      });
    });
    return out;
  }

  var today = new Date();
  var todayIso = util.isoDate(today);

  var state = {
    habits: sanitizeHabits(store.read(KEY_HABITS, [])),
    checks: sanitizeChecks(store.read(KEY_CHECKS, {})),
    viewYear: today.getFullYear(),
    viewMonth: today.getMonth(),
    customDays: [1, 3, 5],
  };

  var els = {
    form: document.querySelector("[data-ht-form]"),
    name: document.querySelector("#htName"),
    freq: document.querySelector("#htFreq"),
    custom: document.querySelector("[data-ht-custom]"),
    weekdays: document.querySelector("[data-ht-weekdays]"),
    stats: document.querySelector("[data-ht-stats]"),
    table: document.querySelector("[data-ht-table]"),
    monthLabel: document.querySelector("[data-ht-monthlabel]"),
  };

  function persist() {
    store.write(KEY_HABITS, state.habits);
    store.write(KEY_CHECKS, state.checks);
  }

  function scheduled(habit, date) {
    return habit.days.indexOf(date.getDay()) !== -1;
  }

  function isChecked(hid, iso) {
    return !!(state.checks[hid] && state.checks[hid][iso]);
  }

  function addDays(date, n) {
    var d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    d.setDate(d.getDate() + n);
    return d;
  }

  function currentStreak(habit) {
    var streak = 0;
    var cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    for (var i = 0; i < 731; i++) {
      if (scheduled(habit, cursor)) {
        var iso = util.isoDate(cursor);
        if (isChecked(habit.id, iso)) {
          streak++;
        } else if (i === 0) {
          // 今天还没打卡不算中断
        } else {
          break;
        }
      }
      cursor = addDays(cursor, -1);
    }
    return streak;
  }

  function monthStats(habit, year, month) {
    var daysInMonth = new Date(year, month + 1, 0).getDate();
    var scheduledCount = 0;
    var doneCount = 0;
    for (var d = 1; d <= daysInMonth; d++) {
      var date = new Date(year, month, d);
      var iso = util.isoDate(date);
      if (iso > todayIso) continue;
      if (!scheduled(habit, date)) continue;
      scheduledCount++;
      if (isChecked(habit.id, iso)) doneCount++;
    }
    return { done: doneCount, scheduled: scheduledCount };
  }

  function renderStats() {
    var total = state.habits.length;
    var todayScheduled = state.habits.filter(function (h) {
      return scheduled(h, today);
    });
    var todayDone = todayScheduled.filter(function (h) {
      return isChecked(h.id, todayIso);
    }).length;
    var rates = state.habits
      .map(function (h) {
        var ms = monthStats(h, state.viewYear, state.viewMonth);
        return ms.scheduled ? ms.done / ms.scheduled : null;
      })
      .filter(function (r) {
        return r !== null;
      });
    var avgRate = rates.length ? Math.round((rates.reduce(function (a, b) { return a + b; }, 0) / rates.length) * 100) : 0;
    els.stats.innerHTML =
      '<div class="stat-card"><div class="stat-value">' + total + '</div><div class="stat-label">正在追踪的习惯</div></div>' +
      '<div class="stat-card"><div class="stat-value">' + todayDone + '<small>/ ' + todayScheduled.length + "</small></div><div class=\"stat-label\">今日已完成</div></div>" +
      '<div class="stat-card"><div class="stat-value">' + avgRate + '<small>%</small></div><div class="stat-label">' + (state.viewMonth + 1) + " 月平均完成率</div></div>";
  }

  function habitMeta(habit) {
    var ms = monthStats(habit, state.viewYear, state.viewMonth);
    var streak = currentStreak(habit);
    return "连续 <b>" + streak + "</b> 天 · 本月 <b>" + ms.done + "/" + ms.scheduled + "</b>";
  }

  function renderTable() {
    var year = state.viewYear;
    var month = state.viewMonth;
    els.monthLabel.textContent = year + " 年 " + (month + 1) + " 月";

    if (!state.habits.length) {
      els.table.innerHTML = '<div class="empty-state"><strong>还没有追踪中的习惯</strong>在上面的表单里添加第一个习惯，比如「每天喝够水」或「睡前放下手机 10 分钟」。</div>';
      return;
    }

    var daysInMonth = new Date(year, month + 1, 0).getDate();
    var head = '<tr><th class="ht-habit-cell" style="text-align:left;font-size:12px;color:var(--ink-500);font-weight:600">习惯</th>';
    for (var d = 1; d <= daysInMonth; d++) {
      var date = new Date(year, month, d);
      var iso = util.isoDate(date);
      var wd = date.getDay();
      var cls = [];
      if (wd === 0 || wd === 6) cls.push("wknd");
      if (iso === todayIso) cls.push("today-col");
      head += '<th class="' + cls.join(" ") + '">' + d + "</th>";
    }
    head += "</tr>";

    var rows = state.habits
      .map(function (h) {
        var cells = "";
        for (var dd = 1; dd <= daysInMonth; dd++) {
          var dt = new Date(year, month, dd);
          var dtIso = util.isoDate(dt);
          var can = scheduled(h, dt);
          var future = dtIso > todayIso;
          var on = isChecked(h.id, dtIso);
          var c = ["ht-cell"];
          if (!can || future) c.push("is-off");
          if (future) c.push("is-future");
          if (on) c.push("is-done");
          if (dtIso === todayIso) c.push("is-today");
          cells +=
            "<td>" +
            '<button class="' + c.join(" ") + '" type="button" data-cell="' + esc(h.id) + "|" + dtIso + '"' + (on ? ' aria-pressed="true"' : ' aria-pressed="false"') + ' aria-label="' + esc(h.name) + " " + (month + 1) + " 月 " + dd + ' 日' + '">' + ICON_CHECK + "</button>" +
            "</td>";
        }
        return (
          "<tr>" +
          '<td class="ht-habit-cell">' +
          '<div class="ht-habit-name" style="--habit-color:' + h.color + '"><span class="dot" aria-hidden="true"></span>' + esc(h.name) + "</div>" +
          '<div class="ht-habit-meta" data-habit-meta="' + esc(h.id) + '">' + habitMeta(h) + "</div>" +
          '<button class="ht-habit-del" type="button" data-del-habit="' + esc(h.id) + '" aria-label="删除习惯 ' + esc(h.name) + '">' + ICON_DEL + "</button>" +
          "</td>" +
          cells +
          "</tr>"
        );
      })
      .join("");

    els.table.innerHTML =
      '<div class="ht-grid-wrap"><table class="ht-table"><thead>' + head + "</thead><tbody>" + rows + "</tbody></table></div>" +
      '<p class="ht-hint" style="margin-top:10px">提示：表格可以左右滑动查看整月。切换习惯频率会重置该习惯的打卡安排，已有点击记录会保留。</p>';
  }

  function renderAll() {
    renderStats();
    renderTable();
  }

  /* ---------------- 星期选择器 ---------------- */
  function renderWeekdayPicker() {
    els.weekdays.innerHTML = WEEKDAY_ORDER.map(function (d) {
      return '<button type="button" data-weekday="' + d + '" class="' + (state.customDays.indexOf(d) !== -1 ? "is-active" : "") + '" aria-pressed="' + (state.customDays.indexOf(d) !== -1) + '">' + WEEKDAY_LABEL[d] + "</button>";
    }).join("");
  }

  els.freq.addEventListener("change", function () {
    els.custom.hidden = els.freq.value !== "custom";
  });

  els.weekdays.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-weekday]");
    if (!btn) return;
    var d = Number(btn.getAttribute("data-weekday"));
    var idx = state.customDays.indexOf(d);
    if (idx === -1) state.customDays.push(d);
    else state.customDays.splice(idx, 1);
    renderWeekdayPicker();
  });

  els.form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = els.name.value.trim();
    if (!name) {
      util.toast("请填写习惯名称");
      els.name.focus();
      return;
    }
    var freq = els.freq.value;
    var days;
    if (freq === "daily") days = [0, 1, 2, 3, 4, 5, 6];
    else if (freq === "workdays") days = [1, 2, 3, 4, 5];
    else {
      if (!state.customDays.length) {
        util.toast("请至少选择一个星期");
        return;
      }
      days = state.customDays.slice();
    }
    state.habits.push({
      id: util.uid(),
      name: name,
      freq: freq,
      days: days,
      color: COLORS[state.habits.length % COLORS.length],
      createdAt: new Date().toISOString(),
    });
    persist();
    els.form.reset();
    els.freq.value = "daily";
    els.custom.hidden = true;
    renderAll();
    util.toast("习惯已添加，记得每天来打卡");
  });

  els.table.addEventListener("click", function (e) {
    var cell = e.target.closest("[data-cell]");
    if (cell) {
      if (cell.classList.contains("is-off")) return;
      var parts = cell.getAttribute("data-cell").split("|");
      var hid = parts[0];
      var iso = parts[1];
      if (!state.checks[hid]) state.checks[hid] = {};
      if (state.checks[hid][iso]) delete state.checks[hid][iso];
      else state.checks[hid][iso] = true;
      persist();
      var on = !!state.checks[hid][iso];
      cell.classList.toggle("is-done", on);
      cell.setAttribute("aria-pressed", on ? "true" : "false");
      var habit = state.habits.filter(function (h) {
        return h.id === hid;
      })[0];
      var meta = els.table.querySelector('[data-habit-meta="' + hid + '"]');
      if (habit && meta) meta.innerHTML = habitMeta(habit);
      renderStats();
      return;
    }
    var del = e.target.closest("[data-del-habit]");
    if (del) {
      var did = del.getAttribute("data-del-habit");
      var target = state.habits.filter(function (h) {
        return h.id === did;
      })[0];
      if (!target) return;
      if (!window.confirm("确定删除习惯「" + target.name + "」以及它的全部打卡记录吗？")) return;
      state.habits = state.habits.filter(function (h) {
        return h.id !== did;
      });
      delete state.checks[did];
      persist();
      renderAll();
      util.toast("习惯已删除");
    }
  });

  document.querySelector("[data-ht-prev]").addEventListener("click", function () {
    state.viewMonth--;
    if (state.viewMonth < 0) {
      state.viewMonth = 11;
      state.viewYear--;
    }
    renderAll();
  });
  document.querySelector("[data-ht-next]").addEventListener("click", function () {
    state.viewMonth++;
    if (state.viewMonth > 11) {
      state.viewMonth = 0;
      state.viewYear++;
    }
    renderAll();
  });
  document.querySelector("[data-ht-thismonth]").addEventListener("click", function () {
    state.viewYear = today.getFullYear();
    state.viewMonth = today.getMonth();
    renderAll();
  });

  LS.initDataBar({
    filePrefix: "habit-tracker",
    exportData: function () {
      return { tool: "habit-tracker", exportedAt: new Date().toISOString(), habits: state.habits, checks: state.checks };
    },
    importData: function (data) {
      var source = data && (data.habits || data.checks) ? data : { habits: [], checks: {} };
      state.habits = sanitizeHabits(source.habits);
      state.checks = sanitizeChecks(source.checks);
      persist();
    },
    clearData: function () {
      state.habits = [];
      state.checks = {};
      store.remove(KEY_HABITS);
      store.remove(KEY_CHECKS);
    },
    onChange: function () {
      renderAll();
    },
  });

  renderWeekdayPicker();
  renderAll();
})();
