/* 人生平衡评估 */
(function () {
  "use strict";

  var LS = window.LifeOS;
  var store = LS.store;
  var util = LS.util;
  var esc = util.escapeHtml;
  var KEY_CURRENT = "life-balance.current";
  var KEY_HISTORY = "life-balance.history";

  var DIMS = [
    { key: "health", name: "健康", color: "#4f7a63", desc: "睡眠、身体状态与日常活动", tip: "从睡眠规律和每周两次短时活动开始，一次只改一个习惯，不要全面开战。" },
    { key: "work", name: "工作", color: "#3f6f96", desc: "工作状态、成就感与可持续性", tip: "先分清「忙」和「有进展」，为本周设一个能明确判断是否完成的产出。" },
    { key: "finance", name: "财务", color: "#b08a4a", desc: "收支、储蓄与财务安全感", tip: "花 20 分钟做一次收支盘点，先建立一笔小额应急储备，再谈长期计划。" },
    { key: "family", name: "家庭", color: "#a8623f", desc: "与家人的陪伴、沟通与责任分担", tip: "在日历上为家人预留一段不会被工作挤占的固定时间，并提前告诉同事。" },
    { key: "relationships", name: "关系", color: "#6b5b95", desc: "朋友、伙伴与社群连接", tip: "本周主动联系一位很久没见的朋友，只聊近况，不谈事、不求人。" },
    { key: "growth", name: "成长", color: "#4c8a86", desc: "学习、能力提升与自我实现", tip: "把一个模糊的学习愿望，缩小成两周内能做出成果的小项目。" },
    { key: "leisure", name: "休闲", color: "#5d6f8a", desc: "放松、兴趣与纯粹的享受", tip: "给休闲留出固定的时间席位，并留意哪些娱乐是在充电，哪些只是在麻痹自己。" },
    { key: "spirit", name: "精神生活", color: "#7a6a55", desc: "意义感、内心秩序与价值观", tip: "每天留出 10 分钟不被信息输入占据的时间：散步、写几句感受，或者安静坐着。" },
  ];

  function defaultScores() {
    var s = {};
    DIMS.forEach(function (d) {
      s[d.key] = 6;
    });
    return s;
  }

  function normalizeScores(raw) {
    var base = defaultScores();
    if (!raw || typeof raw !== "object") return base;
    DIMS.forEach(function (d) {
      var v = Number(raw[d.key]);
      if (!isNaN(v)) base[d.key] = Math.min(10, Math.max(1, Math.round(v)));
    });
    return base;
  }

  var state = {
    scores: normalizeScores((store.read(KEY_CURRENT, {}) || {}).scores),
    updatedAt: store.read(KEY_CURRENT, {}) ? store.read(KEY_CURRENT, {}).updatedAt || "" : "",
    history: (store.read(KEY_HISTORY, []) || []).filter(function (h) {
      return h && h.scores;
    }),
  };

  var els = {
    dims: document.querySelector("[data-lb-dims]"),
    chart: document.querySelector("[data-lb-chart]"),
    analysis: document.querySelector("[data-lb-analysis]"),
    history: document.querySelector("[data-lb-history]"),
    updated: document.querySelector("[data-lb-updated]"),
    saveBtn: document.querySelector("[data-lb-save]"),
  };

  function average(scores) {
    var sum = 0;
    DIMS.forEach(function (d) {
      sum += scores[d.key];
    });
    return Math.round((sum / DIMS.length) * 10) / 10;
  }

  function fmtTime(iso) {
    if (!iso) return "尚未保存";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "已保存";
    return "已自动保存 · " + (d.getMonth() + 1) + "月" + d.getDate() + "日 " + util.pad(d.getHours()) + ":" + util.pad(d.getMinutes());
  }

  /* ---------------- 雷达图 ---------------- */
  function radarSvg(scores) {
    var W = 400;
    var H = 378;
    var cx = 200;
    var cy = 192;
    var R = 118;
    var n = DIMS.length;
    var angle = function (i) {
      return -Math.PI / 2 + (i * 2 * Math.PI) / n;
    };
    var pt = function (i, r) {
      return [cx + Math.cos(angle(i)) * r, cy + Math.sin(angle(i)) * r];
    };
    var f = function (n2) {
      return n2.toFixed(1);
    };

    var rings = "";
    [0.25, 0.5, 0.75, 1].forEach(function (k) {
      var pts = [];
      for (var i = 0; i < n; i++) {
        var p = pt(i, R * k);
        pts.push(f(p[0]) + "," + f(p[1]));
      }
      rings += '<polygon points="' + pts.join(" ") + '" fill="' + (k === 1 ? "rgba(255,254,251,.6)" : "none") + '" stroke="' + (k === 1 ? "#cfc6b4" : "#e5dfd2") + '" stroke-width="1"/>';
    });

    var axes = "";
    for (var i = 0; i < n; i++) {
      var e = pt(i, R);
      axes += '<line x1="' + cx + '" y1="' + cy + '" x2="' + f(e[0]) + '" y2="' + f(e[1]) + '" stroke="#e5dfd2" stroke-width="1"/>';
    }

    var poly = [];
    var dots = "";
    var labels = "";
    DIMS.forEach(function (d, i) {
      var val = scores[d.key];
      var p = pt(i, (val / 10) * R);
      poly.push(f(p[0]) + "," + f(p[1]));
      dots += '<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="4.4" fill="' + d.color + '" stroke="#fff" stroke-width="1.6"/>';

      var lp = pt(i, R + 24);
      var a = angle(i);
      var cos = Math.cos(a);
      var sin = Math.sin(a);
      var anchor = Math.abs(cos) < 0.2 ? "middle" : cos > 0 ? "start" : "end";
      var dx = cos > 0.2 ? 2 : cos < -0.2 ? -2 : 0;
      var dy = sin > 0.75 ? 13 : sin < -0.75 ? -3 : 4;
      labels +=
        '<text x="' + f(lp[0] + dx) + '" y="' + f(lp[1] + dy) + '" text-anchor="' + anchor + '" font-size="12.5" font-weight="600" fill="#102a43">' + esc(d.name) + "</text>" +
        '<text x="' + f(lp[0] + dx) + '" y="' + f(lp[1] + dy + 15) + '" text-anchor="' + anchor + '" font-family="Georgia,serif" font-size="12.5" font-weight="700" fill="' + (val <= 4 ? "#b0463c" : val >= 8 ? "#3c6250" : "#5c748c") + '">' + val + "</text>";
    });

    return (
      '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="人生平衡轮雷达图">' +
      rings +
      axes +
      '<polygon points="' + poly.join(" ") + '" fill="rgba(79,122,99,.18)" stroke="#4f7a63" stroke-width="2" stroke-linejoin="round"/>' +
      dots +
      labels +
      "</svg>"
    );
  }

  /* ---------------- 维度滑块 ---------------- */
  function renderDims() {
    els.dims.innerHTML = DIMS.map(function (d) {
      var v = state.scores[d.key];
      return (
        '<div class="lb-dim" style="--dim-color:' + d.color + ';--accent:' + d.color + '">' +
        '<div class="lb-dim-top">' +
        '<span class="lb-dim-name"><span class="dot" aria-hidden="true"></span>' + esc(d.name) + "</span>" +
        '<span class="lb-dim-val" data-val-for="' + d.key + '">' + v + "<small> / 10</small></span>" +
        "</div>" +
        '<div class="lb-dim-desc">' + esc(d.desc) + "</div>" +
        '<input class="range" type="range" min="1" max="10" step="1" value="' + v + '" data-dim="' + d.key + '" style="--fill:' + ((v - 1) / 9) * 100 + '%" aria-label="' + esc(d.name) + '评分">' +
        "</div>"
      );
    }).join("");
  }

  function renderChart() {
    els.chart.innerHTML = radarSvg(state.scores);
  }

  /* ---------------- 分析与建议 ---------------- */
  function renderAnalysis() {
    var scores = state.scores;
    var avg = average(scores);
    var sorted = DIMS.slice().sort(function (a, b) {
      return scores[a.key] - scores[b.key];
    });
    var lowest = sorted[0];
    var highest = sorted[sorted.length - 1];
    var lowDims = DIMS.filter(function (d) {
      return scores[d.key] <= 4;
    });
    var midLow = sorted.filter(function (d) {
      return scores[d.key] === 5;
    });
    var highDims = DIMS.filter(function (d) {
      return scores[d.key] >= 8;
    });
    var gap = scores[highest.key] - scores[lowest.key];

    var verdict = "";
    if (avg >= 8) {
      verdict = "整体状态很好。接下来要做的不是继续加码，而是守住让你满意的那些安排，并留意是否存在被高分掩盖的隐性透支。";
    } else if (avg >= 6.5) {
      verdict = "整体比较稳定，但仍有可以调整的空间。把注意力放在得分最低的一两个维度上，这个季度只调整一到两个领域。";
    } else if (avg >= 5) {
      verdict = "整体处于「还过得去」的状态，但有些领域可能在提醒你需要停下来看看。先找出最需要照顾的那一个，做一点小改动。";
    } else {
      verdict = "多个领域同时偏低，说明你可能正处在消耗期。此时不建议全面改造生活，先照顾好睡眠和身体，必要时向家人、朋友或专业人士求助。";
    }

    var issues = [];
    issues.push({ cls: gap >= 3 ? "is-warn" : "is-good", tag: gap >= 3 ? "失衡提醒" : "相对均衡", text: gap >= 3 ? "最高分「" + esc(highest.name) + "」（" + scores[highest.key] + " 分）与最低分「" + esc(lowest.name) + "」（" + scores[lowest.key] + " 分）相差 " + gap + " 分。某个领域的高投入，可能正在以另一个领域的长期欠账为代价。" : "八个维度的差距在 3 分以内，整体相对均衡。均衡不等于满分，但说明你没有明显被忽略的角落。" });
    if (lowDims.length) {
      var lowText = lowDims
        .map(function (d) {
          return "「" + esc(d.name) + "」（" + scores[d.key] + " 分）";
        })
        .join("、");
      issues.push({ cls: "is-warn", tag: "偏低领域", text: lowText + " 低于 5 分。这些领域如果连续两个季度没有改善，就需要在日程里给它留出真实的时间。" });
    } else if (midLow.length) {
      issues.push({ cls: "", tag: "值得留意", text: "没有低于 5 分的领域，但「" + midLow.map(function (d) { return esc(d.name); }).join("、") + "」只有 5 分，属于及格线附近。可以挑一个作为下季度的重点。" });
    }
    if (highDims.length) {
      issues.push({ cls: "is-good", tag: "已有优势", text: "「" + highDims.map(function (d) { return esc(d.name); }).join("、") + "」达到 8 分以上。遇到困难时，这些领域是你恢复能量的来源，也可以想想它们为什么做得好，把经验迁移到其他领域。" });
    }

    var targets = sorted.slice(0, 2);
    var suggestions = targets
      .map(function (d) {
        return (
          '<div class="lb-suggestion" style="--dim-color:' + d.color + '">' +
          "<h4><span class=\"dot\" aria-hidden=\"true\"></span>" + esc(d.name) + " · " + scores[d.key] + " 分</h4>" +
          "<p>" + esc(d.tip) + "</p>" +
          "</div>"
        );
      })
      .join("");

    els.analysis.innerHTML =
      '<div class="lb-verdict">' +
      '<div class="lb-verdict-head"><span class="lb-verdict-title">整体状态</span><span class="lb-verdict-score">' + avg + " / 10</span></div>" +
      "<p>" + verdict + "</p>" +
      "</div>" +
      '<ul class="lb-issue-list">' +
      issues.map(function (it) {
        return '<li class="lb-issue ' + it.cls + '"><span class="tag">' + it.tag + "</span><span>" + it.text + "</span></li>";
      }).join("") +
      "</ul>" +
      '<div><h3 style="font-size:14px;margin-bottom:10px;color:var(--ink-700)">可以从这里开始的两个小动作</h3>' +
      '<div style="display:grid;gap:10px">' + suggestions + "</div></div>";
  }

  /* ---------------- 历史记录 ---------------- */
  function renderHistory() {
    if (!state.history.length) {
      els.history.innerHTML = '<div class="empty-state"><strong>还没有评估记录</strong>调整好分数后，点击右上方的「保存本次评估」，就能把这一刻的状态留下来。</div>';
      return;
    }
    var rows = state.history
      .slice()
      .sort(function (a, b) {
        return String(b.date).localeCompare(String(a.date));
      })
      .map(function (h) {
        var s = normalizeScores(h.scores);
        var sorted = DIMS.slice().sort(function (a, b) {
          return s[b.key] - s[a.key];
        });
        var d = new Date(h.date);
        var label = isNaN(d.getTime()) ? esc(h.date) : d.getFullYear() + "-" + util.pad(d.getMonth() + 1) + "-" + util.pad(d.getDate()) + " " + util.pad(d.getHours()) + ":" + util.pad(d.getMinutes());
        return (
          "<tr>" +
          "<td>" + label + "</td>" +
          '<td class="num">' + average(s) + "</td>" +
          "<td>" + esc(sorted[0].name) + " " + s[sorted[0].key] + " 分</td>" +
          "<td>" + esc(sorted[sorted.length - 1].name) + " " + s[sorted[sorted.length - 1].key] + " 分</td>" +
          '<td style="white-space:nowrap"><button class="btn btn-soft btn-sm" type="button" data-history-load="' + esc(h.id) + '">载入</button> <button class="btn btn-danger btn-sm" type="button" data-history-del="' + esc(h.id) + '">删除</button></td>' +
          "</tr>"
        );
      })
      .join("");
    els.history.innerHTML =
      '<div style="overflow-x:auto"><table class="lb-history"><thead><tr><th>保存时间</th><th>平均分</th><th>最高维度</th><th>最低维度</th><th>操作</th></tr></thead><tbody>' +
      rows +
      "</tbody></table></div>";
  }

  /* ---------------- 渲染与保存 ---------------- */
  function persist(fromUser) {
    var payload = { scores: state.scores, updatedAt: state.updatedAt };
    var ok = store.write(KEY_CURRENT, payload);
    if (fromUser) {
      els.updated.textContent = ok ? fmtTime(state.updatedAt) : "浏览器禁止了本地存储";
    }
  }

  function renderAll() {
    renderChart();
    renderAnalysis();
    renderHistory();
    els.updated.textContent = fmtTime(state.updatedAt);
  }

  els.dims.addEventListener("input", function (e) {
    var input = e.target.closest("[data-dim]");
    if (!input) return;
    var key = input.getAttribute("data-dim");
    var val = Math.min(10, Math.max(1, Math.round(Number(input.value))));
    state.scores[key] = val;
    state.updatedAt = new Date().toISOString();
    var valEl = els.dims.querySelector('[data-val-for="' + key + '"]');
    if (valEl) valEl.innerHTML = val + "<small> / 10</small>";
    input.style.setProperty("--fill", ((val - 1) / 9) * 100 + "%");
    renderChart();
    renderAnalysis();
    persist(true);
  });

  els.saveBtn.addEventListener("click", function () {
    state.updatedAt = new Date().toISOString();
    state.history.push({ id: util.uid(), date: state.updatedAt, scores: Object.assign({}, state.scores) });
    if (state.history.length > 24) state.history = state.history.slice(-24);
    store.write(KEY_HISTORY, state.history);
    persist(false);
    renderHistory();
    els.updated.textContent = fmtTime(state.updatedAt);
    util.toast("本次评估已保存到评估记录");
  });

  els.history.addEventListener("click", function (e) {
    var loadBtn = e.target.closest("[data-history-load]");
    var delBtn = e.target.closest("[data-history-del]");
    if (loadBtn) {
      var id = loadBtn.getAttribute("data-history-load");
      var item = state.history.filter(function (h) {
        return h.id === id;
      })[0];
      if (!item) return;
      state.scores = normalizeScores(item.scores);
      state.updatedAt = new Date().toISOString();
      renderDims();
      renderAll();
      persist(false);
      util.toast("已载入该次评估的分数");
    }
    if (delBtn) {
      var did = delBtn.getAttribute("data-history-del");
      state.history = state.history.filter(function (h) {
        return h.id !== did;
      });
      store.write(KEY_HISTORY, state.history);
      renderHistory();
      util.toast("记录已删除");
    }
  });

  LS.initDataBar({
    filePrefix: "life-balance",
    exportData: function () {
      return { tool: "life-balance", exportedAt: new Date().toISOString(), current: { scores: state.scores, updatedAt: state.updatedAt }, history: state.history };
    },
    importData: function (data) {
      var source = data && data.current ? data : { current: data };
      state.scores = normalizeScores(source.current && source.current.scores);
      state.updatedAt = source.current && source.current.updatedAt ? source.current.updatedAt : new Date().toISOString();
      if (Array.isArray(data.history)) {
        state.history = data.history.filter(function (h) {
          return h && h.scores;
        });
      }
      store.write(KEY_CURRENT, { scores: state.scores, updatedAt: state.updatedAt });
      store.write(KEY_HISTORY, state.history);
    },
    clearData: function () {
      store.remove(KEY_CURRENT);
      store.remove(KEY_HISTORY);
      state.scores = defaultScores();
      state.history = [];
      state.updatedAt = "";
    },
    onChange: function () {
      renderDims();
      renderAll();
    },
  });

  renderDims();
  renderAll();
})();
