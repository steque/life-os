// 轻量 Markdown 渲染器（无第三方依赖）
// 支持：标题(##/###/####)、段落、加粗/斜体/删除线/行内代码、链接/图片、
// 无序/有序/任务列表（含一级嵌套）、引用、表格、代码块、分隔线、:::callout 容器
import { icon } from "./icons.mjs";

const CALLOUTS = {
  tip: { cls: "callout-tip", icon: "lightbulb", title: "实践提示" },
  warn: { cls: "callout-warn", icon: "alert", title: "注意" },
  note: { cls: "callout-note", icon: "info", title: "补充说明" },
  case: { cls: "callout-case", icon: "file-text", title: "示例" },
  key: { cls: "callout-note", icon: "star", title: "关键要点" },
};

export function escapeHtml(str) {
  return String(str == null ? "" : str).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));
}

function stripInline(text) {
  return String(text)
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/~~(.+?)~~/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/<[^>]+>/g, "")
    .trim();
}

export function renderMarkdown(md, opts = {}) {
  const rel = opts.rel || "";
  const toc = [];
  let headingSeq = 0;

  function rewriteUrl(url) {
    const u = String(url).trim();
    if (/^(https?:|mailto:|tel:|#)/i.test(u)) return u;
    if (u.startsWith("/")) return rel + u.slice(1);
    return u;
  }

  function inline(raw) {
    let text = String(raw);
    const codeTokens = [];
    text = text.replace(/`([^`]+)`/g, (_, code) => {
      codeTokens.push(code);
      return `\u0000C${codeTokens.length - 1}\u0000`;
    });
    text = text.replace(/&/g, "&amp;");
    text = text.replace(/<(?![\/]?(?:br|mark|kbd|sub|sup|abbr)\b)/gi, "&lt;");

    // 图片
    text = text.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (_, alt, src) => {
      return `<img src="${rewriteUrl(src)}" alt="${alt}" loading="lazy" data-fallback>`;
    });

    // 链接
    text = text.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (_, label, href) => {
      const url = rewriteUrl(href);
      const external = /^https?:/i.test(url);
      return `<a href="${url}"${external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${label}</a>`;
    });

    // 裸链接
    text = text.replace(/(^|[\s（(])((?:https?:\/\/)[^\s<）)]+)/g, (m, pre, url) => {
      return `${pre}<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`;
    });

    text = text.replace(/\*\*([\s\S]+?)\*\*/g, "<strong>$1</strong>");
    text = text.replace(/__([\s\S]+?)__/g, "<strong>$1</strong>");
    text = text.replace(/~~([\s\S]+?)~~/g, "<del>$1</del>");
    text = text.replace(/(^|[^*])\*([^\s*](?:[^*]*?[^\s*])?)\*(?!\*)/g, "$1<em>$2</em>");

    text = text.replace(/\u0000C(\d+)\u0000/g, (_, idx) => `<code>${escapeHtml(codeTokens[Number(idx)])}</code>`);
    return text;
  }

  function isBlockStart(line) {
    return (
      /^```/.test(line) ||
      /^:::/.test(line) ||
      /^#{2,4}\s+/.test(line) ||
      /^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line) ||
      /^>\s?/.test(line) ||
      /^\s*\|.*\|\s*$/.test(line) ||
      /^(\s*)([-*+]|\d+[.)])\s+/.test(line) ||
      /^<[a-zA-Z][^>]*>/.test(line.trim())
    );
  }

  function parseList(lines, start) {
    const items = [];
    let i = start;
    const firstMarker = lines[start].match(/^(\s*)([-*+]|\d+[.)])\s+/);
    const baseIndent = firstMarker[1].length;
    const ordered = /\d/.test(firstMarker[2]);

    while (i < lines.length) {
      const line = lines[i];
      const m = line.match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);
      if (m && m[1].length === baseIndent && /\d/.test(m[2]) === ordered) {
        items.push({ text: [m[3]], nested: [] });
        i++;
        continue;
      }
      if (m && m[1].length > baseIndent) {
        // 嵌套列表
        const nestedStart = i;
        let j = i;
        while (j < lines.length) {
          const mm = lines[j].match(/^(\s*)([-*+]|\d+[.)])\s+/);
          if (mm && mm[1].length > baseIndent) {
            j++;
            continue;
          }
          break;
        }
        const nested = parseList(lines.slice(nestedStart, j), 0);
        items[items.length - 1].nested.push(nested.html);
        i = j;
        continue;
      }
      if (line.trim() && /^\s{2,}/.test(line) && items.length) {
        items[items.length - 1].text.push(line.trim());
        i++;
        continue;
      }
      break;
    }

    const tag = ordered ? "ol" : "ul";
    let html = `<${tag}>`;
    items.forEach((it) => {
      let text = it.text.join("\n").trim();
      let taskCls = "";
      let box = "";
      const task = text.match(/^\[([ xX])\]\s+(.*)$/);
      if (task) {
        const done = task[1].toLowerCase() === "x";
        taskCls = ' class="task-item"';
        box = `<span class="task-box${done ? " is-done" : ""}" aria-hidden="true">${done ? "✓" : ""}</span>`;
        text = task[2];
      }
      html += `<li${taskCls}>${box}${inline(text)}${it.nested.join("")}</li>`;
    });
    html += `</${tag}>`;
    return { html, next: i };
  }

  function parseTable(lines, start) {
    const splitRow = (line) =>
      line
        .trim()
        .replace(/^\|/, "")
        .replace(/\|$/, "")
        .split("|")
        .map((c) => c.trim());

    const head = splitRow(lines[start]);
    const alignRow = splitRow(lines[start + 1]);
    const aligns = alignRow.map((c) => {
      if (/^:.*:$/.test(c)) return "center";
      if (/^.*:$/.test(c)) return "right";
      return "left";
    });
    let i = start + 2;
    const rows = [];
    while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) {
      rows.push(splitRow(lines[i]));
      i++;
    }
    let html = '<div class="table-wrap"><table><thead><tr>';
    head.forEach((c, idx) => {
      html += `<th style="text-align:${aligns[idx] || "left"}">${inline(c)}</th>`;
    });
    html += "</tr></thead><tbody>";
    rows.forEach((r) => {
      html += "<tr>";
      head.forEach((_, idx) => {
        html += `<td style="text-align:${aligns[idx] || "left"}">${inline(r[idx] || "")}</td>`;
      });
      html += "</tr>";
    });
    html += "</tbody></table></div>";
    return { html, next: i };
  }

  function parseBlocks(lines) {
    let out = "";
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];

      if (!line.trim()) {
        i++;
        continue;
      }

      // 代码块
      const fence = line.match(/^```(\w*)\s*$/);
      if (fence) {
        const code = [];
        i++;
        while (i < lines.length && !/^```\s*$/.test(lines[i])) {
          code.push(lines[i]);
          i++;
        }
        i++;
        out += `<pre><code${fence[1] ? ` class="lang-${fence[1]}"` : ""}>${escapeHtml(code.join("\n"))}</code></pre>\n`;
        continue;
      }

      // ::: 容器
      const cont = line.match(/^:::\s*(\w+)(?:\s+(.*))?$/);
      if (cont) {
        const type = CALLOUTS[cont[1]] ? cont[1] : "note";
        const meta = CALLOUTS[type];
        const title = (cont[2] || meta.title).trim();
        const inner = [];
        i++;
        while (i < lines.length && lines[i].trim() !== ":::") {
          inner.push(lines[i]);
          i++;
        }
        i++;
        out += `<div class="callout ${meta.cls}"><div class="callout-title">${icon(meta.icon)}<span>${escapeHtml(title)}</span></div>${parseBlocks(inner)}</div>\n`;
        continue;
      }

      // 标题
      const h = line.match(/^(#{2,4})\s+(.+?)\s*#*\s*$/);
      if (h) {
        const level = h[1].length;
        const text = inline(h[2]);
        if (level <= 3) {
          const id = `sec-${++headingSeq}`;
          toc.push({ level, id, text: stripInline(h[2]) });
          out += `<h${level} id="${id}">${text}</h${level}>\n`;
        } else {
          out += `<h4>${text}</h4>\n`;
        }
        i++;
        continue;
      }

      // 分隔线
      if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
        out += "<hr>\n";
        i++;
        continue;
      }

      // 引用
      if (/^>\s?/.test(line)) {
        const quoted = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) {
          quoted.push(lines[i].replace(/^>\s?/, ""));
          i++;
        }
        out += `<blockquote>${parseBlocks(quoted)}</blockquote>\n`;
        continue;
      }

      // 表格
      if (
        /^\s*\|.*\|\s*$/.test(line) &&
        i + 1 < lines.length &&
        /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(lines[i + 1]) &&
        lines[i + 1].includes("|")
      ) {
        const t = parseTable(lines, i);
        out += t.html + "\n";
        i = t.next;
        continue;
      }

      // 列表
      if (/^(\s*)([-*+]|\d+[.)])\s+/.test(line)) {
        const t = parseList(lines, i);
        out += t.html + "\n";
        i = t.next;
        continue;
      }

      // 原始 HTML 块
      if (/^<[a-zA-Z][^>]*>/.test(line.trim())) {
        const raw = [];
        while (i < lines.length && lines[i].trim() && !/^```/.test(lines[i])) {
          raw.push(lines[i]);
          i++;
        }
        out += raw.join("\n") + "\n";
        continue;
      }

      // 段落
      const para = [line];
      i++;
      while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) {
        para.push(lines[i]);
        i++;
      }
      out += `<p>${inline(para.join("\n"))}</p>\n`;
    }
    return out;
  }

  const normalized = String(md).replace(/\r\n?/g, "\n").replace(/^\n+/, "");
  const html = parseBlocks(normalized.split("\n"));
  return { html, toc };
}

/** 统计正文字数（中文字符 + 英文/数字词）与预计阅读时间 */
export function countText(md) {
  const plain = stripInline(
    String(md)
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/^:::\s*\w*.*$/gm, " ")
      .replace(/^\s*\|.*\|\s*$/gm, " ")
      .replace(/^#{1,6}\s+/gm, "")
  );
  const cjk = (plain.match(/[\u4e00-\u9fff]/g) || []).length;
  const latin = (plain.replace(/[\u4e00-\u9fff]/g, " ").match(/[A-Za-z0-9]+/g) || []).length;
  const total = cjk + latin;
  const minutes = Math.max(3, Math.round(cjk / 420 + latin / 200));
  return { chars: total, cjk, minutes };
}
