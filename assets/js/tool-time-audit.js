/* 时间审计工具 */
(function () {
  "use strict";

  var LS = window.LifeOS;
  var store = LS.store;
  var util = LS.util;
  var esc = util.escapeHtml;
  var KEY = "time-audit.days";

  var CATS = [
    { key: "work", name: "工作", color: "#3f6f96" },
    { key: "study", name: "学习", color: "#4f7a63" },
    { key: "sleep", name: "睡眠", color: "#8399ad" },
    { key: "family", name: "家庭", color: "#b08a4a" },
    { key: "life", name: "生活事务", color: "#8a7b66" },
    { key: "exercise", name: "运动健康", color: "#4c8a86" },
    { key: "leisure", name: "娱乐", color: "#a8623f" },
    { key: "social", name: "社交", color: "#6b5b95" },
    { key: "commute", name: "通勤", color: "#c2b59b" },
    { key: "other", name: "其他", color: "#9aa7b4" },
  ];
  var CAT_BY_KEY = {};
  CATS.forEach(function (c) {
    CAT_BY_KEY[c.key] = c;
  });

  var PRESETS = [
    { name: "睡眠", cat: "sleep", hours: 7.5 },
    { name: "工作", cat: "work", hours: 8 },
    { name: "通勤", cat: "commute", hours: 1 },
    { name: "学习", cat: "study", hours: 1 },
    { name: "家庭", cat: "family", hours: 2 },
    { name: "吃饭家务", cat: "life", hours: 1.5 },
    { name: "运动", cat: "exercise", hours: 0.5 },
    { name: "娱乐", cat: "leisure", hours: 2 },
  ];

  function sanitizeDays(raw) {
    var out = {};
    if (!raw || typeof raw !== "object") return out;
    Object.keys(raw).forEach(function (date) {
      if (!Array.isArray(raw[date])) return;
      out[date] = raw[date]
        .filter(function (e) {
          return e && e.name && Number(e.hours) > 0;
        })
        .map(function (e) {
          return {
            id: e.id || util.uid(),
            name: String(e.name).slice(0, 60),
            category: CAT_BY_KEY[e.category] ? e.category : "other",
            hours: Math.round(Math.min(24, Math.max(0.25, Number(e.hours))) * 4) / 4,
          };
        });
    });
    return out;
  }

  var state = {
    days: sanitizeDays(store.read(KEY, {})),
    date: util.isoDate(new Date()),
  };

  var els = {
    date: document.querySelector("[data-ta-date]"),
    presets: document.querySelector("[data-ta-presets]"),
    form: document.querySelector("[data-ta-form]"),
    cat: document.querySelector("#taCat"),
    name: document.querySelector("#taName"),
    hours: document.querySelector("#taHours"),
    list: document.querySelector("[data-ta-list]"),
    stats: document.querySelector("[data-ta-stats]"),
    donut: document.querySelector("[data-ta-donut]"),
    bars: document.querySelector("[data-ta-bars]"),
    issues: document.querySelector("[data-ta-issues]"),
  };

  function entries() {
    return state.days[state.date] || [];
  }

  function persist() {
    var days = state.days;
    // 清理空日期
    Object.keys(days).forEach(function (k) {
      if (!days[k] || !days[k].length) delete days[k];
    });
    state.days = days;
    store.write(KEY, days);
  }

  function totals() {
    var map = {};
    var total = 0;
    entries().forEach(function (e) {
      map[e.category] = (map[e.category] || 0) + e.hours;
      total += e.hours;
    });
    return { map: map, total: Math.round(total * 100) / 100 };
  }

  function fmtHours(h) {
    return (Math.round(h * 100) / 100).toString();
  }

  /* ---------------- 渲染 ---------------- */
  function renderPresets() {
    els.presets.innerHTML = PRESETS.map(function (p, i) {
      return '<button class="chip" type="button" data-preset="' + i + '" style="--accent:' + CAT_BY_KEY[p.cat].color + '">+ ' + esc(p.name) + ' <span class="count">' + fmtHours(p.hours) + 'h</span></button>';
    }).join("");
  }

  function renderList() {
    var list = entries();
    if (!list.length) {
      els.list.innerHTML = '<div class="empty-state"><strong>这一天还没有记录</strong>点击上方的常用活动，或填写活动名称和时长后添加。</div>';
      return;
    }
    els.list.innerHTML = list
      .map(function (e) {
        var c = CAT_BY_KEY[e.category];
        return (
          '<div class="ta-entry">' +
          '<span class="swatch" style="--cat-color:' + c.color + '"></span>' +
          '<span class="name">' + esc(e.name) + "</span>" +
          '<span class="cat">' + c.name + "</span>" +
          '<span class="dur">' + fmtHours(e.hours) + ' h</span>' +
          '<button class="remove" type="button" data-del="' + esc(e.id) + '" aria-label="删除这条记录"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
          "</div>"
        );
      })
      .join("");
  }

  function renderStats() {
    var t = totals();
    var remain = Math.round((24 - t.total) * 100) / 100;
    var sorted = Object.keys(t.map).sort(function (a, b) {
      return t.map[b] - t.map[a];
    });
    var top = sorted[0];
    els.stats.innerHTML =
      '<div class="stat-card"><div class="stat-value">' + fmtHours(t.total) + '<small>h</small></div><div class="stat-label">已记录时长</div></div>' +
      '<div class="stat-card"><div class="stat-value" style="' + (remain < 0 ? "color:var(--danger)" : "") + '">' + fmtHours(Math.abs(remain)) + '<small>h</small></div><div class="stat-label">' + (remain < 0 ? "超出 24 小时" : "尚未记录") + "</div></div>" +
      '<div class="stat-card"><div class="stat-value" style="font-size:18px;font-family:var(--font-sans);padding-top:3px">' + (top ? CAT_BY_KEY[top].name : "—") + '</div><div class="stat-label">最大时间去向</div></div>';
  }

  function renderDonut() {
    var t = totals();
    if (!t.total) {
      els.donut.innerHTML = '<div class="empty-state" style="min-height:200px;display:grid;place-items:center">添加记录后，这里会显示时间分配环形图。</div>';
      return;
    }
    var cats = CATS.filter(function (c) {
      return t.map[c.key] > 0;
    }).sort(function (a, b) {
      return t.map[b.key] - t.map[a.key];
    });
    var r = 62;
    var C = 2 * Math.PI * r;
    var offset = 0;
    var segs = cats
      .map(function (c) {
        var frac = t.map[c.key] / t.total;
        var len = frac * C;
        var s =
          '<circle cx="100" cy="100" r="' + r + '" fill="none" stroke="' + c.color + '" stroke-width="26" stroke-dasharray="' + Math.max(len - 1.5, 0.5).toFixed(2) + " " + (C - Math.max(len - 1.5, 0.5)).toFixed(2) + '" stroke-dashoffset="' + (-offset).toFixed(2) + '" transform="rotate(-90 100 100)"/>';
        offset += len;
        return s;
      })
      .join("");
    els.donut.innerHTML =
      '<svg viewBox="0 0 200 200" role="img" aria-label="时间分配环形图">' +
      '<circle cx="100" cy="100" r="' + r + '" fill="none" stroke="#ede7d9" stroke-width="26"/>' +
      segs +
      '<text x="100" y="95" text-anchor="middle" font-family="Georgia,serif" font-size="24" font-weight="700" fill="#102a43">' + fmtHours(t.total) + "h</text>" +
      '<text x="100" y="116" text-anchor="middle" font-size="11" fill="#7f93a8">已记录</text>' +
      "</svg>";
  }

  function renderBars() {
    var t = totals();
    if (!t.total) {
      els.bars.innerHTML = "";
      return;
    }
    var max = Math.max.apply(
      null,
      CATS.map(function (c) {
        return t.map[c.key] || 0;
      })
    );
    els.bars.innerHTML = CATS.filter(function (c) {
      return t.map[c.key] > 0;
    })
      .sort(function (a, b) {
        return t.map[b.key] - t.map[a.key];
      })
      .map(function (c) {
        var h = t.map[c.key];
        var pct = Math.round((h / t.total) * 100);
        return (
          '<div class="ta-bar-row">' +
          '<span class="label">' + c.name + "</span>" +
          '<span class="bar-track"><span class="bar-fill" style="display:block;width:' + ((h / max) * 100).toFixed(1) + "%;background:" + c.color + '"></span></span>' +
          '<span class="val"><b>' + fmtHours(h) + "h</b> · " + pct + "%</span>" +
          "</div>"
        );
      })
      .join("");
  }

  var ICON_ALERT = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9 2.4 17.5A1.7 1.7 0 0 0 3.9 20h16.2a1.7 1.7 0 0 0 1.5-2.5L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 16.5h.01"/></svg>';
  var ICON_INFO = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>';
  var ICON_GOOD = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7"/></svg>';

  function renderIssues() {
    var t = totals();
    var m = t.map;
    var items = [];
    if (!t.total) {
      items.push({ cls: "is-info", icon: ICON_INFO, text: "还没有记录。先添加几项活动，这里会自动给出时间使用的诊断与建议。" });
    } else {
      if (t.total > 24) {
        items.push({ cls: "is-warn", icon: ICON_ALERT, text: "已记录 " + fmtHours(t.total) + " 小时，超过了 24 小时。请检查是否有重复添加或时长填写过大的记录。" });
      } else if (t.total < 23) {
        items.push({ cls: "is-info", icon: ICON_INFO, text: "已记录 " + fmtHours(t.total) + " 小时，距离 24 小时还差约 " + fmtHours(24 - t.total) + " 小时。可能有一些零碎时间没有被记录，比如刷手机、发呆和临时插入的小事。" });
      }
      var sleep = m.sleep || 0;
      if (!sleep) {
        items.push({ cls: "is-info", icon: ICON_INFO, text: "还没有记录睡眠时长。睡眠是精力的地基，建议先把它补上。" });
      } else if (sleep < 7) {
        items.push({ cls: "is-warn", icon: ICON_ALERT, text: "睡眠记录为 " + fmtHours(sleep) + " 小时，低于多数成年人每晚 7—9 小时的一般建议。如果这成为常态，优先考虑为睡眠腾出时间，而不是压缩睡眠去做更多事。" });
      } else if (sleep > 9.5) {
        items.push({ cls: "is-info", icon: ICON_INFO, text: "睡眠记录为 " + fmtHours(sleep) + " 小时。偶尔补觉很正常；如果长期需要大量睡眠仍感到疲惫，可以关注一下作息规律与身体状态。" });
      }
      var work = m.work || 0;
      if (work > 10) {
        items.push({ cls: "is-warn", icon: ICON_ALERT, text: "工作占了 " + fmtHours(work) + " 小时。长期超过 10 小时的工作会挤压恢复和家庭时间，留意这是偶发赶工还是常态。" });
      }
      var leisure = (m.leisure || 0) + (m.social || 0);
      if (leisure > 0 && t.total > 0 && leisure / t.total >= 0.22) {
        var leisurePct = Math.round((leisure / t.total) * 100);
        items.push({ cls: "is-info", icon: ICON_INFO, text: "娱乐与社交合计 " + fmtHours(leisure) + " 小时，占已记录时间的 " + leisurePct + "%。娱乐不是问题，但可以分辨哪些是主动享受、哪些是被动消磨时间。" });
      }
      if (!(m.study > 0)) {
        items.push({ cls: "is-info", icon: ICON_INFO, text: "今天没有学习记录。如果学习对你重要，试着给它一个固定的小时间段，哪怕只有 20 分钟。" });
      }
      if (!(m.exercise > 0)) {
        items.push({ cls: "is-info", icon: ICON_INFO, text: "今天没有运动记录。哪怕 15 分钟散步或拉伸，也有助于恢复精力。" });
      }
      if ((m.commute || 0) >= 1.5) {
        items.push({ cls: "is-info", icon: ICON_INFO, text: "通勤占了 " + fmtHours(m.commute) + " 小时。可以把它当作听书、规划一天或单纯休息的固定时段，而不是被动地刷手机。" });
      }
      if (!items.length) {
        items.push({ cls: "is-good", icon: ICON_GOOD, text: "从记录来看，睡眠、工作时长和休息时间都在比较合理的范围内。继续保持这个节奏，并注意记录是否完整。" });
      }
    }
    els.issues.innerHTML = items
      .slice(0, 6)
      .map(function (it) {
        return '<li class="ta-issue ' + it.cls + '">' + it.icon + "<span>" + it.text + "</span></li>";
      })
      .join("");
  }

  function render() {
    els.date.value = state.date;
    renderList();
    renderStats();
    renderDonut();
    renderBars();
    renderIssues();
  }

  function addEntry(name, cat, hours) {
    if (!name) {
      util.toast("请填写活动名称");
      els.name.focus();
      return;
    }
    if (isNaN(hours) || hours <= 0) {
      util.toast("请填写大于 0 的时长");
      els.hours.focus();
      return;
    }
    if (hours > 24) hours = 24;
    if (!state.days[state.date]) state.days[state.date] = [];
    state.days[state.date].push({ id: util.uid(), name: name, category: cat, hours: Math.round(hours * 4) / 4 });
    persist();
    render();
  }

  /* ---------------- 事件 ---------------- */
  els.date.addEventListener("change", function () {
    state.date = els.date.value || util.isoDate(new Date());
    render();
  });

  els.presets.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-preset]");
    if (!btn) return;
    var p = PRESETS[Number(btn.getAttribute("data-preset"))];
    if (!p) return;
    addEntry(p.name, p.cat, p.hours);
    util.toast("已添加：" + p.name + " " + fmtHours(p.hours) + " 小时");
  });

  els.form.addEventListener("submit", function (e) {
    e.preventDefault();
    addEntry(els.name.value.trim(), els.cat.value, Number(els.hours.value));
    els.name.value = "";
    els.hours.value = "1";
    els.name.focus();
  });

  els.list.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-del]");
    if (!btn) return;
    var id = btn.getAttribute("data-del");
    state.days[state.date] = entries().filter(function (x) {
      return x.id !== id;
    });
    persist();
    render();
  });

  // 类别下拉项
  els.cat.innerHTML = CATS.map(function (c) {
    return '<option value="' + c.key + '">' + c.name + "</option>";
  }).join("");
  els.cat.value = "work";
  renderPresets();

  LS.initDataBar({
    filePrefix: "time-audit",
    exportData: function () {
      return { tool: "time-audit", exportedAt: new Date().toISOString(), days: state.days };
    },
    importData: function (data) {
      var days = data && data.days ? data.days : data;
      state.days = sanitizeDays(days || {});
      store.write(KEY, state.days);
    },
    clearData: function () {
      state.days = {};
      store.remove(KEY);
    },
    onChange: function () {
      render();
    },
  });

  render();
})();
