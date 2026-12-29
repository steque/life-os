/* Life OS — 本地数据与交互工具库（供六个实践工具共用） */
(function () {
  "use strict";

  var PREFIX = "lifeos.v1.";

  function safeParse(raw, fallback) {
    try {
      var val = JSON.parse(raw);
      return val === null || val === undefined ? fallback : val;
    } catch (e) {
      return fallback;
    }
  }

  function read(key, fallback) {
    try {
      var raw = window.localStorage.getItem(PREFIX + key);
      if (raw === null) return fallback;
      return safeParse(raw, fallback);
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function remove(key) {
    try {
      window.localStorage.removeItem(PREFIX + key);
    } catch (e) {
      /* ignore */
    }
  }

  function exportAll() {
    var out = {};
    try {
      for (var i = 0; i < window.localStorage.length; i++) {
        var k = window.localStorage.key(i);
        if (k && k.indexOf(PREFIX) === 0) {
          out[k.slice(PREFIX.length)] = safeParse(window.localStorage.getItem(k), null);
        }
      }
    } catch (e) {
      /* ignore */
    }
    return out;
  }

  function clearAll() {
    try {
      var keys = [];
      for (var i = 0; i < window.localStorage.length; i++) {
        var k = window.localStorage.key(i);
        if (k && k.indexOf(PREFIX) === 0) keys.push(k);
      }
      keys.forEach(function (k) {
        window.localStorage.removeItem(k);
      });
    } catch (e) {
      /* ignore */
    }
  }

  function download(filename, content, mime) {
    var blob = new Blob([content], { type: mime || "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1500);
  }

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function isoDate(d) {
    var date = d instanceof Date ? d : new Date();
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
  }

  function parseISO(str) {
    var parts = String(str).split("-").map(Number);
    return new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function toastWrap() {
    var wrap = document.querySelector(".toast-wrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.className = "toast-wrap";
      wrap.setAttribute("aria-live", "polite");
      document.body.appendChild(wrap);
    }
    return wrap;
  }

  function toast(message, duration) {
    var wrap = toastWrap();
    var el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    wrap.appendChild(el);
    setTimeout(function () {
      el.style.transition = "opacity .3s";
      el.style.opacity = "0";
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 320);
    }, duration || 2200);
  }

  /* 顶部数据栏：导出 / 导入 / 清空 */
  function initDataBar(opts) {
    var bar = document.querySelector("[data-data-bar]");
    if (!bar) return;
    var status = bar.querySelector("[data-save-status]");
    var setStatus = function (text) {
      if (status) status.textContent = text;
    };

    var exportBtn = bar.querySelector("[data-export]");
    var importBtn = bar.querySelector("[data-import]");
    var importInput = bar.querySelector("[data-import-file]");
    var clearBtn = bar.querySelector("[data-clear]");

    if (exportBtn) {
      exportBtn.addEventListener("click", function () {
        var data = opts.exportData ? opts.exportData() : exportAll();
        var name = (opts.filePrefix || "life-os-data") + "-" + isoDate() + ".json";
        download(name, JSON.stringify(data, null, 2), "application/json;charset=utf-8");
        toast("数据已导出为 JSON 文件");
      });
    }

    if (importBtn && importInput) {
      importBtn.addEventListener("click", function () {
        importInput.click();
      });
      importInput.addEventListener("change", function () {
        var file = importInput.files && importInput.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          var parsed = safeParse(reader.result, null);
          if (!parsed || typeof parsed !== "object") {
            toast("文件格式不正确，导入失败");
            return;
          }
          try {
            if (opts.importData) opts.importData(parsed);
            else {
              Object.keys(parsed).forEach(function (k) {
                write(k, parsed[k]);
              });
            }
            toast("数据已导入");
            if (opts.onChange) opts.onChange();
          } catch (err) {
            toast("导入失败，请检查数据格式");
          }
        };
        reader.readAsText(file);
        importInput.value = "";
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        var ok = window.confirm(opts.clearConfirm || "确定要清空本工具保存的全部数据吗？此操作无法撤销。");
        if (!ok) return;
        if (opts.clearData) opts.clearData();
        else clearAll();
        toast("数据已清空");
        if (opts.onChange) opts.onChange();
      });
    }

    return { setStatus: setStatus };
  }

  window.LifeOS = {
    store: {
      prefix: PREFIX,
      read: read,
      write: write,
      remove: remove,
      exportAll: exportAll,
      clearAll: clearAll,
    },
    util: {
      download: download,
      pad: pad,
      isoDate: isoDate,
      parseISO: parseISO,
      uid: uid,
      escapeHtml: escapeHtml,
      toast: toast,
    },
    initDataBar: initDataBar,
  };
})();
