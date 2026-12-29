/* Life OS — 全站通用交互 */
(function () {
  "use strict";

  var root = document.documentElement.getAttribute("data-root") || "";

  function $(sel, ctx) {
    return (ctx || document).querySelector(sel);
  }

  function $all(sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  }

  /* ---------------------------------------------------------------- 移动端导航 */
  var header = $(".site-header");
  var navToggle = $("[data-nav-toggle]");

  function closeNav() {
    if (!header) return;
    header.classList.remove("nav-open");
    document.body.classList.remove("nav-open");
    if (navToggle) {
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.setAttribute("aria-label", "打开菜单");
    }
  }

  if (navToggle && header) {
    navToggle.addEventListener("click", function () {
      var open = header.classList.toggle("nav-open");
      document.body.classList.toggle("nav-open", open);
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      navToggle.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
    });

    $all(".site-nav a").forEach(function (a) {
      a.addEventListener("click", function () {
        if (header.classList.contains("nav-open")) closeNav();
      });
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 1000) closeNav();
    });
  }

  /* ---------------------------------------------------------------- 年份 */
  $all("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* ---------------------------------------------------------------- 图片加载失败兜底 */
  $all("img[data-fallback]").forEach(function (img) {
    img.addEventListener("error", function () {
      if (img.dataset.failed) return;
      img.dataset.failed = "1";
      var fb = document.createElement("div");
      fb.className = "img-fallback";
      fb.setAttribute("role", "img");
      fb.setAttribute("aria-label", img.getAttribute("alt") || "");
      fb.innerHTML =
        '<span class="img-fallback-mark" aria-hidden="true">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" width="26" height="26"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5"/></svg>' +
        "</span>" +
        '<span class="img-fallback-text">' +
        (img.getAttribute("alt") || "图片暂时无法加载") +
        "</span>";
      if (img.parentNode) img.parentNode.replaceChild(fb, img);
    });
  });

  /* ---------------------------------------------------------------- 阅读进度条 */
  var progressBar = $(".reading-progress span");
  var articleBody = $("[data-article-body]");

  if (progressBar && articleBody) {
    var updateProgress = function () {
      var rect = articleBody.getBoundingClientRect();
      var top = rect.top + window.scrollY;
      var total = articleBody.offsetHeight - window.innerHeight + 280;
      var scrolled = window.scrollY - top + 220;
      var pct = total > 0 ? Math.min(1, Math.max(0, scrolled / total)) : 0;
      progressBar.style.width = (pct * 100).toFixed(1) + "%";
    };
    document.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    updateProgress();
  }

  /* ---------------------------------------------------------------- 文章目录高亮 */
  var tocLinks = $all(".toc-list a[href^='#']");
  if (tocLinks.length) {
    var headings = tocLinks
      .map(function (a) {
        return document.getElementById(decodeURIComponent(a.getAttribute("href").slice(1)));
      })
      .filter(Boolean);

    var setActive = function (id) {
      tocLinks.forEach(function (a) {
        var match = decodeURIComponent(a.getAttribute("href").slice(1)) === id;
        a.classList.toggle("is-active", match);
        if (match) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    };

    if ("IntersectionObserver" in window && headings.length) {
      var visible = {};
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            visible[entry.target.id] = entry.isIntersecting;
          });
          var current = null;
          for (var i = 0; i < headings.length; i++) {
            if (visible[headings[i].id]) {
              current = headings[i].id;
              break;
            }
          }
          if (!current) {
            for (var j = 0; j < headings.length; j++) {
              if (headings[j].getBoundingClientRect().top < 140) current = headings[j].id;
            }
          }
          if (current) setActive(current);
        },
        { rootMargin: "-90px 0px -66% 0px", threshold: 0 }
      );
      headings.forEach(function (h) {
        io.observe(h);
      });
    }
  }

  /* ---------------------------------------------------------------- 滚动显现 */
  var reveals = $all(".reveal");
  if (reveals.length) {
    var revealAll = function () {
      reveals.forEach(function (el) {
        el.classList.add("is-visible");
      });
    };
    if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      var ioFired = false;
      var ro = new IntersectionObserver(
        function (entries) {
          ioFired = true;
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              ro.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
      );
      reveals.forEach(function (el) {
        ro.observe(el);
      });
      window.addEventListener("load", function () {
        window.setTimeout(function () {
          if (!ioFired) revealAll();
        }, 1500);
      });
    } else {
      revealAll();
    }
  }

  /* ---------------------------------------------------------------- 回到顶部 */
  var backTop = $("[data-back-to-top]");
  if (backTop) {
    var toggleBackTop = function () {
      backTop.classList.toggle("is-visible", window.scrollY > 620);
    };
    document.addEventListener("scroll", toggleBackTop, { passive: true });
    backTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    toggleBackTop();
  }

  /* ---------------------------------------------------------------- 站内搜索 */
  var modal = $("[data-search-modal]");
  if (modal) {
    var input = $("[data-search-input]", modal);
    var resultsEl = $("[data-search-results]", modal);
    var index = null;
    var loading = false;
    var waiters = [];
    var focusIdx = -1;
    var HINT = "输入关键词，搜索文章、模块与工具。";

    var loadIndex = function (cb) {
      if (index) return cb(index);
      waiters.push(cb);
      if (loading) return;
      loading = true;
      fetch(root + "assets/data/articles.json")
        .then(function (r) {
          return r.json();
        })
        .then(function (data) {
          index = data;
          loading = false;
          var queue = waiters.slice();
          waiters = [];
          queue.forEach(function (fn) {
            try {
              fn(data);
            } catch (e) {
              /* ignore */
            }
          });
        })
        .catch(function () {
          loading = false;
          waiters = [];
          resultsEl.innerHTML = '<li class="search-empty">搜索索引加载失败，请检查网络后重试。</li>';
        });
    };

    var escapeHtml = function (s) {
      return String(s).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    };

    var render = function (items, query) {
      if (!items.length) {
        resultsEl.innerHTML =
          '<li class="search-empty">没有找到与「' + escapeHtml(query) + "」相关的内容，换个关键词试试。</li>";
        return;
      }
      resultsEl.innerHTML = items
        .map(function (it) {
          return (
            '<li class="search-result"><a href="' +
            escapeHtml(root + it.url) +
            '"><span class="r-title">' +
            escapeHtml(it.title) +
            '</span><span class="r-meta">' +
            escapeHtml(it.moduleName) +
            " · " +
            escapeHtml(it.readingTime) +
            " 分钟阅读 · " +
            escapeHtml(it.description) +
            "</span></a></li>"
          );
        })
        .join("");
      focusIdx = -1;
    };

    var search = function (q) {
      var query = q.trim().toLowerCase();
      loadIndex(function (data) {
        if (!query) {
          resultsEl.innerHTML = '<li class="search-empty">' + HINT + "</li>";
          return;
        }
        var terms = query.split(/\s+/).filter(Boolean);
        var scored = data
          .map(function (it) {
            var hay = (it.title + " " + it.description + " " + it.tags.join(" ") + " " + it.moduleName + " " + (it.keywords || "")).toLowerCase();
            var score = 0;
            var all = true;
            terms.forEach(function (t) {
              if (hay.indexOf(t) === -1) all = false;
              if (it.title.toLowerCase().indexOf(t) !== -1) score += 5;
              if (it.tags.join(" ").toLowerCase().indexOf(t) !== -1) score += 2;
              if (hay.indexOf(t) !== -1) score += 1;
            });
            return { it: it, score: all ? score : -1 };
          })
          .filter(function (x) {
            return x.score >= 0;
          })
          .sort(function (a, b) {
            return b.score - a.score;
          })
          .slice(0, 8)
          .map(function (x) {
            return x.it;
          });
        render(scored, q);
      });
    };

    var openSearch = function () {
      modal.classList.add("is-open");
      document.body.classList.add("modal-open");
      if (input) {
        input.focus();
        input.select();
      }
      loadIndex(function () {
        if (input && input.value.trim()) search(input.value);
        else resultsEl.innerHTML = '<li class="search-empty">' + HINT + "</li>";
      });
    };

    var closeSearch = function () {
      modal.classList.remove("is-open");
      document.body.classList.remove("modal-open");
    };

    $all("[data-search-open]").forEach(function (btn) {
      btn.addEventListener("click", openSearch);
    });
    $all("[data-search-close]", modal).forEach(function (btn) {
      btn.addEventListener("click", closeSearch);
    });

    if (input) {
      input.addEventListener("input", function () {
        search(input.value);
      });
      input.addEventListener("keydown", function (e) {
        var links = $all(".search-result a", resultsEl);
        if (e.key === "ArrowDown" && links.length) {
          e.preventDefault();
          focusIdx = (focusIdx + 1) % links.length;
          links[focusIdx].classList.add("is-focus");
          links[focusIdx].scrollIntoView({ block: "nearest" });
        } else if (e.key === "ArrowUp" && links.length) {
          e.preventDefault();
          focusIdx = (focusIdx - 1 + links.length) % links.length;
          links[focusIdx].classList.add("is-focus");
          links[focusIdx].scrollIntoView({ block: "nearest" });
        } else if (e.key === "Enter") {
          e.preventDefault();
          var target = links[Math.max(0, focusIdx)] || links[0];
          if (target) window.location.href = target.getAttribute("href");
        }
      });
    }

    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeSearch();
    });

    document.addEventListener("keydown", function (e) {
      var tag = (e.target && e.target.tagName) || "";
      var typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target && e.target.isContentEditable);
      if ((e.key === "/" && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) {
        e.preventDefault();
        openSearch();
      } else if (e.key === "Escape") {
        if (modal.classList.contains("is-open")) closeSearch();
        closeNav();
      }
    });
  }
})();
