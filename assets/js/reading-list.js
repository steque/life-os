/* 阅读清单：关键词搜索与模块筛选 */
(function () {
  "use strict";

  var search = document.querySelector("[data-rl-search]");
  var chips = document.querySelector("[data-rl-chips]");
  if (!search || !chips) return;

  var sections = Array.prototype.slice.call(document.querySelectorAll("[data-rl-section]"));
  var total = document.querySelectorAll("[data-article]").length;
  var countEl = document.querySelector("[data-rl-count]");
  var emptyEl = document.querySelector("[data-rl-empty]");
  var activeModule = "all";

  function apply() {
    var query = search.value.trim().toLowerCase();
    var terms = query.split(/\s+/).filter(Boolean);
    var visibleTotal = 0;

    sections.forEach(function (sec) {
      var moduleId = sec.getAttribute("data-rl-section");
      var cards = Array.prototype.slice.call(sec.querySelectorAll("[data-article]"));
      var visible = 0;
      cards.forEach(function (card) {
        var text = (card.getAttribute("data-text") || "").toLowerCase();
        var matchesModule = activeModule === "all" || activeModule === moduleId;
        var matchesQuery = terms.every(function (t) {
          return text.indexOf(t) !== -1;
        });
        var show = matchesModule && matchesQuery;
        card.hidden = !show;
        if (show) visible++;
      });
      sec.hidden = visible === 0;
      visibleTotal += visible;
    });

    if (countEl) {
      countEl.textContent = visibleTotal === total ? "共 " + total + " 篇文章" : "筛选出 " + visibleTotal + " / " + total + " 篇文章";
    }
    if (emptyEl) emptyEl.hidden = visibleTotal !== 0;
  }

  search.addEventListener("input", apply);

  chips.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-rl-filter]");
    if (!btn) return;
    activeModule = btn.getAttribute("data-rl-filter");
    Array.prototype.slice.call(chips.querySelectorAll(".chip")).forEach(function (c) {
      c.classList.toggle("is-active", c === btn);
    });
    apply();
  });

  apply();
})();
