/* 人生目标规划器 */
(function () {
  "use strict";

  var LS = window.LifeOS;
  var store = LS.store;
  var util = LS.util;
  var esc = util.escapeHtml;
  var KEY = "goal-planner.goals";

  var CATEGORIES = {
    work: { name: "事业与工作", color: "#3f6f96" },
    learn: { name: "学习与成长", color: "#6b5b95" },
    health: { name: "健康与运动", color: "#4f7a63" },
    finance: { name: "财务", color: "#b08a4a" },
    family: { name: "家庭与关系", color: "#a8623f" },
    interest: { name: "兴趣与创造", color: "#4c8a86" },
    other: { name: "其他", color: "#5c748c" },
  };
  var PRIORITIES = { high: "高优先级", mid: "中优先级", low: "低优先级" };
  var ICON_CHECK = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7"/></svg>';
  var ICON_TRASH = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6.5 7l.9 12.5A1.5 1.5 0 0 0 8.9 21h6.2a1.5 1.5 0 0 0 1.5-1.5L17.5 7M10 11v6M14 11v6"/></svg>';
  var ICON_CAL = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>';
  var ICON_X = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  function sanitize(list) {
    if (!Array.isArray(list)) return [];
    return list
      .filter(function (g) {
        return g && typeof g === "object" && g.title;
      })
      .map(function (g) {
        return {
          id: g.id || util.uid(),
          title: String(g.title).slice(0, 120),
          category: CATEGORIES[g.category] ? g.category : "other",
          priority: PRIORITIES[g.priority] ? g.priority : "mid",
          start: typeof g.start === "string" ? g.start : "",
          due: typeof g.due === "string" ? g.due : "",
          done: !!g.done,
          steps: Array.isArray(g.steps)
            ? g.steps
                .filter(function (s) {
                  return s && s.text;
                })
                .map(function (s) {
                  return { id: s.id || util.uid(), text: String(s.text).slice(0, 160), done: !!s.done };
                })
            : [],
          createdAt: g.createdAt || new Date().toISOString(),
        };
      });
  }

  var state = {
    goals: sanitize(store.read(KEY, [])),
    filter: "all",
    sort: "priority",
  };

  var els = {
    form: document.querySelector("[data-goal-form]"),
    list: document.querySelector("[data-gp-list]"),
    stats: document.querySelector("[data-gp-stats]"),
    filter: document.querySelector("[data-gp-filter]"),
    sort: document.querySelector("[data-gp-sort]"),
  };

  var todayISO = util.isoDate(new Date());

  function save(customMsg) {
    var ok = store.write(KEY, state.goals);
    if (customMsg) util.toast(ok ? customMsg : "保存失败：浏览器禁止了本地存储");
    render();
  }

  function progressOf(g) {
    if (g.steps.length) {
      var done = g.steps.filter(function (s) {
        return s.done;
      }).length;
      return { pct: Math.round((done / g.steps.length) * 100), done: done, total: g.steps.length };
    }
    return { pct: g.done ? 100 : 0, done: 0, total: 0 };
  }

  function prioRank(p) {
    return p === "high" ? 0 : p === "mid" ? 1 : 2;
  }

  function sortGoals(list) {
    var arr = list.slice();
    if (state.sort === "priority") {
      arr.sort(function (a, b) {
        if (a.done !== b.done) return a.done ? 1 : -1;
        if (prioRank(a.priority) !== prioRank(b.priority)) return prioRank(a.priority) - prioRank(b.priority);
        var ad = a.due || "9999-12-31";
        var bd = b.due || "9999-12-31";
        return ad.localeCompare(bd);
      });
    } else if (state.sort === "due") {
      arr.sort(function (a, b) {
        if (a.done !== b.done) return a.done ? 1 : -1;
        return (a.due || "9999-12-31").localeCompare(b.due || "9999-12-31");
      });
    } else {
      arr.sort(function (a, b) {
        return String(b.createdAt).localeCompare(String(a.createdAt));
      });
    }
    return arr;
  }

  function renderStats() {
    var total = state.goals.length;
    var done = state.goals.filter(function (g) {
      return g.done;
    }).length;
    var cards = state.goals.filter(function (g) {
      return !g.done;
    }).length;
    var avg = total ? Math.round(state.goals.reduce(function (s, g) { return s + progressOf(g).pct; }, 0) / total) : 0;
    els.stats.innerHTML =
      '<div class="stat-card"><div class="stat-value">' + total + '</div><div class="stat-label">全部目标</div></div>' +
      '<div class="stat-card"><div class="stat-value">' + cards + '</div><div class="stat-label">进行中</div></div>' +
      '<div class="stat-card"><div class="stat-value">' + done + '</div><div class="stat-label">已完成</div></div>' +
      '<div class="stat-card"><div class="stat-value">' + avg + '<small>%</small></div><div class="stat-label">平均进度</div></div>';
  }

  function renderGoal(g) {
    var cat = CATEGORIES[g.category];
    var pr = progressOf(g);
    var overdue = !g.done && g.due && g.due < todayISO;
    var stepsHtml = g.steps
      .map(function (s) {
        return (
          '<div class="gp-step' + (s.done ? " is-done" : "") + '">' +
          '<button class="gp-step-check' + (s.done ? " is-checked" : "") + '" type="button" data-toggle-step="' + esc(s.id) + '" aria-label="' + (s.done ? "标记为未完成" : "标记为已完成") + '">' + ICON_CHECK + "</button>" +
          "<span>" + esc(s.text) + "</span>" +
          '<button class="gp-step-del" type="button" data-del-step="' + esc(s.id) + '" aria-label="删除步骤">' + ICON_X + "</button>" +
          "</div>"
        );
      })
      .join("");

    return (
      '<article class="gp-goal' + (g.done ? " is-done" : "") + '" data-goal-id="' + esc(g.id) + '" style="--accent:' + cat.color + '">' +
      '<div class="gp-goal-top">' +
      '<button class="gp-check' + (g.done ? " is-checked" : "") + '" type="button" data-toggle-goal="' + esc(g.id) + '" aria-label="' + (g.done ? "标记为未完成" : "标记为已完成") + '">' + ICON_CHECK + "</button>" +
      '<div class="gp-goal-main">' +
      '<h3 class="gp-goal-title">' + esc(g.title) + "</h3>" +
      '<div class="gp-goal-meta">' +
      '<span class="tag" style="border-color:' + cat.color + '33;color:' + cat.color + '">' + cat.name + "</span>" +
      '<span class="gp-prio p-' + g.priority + '">' + PRIORITIES[g.priority] + "</span>" +
      (g.due ? '<span class="meta-item" style="' + (overdue ? "color:var(--danger);font-weight:600" : "") + '">' + ICON_CAL + (overdue ? "已逾期 · " : "截止 ") + g.due + "</span>" : "") +
      (g.start ? '<span class="meta-item">开始 ' + g.start + "</span>" : "") +
      "</div>" +
      "</div>" +
      '<button class="gp-del" type="button" data-del-goal="' + esc(g.id) + '" aria-label="删除目标">' + ICON_TRASH + "</button>" +
      "</div>" +
      '<div class="gp-progress">' +
      '<div class="gp-progress-top"><span>' + (pr.total ? "行动步骤 · 已完成 " + pr.done + " / " + pr.total : "尚未拆解行动步骤") + '</span><strong>' + pr.pct + "%</strong></div>" +
      '<div class="bar-track"><div class="bar-fill" style="width:' + pr.pct + "%;background:" + cat.color + '"></div></div>' +
      "</div>" +
      '<div class="gp-steps">' +
      stepsHtml +
      '<form class="gp-step-form" data-step-form="' + esc(g.id) + '">' +
      '<input class="input" type="text" maxlength="120" placeholder="添加下一步行动，例如：本周读完第 2 章" data-step-input aria-label="新的行动步骤" autocomplete="off">' +
      '<button class="btn btn-soft btn-sm" type="submit">添加步骤</button>' +
      "</form>" +
      "</div>" +
      "</article>"
    );
  }

  function renderList() {
    var filtered = state.goals.filter(function (g) {
      if (state.filter === "active") return !g.done;
      if (state.filter === "done") return g.done;
      return true;
    });
    filtered = sortGoals(filtered);
    if (!filtered.length) {
      els.list.innerHTML =
        '<div class="empty-state"><strong>' +
        (state.goals.length ? "这个筛选条件下没有目标" : "还没有目标") +
        "</strong>" +
        (state.goals.length ? "换一个筛选条件看看，或者添加一个新目标。" : "在上面的表单里写下第一个想完成的目标，然后再把它拆成几个小步骤。") +
        "</div>";
      return;
    }
    els.list.innerHTML = filtered.map(renderGoal).join("");
  }

  function render() {
    renderStats();
    renderList();
  }

  function findGoal(id) {
    return state.goals.filter(function (g) {
      return g.id === id;
    })[0];
  }

  /* ---------------- 事件 ---------------- */
  els.form.addEventListener("submit", function (e) {
    e.preventDefault();
    var fd = new FormData(els.form);
    var title = String(fd.get("title") || "").trim();
    if (!title) {
      util.toast("请先填写目标名称");
      els.form.querySelector('[name="title"]').focus();
      return;
    }
    var start = String(fd.get("start") || "");
    var due = String(fd.get("due") || "");
    if (start && due && due < start) {
      util.toast("截止日期不能早于开始日期");
      return;
    }
    state.goals.push({
      id: util.uid(),
      title: title,
      category: String(fd.get("category") || "other"),
      priority: String(fd.get("priority") || "mid"),
      start: start,
      due: due,
      done: false,
      steps: [],
      createdAt: new Date().toISOString(),
    });
    els.form.reset();
    els.form.querySelector("#gpStart").value = todayISO;
    state.filter = "all";
    els.filter.querySelectorAll("button").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-filter") === "all");
    });
    save("目标已添加，记得在卡片里补充行动步骤");
  });

  els.list.addEventListener("click", function (e) {
    var toggleGoal = e.target.closest("[data-toggle-goal]");
    if (toggleGoal) {
      var g = findGoal(toggleGoal.getAttribute("data-toggle-goal"));
      if (g) {
        g.done = !g.done;
        save(g.done ? "目标已完成，辛苦了" : "已恢复为进行中");
      }
      return;
    }
    var delGoal = e.target.closest("[data-del-goal]");
    if (delGoal) {
      var dg = findGoal(delGoal.getAttribute("data-del-goal"));
      if (!dg) return;
      if (!window.confirm("确定删除目标「" + dg.title + "」及其全部步骤吗？")) return;
      state.goals = state.goals.filter(function (x) {
        return x.id !== dg.id;
      });
      save("目标已删除");
      return;
    }
    var toggleStep = e.target.closest("[data-toggle-step]");
    if (toggleStep) {
      var card = toggleStep.closest("[data-goal-id]");
      var goal = card && findGoal(card.getAttribute("data-goal-id"));
      if (!goal) return;
      var step = goal.steps.filter(function (s) {
        return s.id === toggleStep.getAttribute("data-toggle-step");
      })[0];
      if (step) {
        step.done = !step.done;
        store.write(KEY, state.goals);
        render();
      }
      return;
    }
    var delStep = e.target.closest("[data-del-step]");
    if (delStep) {
      var card2 = delStep.closest("[data-goal-id]");
      var goal2 = card2 && findGoal(card2.getAttribute("data-goal-id"));
      if (!goal2) return;
      goal2.steps = goal2.steps.filter(function (s) {
        return s.id !== delStep.getAttribute("data-del-step");
      });
      store.write(KEY, state.goals);
      render();
    }
  });

  els.list.addEventListener("submit", function (e) {
    var form = e.target.closest("[data-step-form]");
    if (!form) return;
    e.preventDefault();
    var goal = findGoal(form.getAttribute("data-step-form"));
    if (!goal) return;
    var input = form.querySelector("[data-step-input]");
    var text = input.value.trim();
    if (!text) {
      input.focus();
      return;
    }
    goal.steps.push({ id: util.uid(), text: text, done: false });
    store.write(KEY, state.goals);
    render();
    var newForm = els.list.querySelector('[data-step-form="' + goal.id + '"]');
    if (newForm) newForm.querySelector("[data-step-input]").focus();
  });

  els.filter.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-filter]");
    if (!btn) return;
    state.filter = btn.getAttribute("data-filter");
    els.filter.querySelectorAll("button").forEach(function (b) {
      b.classList.toggle("is-active", b === btn);
    });
    renderList();
  });

  els.sort.addEventListener("change", function () {
    state.sort = els.sort.value;
    renderList();
  });

  LS.initDataBar({
    filePrefix: "goal-planner",
    exportData: function () {
      return { tool: "goal-planner", exportedAt: new Date().toISOString(), goals: state.goals };
    },
    importData: function (data) {
      var list = Array.isArray(data) ? data : data && data.goals;
      state.goals = sanitize(list || []);
      store.write(KEY, state.goals);
    },
    clearData: function () {
      state.goals = [];
      store.remove(KEY);
    },
    onChange: function () {
      render();
    },
  });

  els.form.querySelector("#gpStart").value = todayISO;
  render();
})();
