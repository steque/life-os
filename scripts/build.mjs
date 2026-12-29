// Life OS 静态站点生成器
// 用法：node scripts/build.mjs
// 读取 content/ 下的配置、文章（Markdown）与工具页面片段，输出纯静态 HTML 到仓库根目录。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { site, principles, systemLayers, modules, moduleById, tools, toolById } from "../content/site.mjs";
import { icon, githubIcon, brandMark, faviconSvg, spriteSvg, standaloneIcon, icons } from "./icons.mjs";
import { renderMarkdown, countText, escapeHtml } from "./markdown.mjs";
import {
  systemArchitectureSvg,
  lifeBalanceWheelSvg,
  goalTreeSvg,
  timeAllocationSvg,
  energyModelSvg,
  weeklyReviewFlowSvg,
  allInfographicFiles,
} from "./infographics.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const BASE = site.baseUrl;

/* --------------------------------------------------------------------------
   工具函数
   -------------------------------------------------------------------------- */
function writeFileSafe(relPath, content) {
  const full = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, "utf8");
}

function readJsonSafe(relPath, fallback) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(full, "utf8"));
  } catch (e) {
    return fallback;
  }
}

const images = readJsonSafe("content/images.json", {});

function img(key, { alt, rel = "", cls = "", eager = false } = {}) {
  const meta = images[key];
  const altText = alt || (meta && meta.alt) || "";
  if (!meta || !meta.file) {
    return `<div class="img-fallback" role="img" aria-label="${escapeHtml(altText || "配图")}"><span class="img-fallback-text">${escapeHtml(altText || "配图")}</span></div>`;
  }
  return `<img src="${rel}${meta.file}" alt="${escapeHtml(altText)}"${
    cls ? ` class="${cls}"` : ""
  } decoding="async" ${eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"'} data-fallback${
    meta.width && meta.height ? ` width="${meta.width}" height="${meta.height}"` : ""
  }>`;
}

function ogImageUrl(key) {
  const meta = images[key];
  if (meta && meta.file) return `${BASE}/${meta.file}`;
  return `${BASE}/assets/images/hero/hero-ridge.webp`;
}

function moduleStyle(m) {
  return `--accent:${m.accent};--accent-soft:${m.accentSoft}`;
}

function modHref(rel, m) {
  return `${rel}${m.path}/`;
}

function articleHref(rel, a) {
  return `${rel}articles/${a.slug}/`;
}

function breadcrumbHtml(rel, items) {
  const parts = items
    .map((it, i) => {
      if (i === items.length - 1) return `<li><span aria-current="page">${escapeHtml(it.name)}</span></li>`;
      return `<li><a href="${it.href}">${escapeHtml(it.name)}</a></li>`;
    })
    .join("");
  return `<nav class="breadcrumb" aria-label="面包屑导航"><div class="container"><ol class="breadcrumb-list">${parts}</ol></div></nav>`;
}

/* --------------------------------------------------------------------------
   加载文章
   -------------------------------------------------------------------------- */
function parseFrontmatter(raw) {
  const text = raw.replace(/\r\n?/g, "\n");
  const m = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { data: {}, body: text };
  const data = {};
  m[1].split("\n").forEach((line) => {
    const idx = line.indexOf(":");
    if (idx === -1) return;
    const key = line.slice(0, idx).trim();
    let val = line.slice(idx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (val.startsWith("[") && val.endsWith("]")) {
      data[key] = val
        .slice(1, -1)
        .split(",")
        .map((s) => s.trim().replace(/^["']|["']$/g, ""))
        .filter(Boolean);
    } else {
      data[key] = val;
    }
  });
  return { data, body: text.slice(m[0].length) };
}

function loadArticles() {
  const baseDir = path.join(ROOT, "content", "articles");
  const all = [];
  for (const m of modules) {
    const dir = path.join(baseDir, m.id);
    if (!fs.existsSync(dir)) continue;
    const files = fs.readdirSync(dir).filter((f) => f.endsWith(".md"));
    const list = [];
    for (const f of files) {
      const raw = fs.readFileSync(path.join(dir, f), "utf8");
      const { data, body } = parseFrontmatter(raw);
      const slug = (data.slug || f.replace(/\.md$/, "")).replace(/^\d+-/, "");
      const { html, toc } = renderMarkdown(body, { rel: "../../" });
      const stat = countText(body);
      list.push({
        module: m,
        slug,
        title: data.title || slug,
        description: data.description || "",
        order: Number(data.order || 999),
        tags: Array.isArray(data.tags) ? data.tags : String(data.tags || "").split(",").map((s) => s.trim()).filter(Boolean),
        featured: String(data.featured).toLowerCase() === "true",
        date: data.date || site.updated,
        cover: data.cover || "",
        body,
        bodyHtml: html,
        toc,
        chars: stat.chars,
        minutes: stat.minutes,
        file: `content/articles/${m.id}/${f}`,
      });
    }
    list.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
    list.forEach((a, i) => {
      a.index = i;
      a.coverKey = a.cover && (images[a.cover] || a.cover.startsWith("assets/")) ? a.cover : m.images[i % m.images.length];
    });
    all.push(...list);
  }
  const seen = new Map();
  for (const a of all) {
    if (seen.has(a.slug)) {
      throw new Error(`文章 slug 重复：${a.slug}（${a.file} 与 ${seen.get(a.slug)}）`);
    }
    seen.set(a.slug, a.file);
  }
  return all;
}

const articles = loadArticles();
const byModule = Object.fromEntries(modules.map((m) => [m.id, articles.filter((a) => a.module.id === m.id)]));

/* --------------------------------------------------------------------------
   公共布局
   -------------------------------------------------------------------------- */
function headerHtml(rel, active) {
  const home = `${rel}index.html`;
  const dropdown = modules
    .map(
      (m) => `<a class="dropdown-link" href="${modHref(rel, m)}" style="${moduleStyle(m)}">
        <span class="dropdown-ico">${icon(m.icon)}</span>
        <span><span class="dropdown-name">${m.name}</span><span class="dropdown-sub">${m.tagline}</span></span>
      </a>`
    )
    .join("\n");

  const navLink = (href, key, label) =>
    `<li class="nav-item"><a class="nav-link${active === key ? " is-active" : ""}" href="${href}"${
      active === key ? ' aria-current="page"' : ""
    }>${label}</a></li>`;

  return `<header class="site-header" id="siteHeader">
  <div class="container header-inner">
    <a class="brand" href="${home}" aria-label="${site.name} · 返回首页">
      ${brandMark(36)}
      <span class="brand-text"><span class="brand-name">${site.name}</span><span class="brand-en">Life OS</span></span>
    </a>
    <nav class="site-nav" id="siteNav" aria-label="主导航">
      <ul class="nav-list">
        ${navLink(home, "home", "首页")}
        <li class="nav-item has-dropdown">
          <a class="nav-link${active === "modules" ? " is-active" : ""}" href="${home}#modules" aria-haspopup="true">知识体系${icon("chevron-down", "chev")}</a>
          <div class="dropdown" role="group" aria-label="八大知识模块">
            ${dropdown}
          </div>
        </li>
        ${navLink(`${rel}tools/`, "tools", "实用工具")}
        ${navLink(`${rel}reading-list/`, "reading", "阅读清单")}
        ${navLink(`${rel}about/`, "about", "关于")}
      </ul>
      <div class="mobile-nav-extra">
        <a class="btn btn-primary btn-sm" href="${rel}tools/">打开实践工具</a>
        <a class="btn btn-secondary btn-sm" href="${site.repoUrl}" target="_blank" rel="noopener">GitHub 仓库</a>
      </div>
    </nav>
    <div class="nav-actions">
      <button class="icon-btn" type="button" data-search-open aria-label="搜索站内文章">${icon("search")}</button>
      <a class="icon-btn github-link" href="${site.repoUrl}" target="_blank" rel="noopener" aria-label="GitHub 仓库">${githubIcon}</a>
      <button class="icon-btn nav-toggle" type="button" data-nav-toggle aria-label="打开菜单" aria-expanded="false" aria-controls="siteNav">
        ${icon("menu", "icon-menu")}${icon("close", "icon-close")}
      </button>
    </div>
  </div>
</header>`;
}

function footerHtml(rel) {
  const moduleLinks = modules
    .map((m) => `<li><a href="${modHref(rel, m)}">${m.name}</a></li>`)
    .join("");
  const toolLinks = tools.map((t) => `<li><a href="${rel}tools/${t.id}/">${t.name}</a></li>`).join("");
  return `<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-brand">
        <a class="brand" href="${rel}index.html" aria-label="${site.name} · 返回首页">
          ${brandMark(36)}
          <span class="brand-text"><span class="brand-name">${site.name}</span><span class="brand-en">Life OS</span></span>
        </a>
        <p>把人生当作一个系统来经营。用八大知识模块、深度文章与本地实践工具，帮助你把方向、目标、时间、精力与行动放进同一套可持续运转的系统。</p>
        <div class="footer-badges">
          <span class="tag">纯静态网站</span>
          <span class="tag">无需注册</span>
          <span class="tag">数据仅存本地</span>
        </div>
      </div>
      <div class="footer-col">
        <h3>知识体系</h3>
        <ul>${moduleLinks}</ul>
      </div>
      <div class="footer-col">
        <h3>实践工具</h3>
        <ul>
          ${toolLinks}
          <li><a href="${rel}tools/">全部工具与说明</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h3>关于</h3>
        <ul>
          <li><a href="${rel}reading-list/">阅读清单</a></li>
          <li><a href="${rel}about/">关于本站</a></li>
          <li><a href="${rel}sitemap/">网站地图</a></li>
          <li><a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans" target="_blank" rel="noopener">内容授权 CC BY-NC-SA 4.0</a></li>
          <li><a href="${site.repoUrl}" target="_blank" rel="noopener">GitHub 项目地址</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <span>© <span data-year>2026</span> ${site.name} Life OS · ${site.tagline}</span>
      <span class="footer-bottom-links">
        <a href="${site.githubPagesUrl}" target="_blank" rel="noopener">${site.githubPagesUrl.replace("https://", "")}</a>
        <a href="${site.repoUrl}/issues" target="_blank" rel="noopener">反馈与建议</a>
        <span>本站内容为一般性自我管理参考，不构成医疗、心理或财务专业建议。</span>
      </span>
    </div>
  </div>
</footer>`;
}

function searchModalHtml(rel) {
  return `<div class="search-modal" data-search-modal role="dialog" aria-modal="true" aria-label="站内搜索">
  <div class="search-dialog">
    <div class="search-top">
      ${icon("search")}
      <input type="search" placeholder="搜索文章、主题或关键词……" data-search-input aria-label="搜索关键词" autocomplete="off">
      <button type="button" class="search-close" data-search-close>ESC</button>
    </div>
    <ul class="search-results" data-search-results>
      <li class="search-empty">输入关键词，搜索文章、模块与工具。</li>
    </ul>
    <div class="search-foot">
      <span>快捷键 / 或 Ctrl+K 打开</span>
      <span>↑ ↓ 选择，Enter 打开</span>
      <span>Esc 关闭</span>
    </div>
  </div>
</div>
<a class="back-to-top" href="#top" data-back-to-top aria-label="回到顶部">${icon("arrow-up")}</a>`;
}

function layout(opts) {
  const {
    rel = "",
    route = "/",
    title,
    description,
    bodyClass = "",
    active = "",
    main,
    scripts = [],
    jsonLd = [],
    ogImage = "/assets/images/hero/hero-ridge.webp",
    ogType = "website",
    progress = false,
    keywords = "",
  } = opts;
  const canonical = `${BASE}${route}`;
  const fullTitle = title.includes(site.name) ? title : `${title} | ${site.name}`;
  const ld = jsonLd
    .map((obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`)
    .join("\n");

  return `<!DOCTYPE html>
<html lang="zh-CN" data-root="${rel}" id="top">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(fullTitle)}</title>
<meta name="description" content="${escapeHtml(description)}">
${keywords ? `<meta name="keywords" content="${escapeHtml(keywords)}">` : ""}
<meta name="author" content="${site.author}">
<meta name="theme-color" content="#102a43">
<link rel="canonical" href="${canonical}">
<link rel="icon" href="${rel}assets/images/icons/favicon.svg" type="image/svg+xml">
<script>document.documentElement.classList.add("js");</script>
<link rel="apple-touch-icon" href="${rel}assets/images/icons/favicon.svg">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${site.name} Life OS">
<meta property="og:locale" content="zh_CN">
<meta property="og:title" content="${escapeHtml(fullTitle)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${ogImage}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHtml(fullTitle)}">
<meta name="twitter:description" content="${escapeHtml(description)}">
<meta name="twitter:image" content="${ogImage}">
<link rel="stylesheet" href="${rel}assets/css/style.css">
${ld}
</head>
<body${bodyClass ? ` class="${bodyClass}"` : ""}>
<a class="skip-link" href="#main">跳到主要内容</a>
${progress ? '<div class="reading-progress" aria-hidden="true"><span></span></div>' : ""}
${headerHtml(rel, active)}
<main id="main">
${main}
</main>
${footerHtml(rel)}
${searchModalHtml(rel)}
<script src="${rel}assets/js/app.js" defer></script>
${scripts.map((s) => `<script src="${rel}assets/js/${s}" defer></script>`).join("\n")}
</body>
</html>
`;
}

/* --------------------------------------------------------------------------
   卡片组件
   -------------------------------------------------------------------------- */
function toolCard(tool, rel) {
  return `<a class="tool-card" href="${rel}tools/${tool.id}/" style="${moduleStyle({ accent: tool.accent, accentSoft: mixSoft(tool.accent) })}">
    <span class="tool-icon">${icon(tool.icon)}</span>
    <h3>${tool.name}</h3>
    <p>${tool.short}</p>
    <span class="tool-card-foot"><span>${tool.en}</span><span class="go">打开工具 ${icon("arrow-right")}</span></span>
  </a>`;
}

function mixSoft(hex) {
  const map = {
    "#4f7a63": "#e6efe9",
    "#a8623f": "#f6ebe3",
    "#3f6f96": "#e6eff6",
    "#5d6f8a": "#e8ebf1",
    "#7a6a55": "#f0ebe2",
  };
  return map[hex] || "#efeae0";
}

function articleCard(a, rel) {
  const m = a.module;
  return `<article class="article-card">
    <a class="article-card-media" href="${articleHref(rel, a)}" tabindex="-1" aria-hidden="true">${img(a.coverKey, { rel })}</a>
    <div class="article-card-body">
      <div class="article-meta">
        <span class="badge badge-dot" style="${moduleStyle(m)}">${m.name}</span>
        <span class="dot">${a.minutes} 分钟阅读</span>
      </div>
      <h3 class="article-card-title"><a href="${articleHref(rel, a)}">${a.title}</a></h3>
      <p class="article-card-summary">${a.description}</p>
      <div class="article-card-foot">
        <a class="text-link" href="${articleHref(rel, a)}">阅读全文 ${icon("arrow-right")}</a>
      </div>
    </div>
  </article>`;
}

/* --------------------------------------------------------------------------
   首页
   -------------------------------------------------------------------------- */
function buildHome() {
  const rel = "";
  const featured = [];
  const seenSlugs = new Set();
  articles.filter((a) => a.featured).forEach((a) => {
    if (featured.length < 3 && !seenSlugs.has(a.slug)) {
      featured.push(a);
      seenSlugs.add(a.slug);
    }
  });
  const fallbackModules = ["life-direction", "time-management", "habits-execution", "energy-management", "life-review", "goal-management"];
  for (const mid of fallbackModules) {
    if (featured.length >= 3) break;
    const a = (byModule[mid] || [])[0];
    if (a && !seenSlugs.has(a.slug)) {
      featured.push(a);
      seenSlugs.add(a.slug);
    }
  }

  const principleStyles = [
    "background:linear-gradient(135deg,#e6eff6,#f3f8fb);color:#2f587a",
    "background:linear-gradient(135deg,#e6efe9,#f2f8f4);color:#3c6250",
    "background:linear-gradient(135deg,#f7f0e1,#fbf7ee);color:#8a6a30",
    "background:linear-gradient(135deg,#ece9f4,#f6f4fa);color:#54477a",
  ];

  const principlesHtml = principles
    .map(
      (p, i) => `<article class="principle-card reveal">
        <div class="principle-top">
          <span class="principle-icon" style="${principleStyles[i]}">${icon(p.icon)}</span>
          <span class="principle-no">${p.no}</span>
        </div>
        <h3>${p.title}</h3>
        <p class="principle-sub">${p.subtitle}</p>
        <p>${p.text}</p>
      </article>`
    )
    .join("\n");

  const layersNotes = systemLayers
    .map(
      (l, i) => `<a class="layer-note" href="${rel}${moduleById[l.module].path}/">
        <span class="layer-note-no">0${i + 1}</span>
        <div class="layer-note-body"><h3>${l.name} <span style="font-family:var(--font-serif);font-size:12px;letter-spacing:.1em;color:#8ea6ba;font-weight:400;margin-left:6px">${l.en.toUpperCase()}</span></h3><p>${l.desc}</p></div>
      </a>`
    )
    .join("\n");

  const moduleCards = modules
    .map((m) => {
      const list = byModule[m.id] || [];
      return `<article class="module-card reveal" style="${moduleStyle(m)}">
        <div class="module-card-media">
          ${img(m.cover, { rel })}
          <span class="module-card-no">模块 0${m.order}</span>
          <span class="module-card-en">${m.en}</span>
        </div>
        <div class="module-card-body">
          <h3 class="module-card-title"><a href="${modHref(rel, m)}">${m.name}</a></h3>
          <p class="module-card-summary">${m.summary}</p>
          <div class="module-card-question"><span>核心问题</span>${m.question}</div>
          <ul class="module-card-topics">${m.keywords.slice(0, 4).map((k) => `<li>${k}</li>`).join("")}</ul>
          <div class="module-card-foot">
            <span class="module-card-count">${list.length} 篇深度文章 · ${m.tools.length} 个实践工具</span>
            <a class="text-link" href="${modHref(rel, m)}">查看模块 ${icon("arrow-right")}</a>
          </div>
        </div>
      </article>`;
    })
    .join("\n");

  const toolCards = tools.map((t) => toolCard(t, rel)).join("\n");

  const main = `
<section class="hero">
  <div class="container">
    <div class="hero-grid">
      <div class="hero-copy">
        <span class="eyebrow">Life OS · 个人成长知识体系</span>
        <h1 class="hero-title">人生操作系统<span class="accent-bar" aria-hidden="true"></span></h1>
        <p class="hero-tagline">${site.tagline}</p>
        <p class="hero-en">${site.enTagline}</p>
        <div class="hero-desc">
          <p>人生是一场长期运行的系统工程。</p>
          <p>我们无法控制所有事情，但可以重新设计自己的方向、目标、时间、精力和行动方式。</p>
          <p>通过一套简单、清晰、可持续的方法，让每一天的行动逐渐靠近自己真正想要的人生。</p>
        </div>
        <div class="hero-actions">
          <a class="btn btn-primary btn-lg" href="${rel}tools/life-balance/">开始构建我的人生系统 ${icon("arrow-right", "icon-arrow")}</a>
          <a class="btn btn-secondary btn-lg" href="#modules">探索知识体系</a>
        </div>
        <ul class="hero-meta">
          <li>${icon("layers")}8 大知识模块</li>
          <li>${icon("file-text")}${articles.length} 篇深度文章</li>
          <li>${icon("grid")}6 个交互工具</li>
          <li>${icon("shield")}数据只保存在本机</li>
        </ul>
      </div>
      <div class="hero-media">
        <figure class="hero-photo">
          ${img("hero-ridge", { rel, eager: true })}
          <figcaption class="hero-photo-caption">
            <div class="kicker">The Long View</div>
            <div class="quote">方向比速度更重要，<br>系统比意志更可靠。</div>
          </figcaption>
        </figure>
        <div class="hero-float">
          <div class="hero-float-title"><span>LIFE OS LOOP</span><span class="pulse" aria-hidden="true"></span></div>
          <div class="hero-loop"><span>方向</span><span class="sep">→</span><span>目标</span><span class="sep">→</span><span>资源</span><span class="sep">→</span><span>执行</span><span class="sep">→</span><span>反馈</span></div>
          <p class="hero-float-note">五层系统彼此支撑，反馈再回到方向，形成可以长期运转的闭环。</p>
        </div>
      </div>
    </div>
    <div class="hero-stats">
      <div class="hero-stat"><div class="hero-stat-value">8</div><div class="hero-stat-label">大知识模块，覆盖人生管理的关键领域</div></div>
      <div class="hero-stat"><div class="hero-stat-value">${articles.length}</div><div class="hero-stat-label">篇深度中文文章，平均 2000 字以上</div></div>
      <div class="hero-stat"><div class="hero-stat-value">6</div><div class="hero-stat-label">个可直接使用的本地交互工具</div></div>
      <div class="hero-stat"><div class="hero-stat-value">0<small>条</small></div><div class="hero-stat-label">数据上传，所有记录只保存在浏览器</div></div>
    </div>
  </div>
</section>

<section class="section section-white" id="principles">
  <div class="container">
    <div class="section-head">
      <div class="section-head-left">
        <span class="eyebrow">Why a Life OS</span>
        <h2 class="section-title">为什么需要一套人生操作系统？</h2>
        <p class="section-desc">零散的技巧解决不了整体问题。当方向、目标、资源、执行与反馈彼此脱节时，越努力越像在原地打转。一套系统的作用，是让这些部分互相对齐、持续运转，并在环境变化时自我修正。</p>
      </div>
    </div>
    <div class="principles-grid">${principlesHtml}</div>
  </div>
</section>

<section class="section section-dark" id="system">
  <div class="container">
    <div class="section-head">
      <div class="section-head-left">
        <span class="eyebrow">The Operating System</span>
        <h2 class="section-title">人生操作系统全景图</h2>
        <p class="section-desc">它不是五个孤立的步骤，而是一个首尾相连的循环：方向决定目标，目标需要资源，资源通过执行变成结果，结果经由反馈回到方向与系统本身。</p>
      </div>
    </div>
    <div class="layers-wrap">
      <div class="layers-figure reveal">${systemArchitectureSvg()}</div>
      <div class="layers-notes">${layersNotes}</div>
    </div>
    <p class="layers-caption">使用建议：第一次接触这套框架时，不必从第一层开始逐层填满。先做一次人生平衡评估，找到当前最想改善的领域，再进入对应模块阅读，并用工具把方法落到日常。点击任意一层可进入对应知识模块。</p>
  </div>
</section>

<section class="section section-cream" id="modules">
  <div class="container">
    <div class="section-head">
      <div class="section-head-left">
        <span class="eyebrow">Eight Modules</span>
        <h2 class="section-title">八大知识模块</h2>
        <p class="section-desc">每个模块围绕一个真实问题展开，由多篇深度文章、动画式信息图与配套工具组成。你可以按顺序系统学习，也可以带着自己的问题直接进入。</p>
      </div>
      <a class="btn btn-secondary" href="${rel}reading-list/">查看全部文章 ${icon("arrow-right")}</a>
    </div>
    <div class="modules-grid">${moduleCards}</div>
  </div>
</section>

<section class="section section-white" id="featured">
  <div class="container">
    <div class="section-head">
      <div class="section-head-left">
        <span class="eyebrow">Editor's Picks</span>
        <h2 class="section-title">推荐内容</h2>
        <p class="section-desc">如果你不知道从哪里开始，先读这几篇。它们分别回答：为什么努力却没有方向、如何把想法变成目标、以及怎样建立长期可用的系统。</p>
      </div>
      <a class="btn btn-ghost" href="${rel}reading-list/">全部文章 ${icon("arrow-right")}</a>
    </div>
    <div class="featured-grid">${featured.map((a) => articleCard(a, rel)).join("\n")}</div>
  </div>
</section>

<section class="section section-cream" id="how">
  <div class="container">
    <div class="section-head">
      <div class="section-head-left">
        <span class="eyebrow">How to Start</span>
        <h2 class="section-title">如何开始使用这套系统</h2>
        <p class="section-desc">不必等到「准备好了」再开始。用一个下午完成第一步，然后把它放进每周的固定节奏里。</p>
      </div>
    </div>
    <div class="steps-grid steps-grid-3">
      <div class="step-card reveal"><h3>做一次系统体检</h3><p>打开「人生平衡评估」，给八个生活维度打分。看清哪里被长期忽略，再决定先从哪个模块开始。</p></div>
      <div class="step-card reveal"><h3>读透一个模块</h3><p>不要一次收藏八篇。选择一个最贴近当下困境的模块，按顺序读完，边读边写下可以马上尝试的一件事。</p></div>
      <div class="step-card reveal"><h3>建立周节奏</h3><p>每周日花 20 分钟做计划与复盘：回顾目标进度，写下下周最重要的三件事，然后让系统自己运转。</p></div>
    </div>
  </div>
</section>

<section class="section section-white" id="tools">
  <div class="container">
    <div class="section-head">
      <div class="section-head-left">
        <span class="eyebrow">Practical Tools</span>
        <h2 class="section-title">实践工具</h2>
        <p class="section-desc">知识只有被使用才会变成能力。下面六个工具都可以直接在浏览器里使用，无需注册；数据保存在本机，随时可以导出或清空。</p>
      </div>
      <a class="btn btn-ghost" href="${rel}tools/">工具使用说明 ${icon("arrow-right")}</a>
    </div>
    <div class="tools-grid">${toolCards}</div>
    <div class="tools-note">
      <span>${icon("shield")} 所有数据仅保存在你的浏览器本地（LocalStorage），不会上传到任何服务器，也不需要在其他设备同步。</span>
      <a class="text-link" href="${rel}tools/">了解数据如何保存 ${icon("arrow-right")}</a>
    </div>
  </div>
</section>

<section class="section section-cream">
  <div class="container">
    <div class="cta-band">
      <div>
        <h2>先花 5 分钟，给现在的人生做一次体检</h2>
        <p>不用等到新年，也不必先读完所有文章。打开人生平衡评估，给八个维度打分，看看此刻的你最需要把精力放在哪里。</p>
      </div>
      <div class="cta-band-actions">
        <a class="btn btn-primary btn-lg" href="${rel}tools/life-balance/">开始人生平衡评估 ${icon("arrow-right", "icon-arrow")}</a>
        <a class="btn btn-secondary btn-lg" href="${rel}reading-list/">浏览阅读清单</a>
      </div>
    </div>
  </div>
</section>
`;

  writeFileSafe(
    "index.html",
    layout({
      rel,
      route: "/",
      title: `${site.name} — ${site.tagline}`,
      description: site.description,
      active: "home",
      main,
      ogImage: ogImageUrl("hero-ridge"),
      keywords: "人生操作系统,Life OS,个人成长,时间管理,精力管理,目标管理,习惯养成,人生复盘,生活平衡",
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: site.name,
          alternateName: site.enName,
          url: `${BASE}/`,
          description: site.description,
          inLanguage: "zh-CN",
          publisher: { "@type": "Organization", name: site.name, url: `${BASE}/` },
        },
        {
          "@context": "https://schema.org",
          "@type": "Organization",
          name: site.name,
          alternateName: site.enName,
          url: `${BASE}/`,
          logo: `${BASE}/assets/images/icons/favicon.svg`,
          sameAs: [site.repoUrl],
        },
      ],
    })
  );
}

/* --------------------------------------------------------------------------
   模块页面
   -------------------------------------------------------------------------- */
const moduleDiagram = {
  "goal-management": { svg: goalTreeSvg, caption: "图：目标拆解树——把长期愿景逐层拆解为年度目标、季度关键结果与本周就能开始的具体行动。" },
  "time-management": { svg: timeAllocationSvg, caption: "图：时间审计示例——先看清 24 小时的真实流向，再讨论优化。" },
  "energy-management": { svg: energyModelSvg, caption: "图：精力管理的四个维度——身体、情绪、认知与精神相互影响，需要通过消耗与恢复保持平衡。" },
  "life-balance": { svg: lifeBalanceWheelSvg, caption: "图：人生平衡轮示例——八个维度不必都得高分，但要留意长期低于及格线的领域。" },
  "life-review": { svg: weeklyReviewFlowSvg, caption: "图：每周复盘流程——从回顾事实开始，到确定下一步行动结束，形成可重复的闭环。" },
};

function buildModules() {
  modules.forEach((m, mi) => {
    const rel = "../";
    const list = byModule[m.id] || [];
    const totalMinutes = list.reduce((s, a) => s + a.minutes, 0);
    const next = modules[(mi + 1) % modules.length];
    const prev = modules[(mi - 1 + modules.length) % modules.length];

    const rows = list
      .map(
        (a, i) => `<li class="article-row reveal">
        <span class="article-row-no">${String(i + 1).padStart(2, "0")}</span>
        <div class="article-row-body">
          <h3><a href="${articleHref(rel, a)}">${a.title}</a></h3>
          <p>${a.description}</p>
        </div>
        <div class="article-row-side">
          <span class="time">${a.minutes} 分钟阅读</span>
          <span class="tag">${a.tags[0] || m.keywords[0]}</span>
        </div>
      </li>`
      )
      .join("\n");

    const pathHtml = m.steps
      .map(
        (p, i) => `<li class="module-path-item reveal">
        <span class="step-no">STEP 0${i + 1}</span>
        <h3>${p.title}</h3>
        <p>${p.desc}</p>
      </li>`
      )
      .join("\n");

    const toolCards = m.tools.map((tid) => toolCard(toolById[tid], rel)).join("\n");

    const diagram = moduleDiagram[m.id];
    const diagramSection = diagram
      ? `<section class="module-section">
      <div class="container">
        <div class="module-section-head">
          <h2>一图看懂</h2>
          <span class="hint">${diagram === moduleDiagram["life-balance"] ? "可以配合文末的平衡评估工具一起使用" : "建议先看图建立整体印象，再阅读文章"}</span>
        </div>
        <figure class="figure-panel reveal">
          ${diagram.svg()}
          <figcaption>${diagram.caption}</figcaption>
        </figure>
      </div>
    </section>`
      : "";

    const main = `
${breadcrumbHtml(rel, [
  { name: "首页", href: `${rel}index.html` },
  { name: "知识体系", href: `${rel}index.html#modules` },
  { name: m.name },
])}

<section class="module-hero" style="${moduleStyle(m)}">
  <div class="container">
    <div class="module-hero-grid">
      <div>
        <span class="eyebrow">模块 0${m.order} · ${m.en}</span>
        <h1>${m.name}</h1>
        <p class="module-hero-en">${m.en}</p>
        <p class="module-hero-question">「${m.question}」</p>
        <p class="module-hero-desc">${m.summary}</p>
        <ul class="module-hero-meta">
          <li>${icon("file-text")}${list.length} 篇深度文章</li>
          <li>${icon("clock")}约 ${totalMinutes} 分钟阅读</li>
          <li>${icon("grid")}${m.tools.length} 个配套工具</li>
        </ul>
      </div>
      <div class="module-hero-media">
        <div class="frame">${img(m.cover, { rel, eager: true })}</div>
        <div class="chip-float">${icon(m.icon)} ${m.keywords.length} 个核心概念 · ${list.length} 篇文章</div>
      </div>
    </div>
  </div>
</section>

<section class="module-section">
  <div class="container">
    <div class="module-intro-grid">
      <div class="module-intro-prose">
        <h2>这个模块在讨论什么</h2>
        ${m.intro.map((p) => `<p>${p}</p>`).join("")}
      </div>
      <aside class="focus-question reveal">
        <span class="label">本模块核心问题</span>
        <p>${m.question}</p>
        <div class="keywords">${m.keywords.map((k) => `<span class="tag">${k}</span>`).join("")}</div>
      </aside>
    </div>
  </div>
</section>

<section class="module-section">
  <div class="container">
    <div class="module-section-head">
      <h2>专题文章</h2>
      <span class="hint">共 ${list.length} 篇 · 建议按顺序阅读，也可以直接跳到你最关心的问题</span>
    </div>
    ${list.length ? `<ol class="article-list">${rows}</ol>` : '<div class="empty-state"><strong>文章正在准备中</strong>这个模块的文章尚未发布，请稍后再来。</div>'}
  </div>
</section>

${diagramSection}

<section class="module-section">
  <div class="container">
    <div class="module-section-head">
      <h2>推荐学习路径</h2>
      <span class="hint">从理解问题到落地实践的四步</span>
    </div>
    <ol class="module-path-grid">${pathHtml}</ol>
  </div>
</section>

<section class="module-section">
  <div class="container">
    <div class="module-section-head">
      <h2>本模块的实践工具</h2>
      <span class="hint">读完文章后，用工具立刻实践一次</span>
    </div>
    <div class="tools-grid tools-grid-${Math.min(m.tools.length, 3)}">${toolCards}</div>
  </div>
</section>

<section class="module-section">
  <div class="container">
    <div class="module-next">
      <div>
        <span class="label">下一个模块 · 模块 0${next.order}</span>
        <a class="next-name" href="${modHref(rel, next)}">${next.name} — ${next.tagline}</a>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <a class="btn btn-ghost btn-sm" href="${modHref(rel, prev)}">${icon("arrow-left")} 上一个：${prev.name}</a>
        <a class="btn btn-secondary" href="${modHref(rel, next)}">继续探索 ${icon("arrow-right")}</a>
      </div>
    </div>
  </div>
</section>
`;

    writeFileSafe(
      `${m.path}/index.html`,
      layout({
        rel,
        route: `/${m.path}/`,
        title: m.seoTitle,
        description: m.seoDescription,
        active: "modules",
        main,
        ogImage: ogImageUrl(m.cover),
        keywords: [m.name, ...m.keywords, "人生操作系统"].join(","),
        jsonLd: [
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: `${m.name} · ${site.name}`,
            description: m.seoDescription,
            url: `${BASE}/${m.path}/`,
            inLanguage: "zh-CN",
            isPartOf: { "@type": "WebSite", name: site.name, url: `${BASE}/` },
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "首页", item: `${BASE}/` },
              { "@type": "ListItem", position: 2, name: m.name, item: `${BASE}/${m.path}/` },
            ],
          },
        ],
      })
    );
  });
}

/* --------------------------------------------------------------------------
   文章页面
   -------------------------------------------------------------------------- */
function renderToc(toc) {
  if (!toc.length) return "";
  const items = toc
    .map((t) =>
      t.level === 2
        ? `<li class="toc-item"><a href="#${t.id}">${escapeHtml(t.text)}</a></li>`
        : `<li class="toc-sub"><a href="#${t.id}">${escapeHtml(t.text)}</a></li>`
    )
    .join("");
  return `<details class="toc" open>
    <summary><span class="toc-title">${icon("list")}<span>本文目录</span></span>${icon("chevron-down", "chev")}</summary>
    <div class="toc-inner">
      <ul class="toc-list">${items}</ul>
    </div>
  </details>`;
}

function buildArticles() {
  for (const a of articles) {
    const rel = "../../";
    const m = a.module;
    const list = byModule[m.id];
    const prev = a.index > 0 ? list[a.index - 1] : null;
    const next = a.index < list.length - 1 ? list[a.index + 1] : null;

    const related = list.filter((x) => x.slug !== a.slug).slice(0, 3);
    if (related.length < 3) {
      const extras = articles.filter((x) => x.module.id !== m.id && x.index === 0 && !related.some((r) => r.slug === x.slug));
      related.push(...extras.slice(0, 3 - related.length));
    }

    const relatedHtml = related
      .map(
        (r) => `<article class="related-card" style="${moduleStyle(r.module)}">
        <span class="meta">${r.module.name} · ${r.minutes} 分钟阅读</span>
        <h3><a href="${articleHref(rel, r)}">${r.title}</a></h3>
        <p>${r.description}</p>
      </article>`
      )
      .join("\n");

    const tool = toolById[m.tools[0]];
    const pagerPrev = prev
      ? `<a class="pager-card" href="${articleHref(rel, prev)}"><span class="dir">← 上一篇</span><span class="name">${prev.title}</span></a>`
      : `<span class="pager-card placeholder">已经是本模块的第一篇</span>`;
    const pagerNext = next
      ? `<a class="pager-card next" href="${articleHref(rel, next)}"><span class="dir">下一篇 →</span><span class="name">${next.title}</span></a>`
      : `<a class="pager-card next" href="${modHref(rel, m)}"><span class="dir">本模块读完了 →</span><span class="name">返回「${m.name}」继续探索</span></a>`;

    const main = `
${breadcrumbHtml(rel, [
  { name: "首页", href: `${rel}index.html` },
  { name: m.name, href: modHref(rel, m) },
  { name: a.title },
])}

<article class="article" style="${moduleStyle(m)}">
  <header class="article-header">
    <div class="container">
      <div class="article-head-inner">
        <a class="badge badge-dot" href="${modHref(rel, m)}">${m.name} · 模块 0${m.order}</a>
        <h1 class="article-title">${a.title}</h1>
        <p class="article-lede">${a.description}</p>
        <div class="article-byline">
          <span>${icon("user")}${site.name}编辑部</span>
          <span>${icon("calendar")}更新于 ${a.date}</span>
          <span>${icon("clock")}${a.minutes} 分钟阅读</span>
          <span>${icon("file-text")}约 ${a.chars} 字</span>
        </div>
      </div>
    </div>
  </header>

  <figure class="article-cover">
    <div class="frame">${img(a.coverKey, { rel, eager: true })}</div>
  </figure>

  <div class="container">
    <div class="article-layout">
      <div class="article-main">
        <div class="prose" data-article-body>
${a.bodyHtml}
        </div>

        <div class="article-footer">
          <div class="article-end-note">
            <strong>写在最后：</strong>任何方法都需要根据自己的现实条件调整。本文提供的是思考框架与实践建议，不构成医疗、心理或财务方面的专业意见。如果你正经历持续的身心困扰，请优先寻求专业人士的帮助。
          </div>
          <div class="article-tags">
            <span class="label">主题标签</span>
            ${a.tags.map((t) => `<span class="tag">${t}</span>`).join("")}
            <a class="tag" href="${modHref(rel, m)}">${m.name}</a>
          </div>
          <div class="pager">${pagerPrev}${pagerNext}</div>
        </div>
      </div>

      <aside class="article-aside" aria-label="文章目录与延伸">
        ${renderToc(a.toc)}
        <div class="aside-card">
          <span class="label">配套工具 · ${tool.en}</span>
          <h3>${tool.name}</h3>
          <p>${tool.short}</p>
          <a class="text-link" href="${rel}tools/${tool.id}/">打开工具 ${icon("arrow-right")}</a>
        </div>
        <div class="aside-card">
          <span class="label">所属模块</span>
          <h3>${m.name}</h3>
          <p>${m.tagline}</p>
          <a class="text-link" href="${modHref(rel, m)}">查看模块全部文章 ${icon("arrow-right")}</a>
        </div>
      </aside>
    </div>
  </div>
</article>

<section class="container related">
  <div class="related-head">
    <h2>相关文章</h2>
    <a class="text-link" href="${rel}reading-list/">查看全部文章 ${icon("arrow-right")}</a>
  </div>
  <div class="related-grid">${relatedHtml}</div>
</section>
`;

    const ldArticle = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: a.title,
      description: a.description,
      image: [ogImageUrl(a.coverKey)],
      datePublished: a.date,
      dateModified: a.date,
      inLanguage: "zh-CN",
      wordCount: a.chars,
      timeRequired: `PT${a.minutes}M`,
      articleSection: m.name,
      keywords: a.tags.join(","),
      author: { "@type": "Organization", name: `${site.name}编辑部`, url: `${BASE}/` },
      publisher: { "@type": "Organization", name: site.name, url: `${BASE}/`, logo: { "@type": "ImageObject", url: `${BASE}/assets/images/icons/favicon.svg` } },
      mainEntityOfPage: { "@type": "WebPage", "@id": `${BASE}/articles/${a.slug}/` },
      isPartOf: { "@type": "CollectionPage", name: `${m.name} · ${site.name}`, url: `${BASE}/${m.path}/` },
    };
    const ldBreadcrumb = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "首页", item: `${BASE}/` },
        { "@type": "ListItem", position: 2, name: m.name, item: `${BASE}/${m.path}/` },
        { "@type": "ListItem", position: 3, name: a.title, item: `${BASE}/articles/${a.slug}/` },
      ],
    };

    writeFileSafe(
      `articles/${a.slug}/index.html`,
      layout({
        rel,
        route: `/articles/${a.slug}/`,
        title: `${a.title} | ${m.name}`,
        description: a.description,
        active: "modules",
        main,
        progress: true,
        ogType: "article",
        ogImage: ogImageUrl(a.coverKey),
        keywords: [a.title, m.name, ...a.tags, "人生操作系统"].join(","),
        jsonLd: [ldArticle, ldBreadcrumb],
      })
    );
  }
}

/* --------------------------------------------------------------------------
   工具总览与工具页面
   -------------------------------------------------------------------------- */
function buildToolsIndex() {
  const rel = "../";
  const cards = tools.map((t) => toolCard(t, rel)).join("\n");
  const main = `
${breadcrumbHtml(rel, [
  { name: "首页", href: `${rel}index.html` },
  { name: "实用工具" },
])}

<header class="page-head">
  <div class="container">
    <span class="eyebrow">Practical Tools</span>
    <h1>把方法变成行动的六个工具</h1>
    <p class="lead">这些工具不是用来「收集数据」的，而是帮你在关键节点停下来想清楚：现在的生活哪里失衡、目标是否真的可执行、时间实际花在了哪里、这一周到底要推进什么。所有功能都在浏览器本地运行，不需要账号，也不会把数据发送到任何地方。</p>
  </div>
</header>

<section class="section" style="padding-top:8px">
  <div class="container">
    <div class="tools-grid">${cards}</div>
    <div class="tools-note">
      <span>${icon("shield")} 数据保存在当前浏览器的 LocalStorage 中。清除浏览器数据、使用无痕窗口或更换设备后，记录不会保留。</span>
      <a class="text-link" href="${rel}about/">了解隐私说明 ${icon("arrow-right")}</a>
    </div>
  </div>
</section>

<section class="section section-cream">
  <div class="container">
    <div class="section-head">
      <div class="section-head-left">
        <span class="eyebrow">How Data Works</span>
        <h2 class="section-title">你的数据只属于你</h2>
        <p class="section-desc">每个工具都会自动把输入保存在本地浏览器，并在页面顶部提供「导出 JSON」「导入」「清空」三个操作。换电脑或换浏览器时，可以用导出文件迁移。</p>
      </div>
    </div>
    <div class="steps-grid steps-grid-3">
      <div class="step-card reveal"><h3>自动本地保存</h3><p>每当你修改分数、勾选任务或写下复盘，内容会立即写入当前浏览器的 LocalStorage，刷新页面也不会丢失。</p></div>
      <div class="step-card reveal"><h3>随时导出与迁移</h3><p>点击「导出 JSON」会下载一份数据文件。在另一台设备打开同一个工具，通过「导入」即可恢复数据。</p></div>
      <div class="step-card reveal"><h3>一键清空</h3><p>每个工具的数据相互独立。你可以只清空某个工具的数据，不会影响其他工具中保存的内容。</p></div>
    </div>
  </div>
</section>

<section class="section section-white">
  <div class="container">
    <div class="section-head">
      <div class="section-head-left">
        <span class="eyebrow">Suggested Rhythm</span>
        <h2 class="section-title">建议的使用节奏</h2>
        <p class="section-desc">工具不在于多，而在于形成稳定的节奏。下面是一个轻量的组合方式，你可以按自己的实际情况调整。</p>
      </div>
    </div>
    <div class="steps-grid">
      <div class="step-card reveal"><h3>每季度 · 平衡评估</h3><p>用「人生平衡评估」给八个维度打分，保存一次记录，观察哪些领域连续两次偏低。</p></div>
      <div class="step-card reveal"><h3>每月 · 目标检查</h3><p>打开「人生目标规划器」，清理已经过时的目标，为进行中的目标补充下一步行动。</p></div>
      <div class="step-card reveal"><h3>每周 · 计划与复盘</h3><p>周日先用「每周计划工具」安排下周，再用「每周复盘工具」回顾本周，导出 Markdown 归档。</p></div>
      <div class="step-card reveal"><h3>每天 · 习惯打卡</h3><p>用「习惯追踪器」记录一两个微习惯。不要贪多，先把一个习惯稳定坚持一个月。</p></div>
    </div>
  </div>
</section>
`;

  writeFileSafe(
    "tools/index.html",
    layout({
      rel,
      route: "/tools/",
      title: "实用工具：六个可以直接使用的本地工具",
      description:
        "人生操作系统提供六个无需注册、数据仅保存在本地的实用工具：人生平衡评估、人生目标规划器、时间审计、每周计划、习惯追踪器与每周复盘。",
      active: "tools",
      main,
      keywords: "人生平衡轮,目标规划器,时间审计,每周计划,习惯追踪,每周复盘,本地工具",
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: `实用工具 · ${site.name}`,
          description: "六个无需注册、数据仅保存在本地的个人成长交互工具。",
          url: `${BASE}/tools/`,
          inLanguage: "zh-CN",
        },
      ],
    })
  );
}

function buildToolPages() {
  for (const t of tools) {
    const rel = "../../";
    const fragmentPath = path.join(ROOT, "content", "tools", `${t.id}.html`);
    if (!fs.existsSync(fragmentPath)) {
      console.warn(`[warn] 缺少工具页面片段：content/tools/${t.id}.html`);
      continue;
    }
    const fragment = fs.readFileSync(fragmentPath, "utf8");
    const m = moduleById[t.relatedModule];
    const main = `
${breadcrumbHtml(rel, [
  { name: "首页", href: `${rel}index.html` },
  { name: "实用工具", href: `${rel}tools/` },
  { name: t.name },
])}

<header class="tool-head" style="${moduleStyle({ accent: t.accent, accentSoft: mixSoft(t.accent) })}">
  <div class="container">
    <div class="tool-head-inner">
      <div>
        <span class="eyebrow">实践工具 0${t.order} · ${t.en}</span>
        <h1>${t.name}</h1>
        <p class="lead">${t.description}</p>
      </div>
      <div class="tool-head-badges">
        <span class="badge badge-dot" style="--accent:#3c6250;--accent-soft:#e6efe9">数据保存在本地</span>
        <span class="badge badge-dot" style="--accent:#2f587a;--accent-soft:#e6eff6">无需登录</span>
        <span class="badge badge-dot" style="--accent:#7a5c22;--accent-soft:#f7f0e1">免费使用</span>
      </div>
    </div>
  </div>
</header>

<div class="container">
${fragment}
</div>
`;
    writeFileSafe(
      `tools/${t.id}/index.html`,
      layout({
        rel,
        route: `/tools/${t.id}/`,
        title: `${t.name}（${t.en}）— 在线工具`,
        description: t.description,
        active: "tools",
        bodyClass: "tool-body",
        main,
        scripts: ["store.js", t.script],
        keywords: [t.name, t.en, m.name, "在线工具", "本地存储"].join(","),
        jsonLd: [
          {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: `${t.name} · ${site.name}`,
            description: t.description,
            url: `${BASE}/tools/${t.id}/`,
            applicationCategory: "LifestyleApplication",
            operatingSystem: "Any (Web Browser)",
            browserRequirements: "需要支持 JavaScript 与 LocalStorage 的现代浏览器",
            offers: { "@type": "Offer", price: "0", priceCurrency: "CNY" },
            inLanguage: "zh-CN",
            isPartOf: { "@type": "WebSite", name: site.name, url: `${BASE}/` },
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "首页", item: `${BASE}/` },
              { "@type": "ListItem", position: 2, name: "实用工具", item: `${BASE}/tools/` },
              { "@type": "ListItem", position: 3, name: t.name, item: `${BASE}/tools/${t.id}/` },
            ],
          },
        ],
      })
    );
  }
}

/* --------------------------------------------------------------------------
   阅读清单
   -------------------------------------------------------------------------- */
function buildReadingList() {
  const rel = "../";
  const sections = modules
    .map((m) => {
      const list = byModule[m.id] || [];
      const cards = list
        .map(
          (a, i) => `<article class="rl-card" data-article data-module="${m.id}" data-text="${escapeHtml(
            `${a.title} ${a.description} ${a.tags.join(" ")} ${m.name} ${m.keywords.join(" ")}`.toLowerCase()
          )}" style="${moduleStyle(m)}">
          <span class="rl-card-no">${String(i + 1).padStart(2, "0")}</span>
          <div class="rl-card-body">
            <h3><a href="${articleHref(rel, a)}">${a.title}</a></h3>
            <p>${a.description}</p>
            <div class="rl-card-meta">
              <span>${a.minutes} 分钟阅读</span>
              <span>约 ${a.chars} 字</span>
              ${a.tags.slice(0, 2).map((t) => `<span>#${t}</span>`).join("")}
            </div>
          </div>
        </article>`
        )
        .join("\n");
      return `<section class="rl-section" data-rl-section="${m.id}">
        <div class="rl-section-head">
          <h2><a href="${modHref(rel, m)}" style="color:inherit">${m.name}</a> <span class="text-muted" style="font-size:14px;font-weight:400">· ${m.tagline}</span></h2>
          <a class="text-link" href="${modHref(rel, m)}">查看模块 ${icon("arrow-right")}</a>
        </div>
        <div class="rl-grid">${cards || '<div class="empty-state">该模块文章即将发布。</div>'}</div>
      </section>`;
    })
    .join("\n");

  const main = `
${breadcrumbHtml(rel, [
  { name: "首页", href: `${rel}index.html` },
  { name: "阅读清单" },
])}

<header class="page-head">
  <div class="container">
    <span class="eyebrow">Reading List</span>
    <h1>全部文章阅读清单</h1>
    <p class="lead">这里汇总了站内全部 ${articles.length} 篇原创深度文章，按八大模块分组。你可以用搜索框或模块筛选快速找到当下最需要的内容；也可以按模块顺序，每周读一到两篇，配合实践工具慢慢建立自己的系统。</p>
  </div>
</header>

<section class="section" style="padding-top:10px">
  <div class="container">
    <div class="filter-bar">
      <div class="filter-row">
        <input class="input search-input" type="search" placeholder="搜索标题、摘要、标签或关键词……" data-rl-search aria-label="搜索阅读清单">
        <span class="filter-count" data-rl-count>共 ${articles.length} 篇文章</span>
      </div>
      <div class="chip-row" data-rl-chips>
        <button class="chip is-active" type="button" data-rl-filter="all">全部</button>
        ${modules.map((m) => `<button class="chip" type="button" data-rl-filter="${m.id}">${m.name} <span class="count">${(byModule[m.id] || []).length}</span></button>`).join("")}
      </div>
    </div>
    <div data-rl-sections>${sections}</div>
    <div class="empty-state" data-rl-empty hidden>
      <strong>没有找到匹配的文章</strong>
      试试更换关键词，或切换到其他模块查看。
    </div>
  </div>
</section>
`;
  writeFileSafe(
    "reading-list/index.html",
    layout({
      rel,
      route: "/reading-list/",
      title: "阅读清单：全部深度文章汇总",
      description: `按八大模块汇总的全部 ${articles.length} 篇人生管理深度文章，支持关键词搜索与模块筛选。`,
      active: "reading",
      main,
      scripts: ["reading-list.js"],
      keywords: "阅读清单,人生操作系统文章,个人成长文章,时间管理,目标管理,精力管理",
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: `阅读清单 · ${site.name}`,
          description: `按八大模块汇总的全部 ${articles.length} 篇深度文章。`,
          url: `${BASE}/reading-list/`,
          inLanguage: "zh-CN",
        },
      ],
    })
  );
}

/* --------------------------------------------------------------------------
   关于
   -------------------------------------------------------------------------- */
function buildAbout() {
  const rel = "../";
  const main = `
${breadcrumbHtml(rel, [
  { name: "首页", href: `${rel}index.html` },
  { name: "关于本站" },
])}

<header class="page-head">
  <div class="container">
    <span class="eyebrow">About Life OS</span>
    <h1>关于「人生操作系统」</h1>
    <p class="lead">${site.tagline} 这是一个面向普通人的个人成长知识网站：不卖课、不制造焦虑、不承诺速成，只想把那些真正经得起时间检验的方法，用清晰的中文讲明白。</p>
  </div>
</header>

<section class="section" style="padding-top:10px">
  <div class="container">
    <div class="about-grid">
      <div class="about-prose">
        <h2>为什么叫「操作系统」</h2>
        <p>我们习惯把人生问题归结为「不够自律」或「不够努力」，但很多时候，问题出在系统层面：方向模糊，目标就成了空想；目标太多，资源就被摊薄；只顾执行，没有反馈，同样的坑就会反复踩。所谓人生操作系统，就是把方向、目标、资源、执行和反馈放在同一张地图上，让它们彼此对齐、持续迭代。</p>
        <p>操作系统不是一套要你照搬的教条。它更像一个可以自行组装的框架：你从八个模块里挑选目前需要的部分，用配套的工具记录、观察、调整，最后长出一套适合自己的做法。</p>

        <h2>我们相信什么</h2>
        <p>我们相信好的人生管理不是追求极致效率，而是追求长期可持续；管理时间不如管理注意力和精力；目标决定方向，系统决定能否持续行动；真正的成长来自认知、行动、反馈和持续迭代。</p>
        <p>同时，我们也承认现实约束：家庭责任、工作环境、健康状况、经济条件和偶然性，都会影响一个人能做出多少改变。所以本站不把所有问题都归因于「自律不足」，也不提供无视个体差异的万能公式。</p>

        <h2>内容原则</h2>
        <p>每篇文章都尽量做到：从一个真实的问题出发，解释背后的原因，介绍相关概念与可核实的理论来源，指出常见误区，再给出可以执行的步骤、清单或模板，并说明方法的适用边界。我们不写空洞的鸡汤，不做成功学式的营销，也不虚构研究、作者或数据。</p>
        <p>涉及健康、心理与财务的内容仅作为一般性自我管理参考，不能替代医生、心理咨询师或财务顾问的专业意见。当你正经历持续的身心困扰时，请优先寻求专业帮助。</p>

        <h2>参考与致谢</h2>
        <p>本站的方法论参考了诸多公开出版的行为科学、心理学与管理学著作，例如 Stephen Covey 的《高效能人士的七个习惯》、David Allen 的《搞定》、James Clear 的《原子习惯》、Cal Newport 的《深度工作》、Oliver Burkeman 的《四千周》、Jim Loehr 与 Tony Schwartz 的《精力管理》，以及 Daniel Kahneman 的《思考，快与慢》等。我们借鉴其思想框架，用自己的语言重新组织与解释，不复制原文。</p>

        <h2>隐私与数据</h2>
        <p>本站是纯静态网站，没有后端服务器、没有账号系统、没有统计脚本。六个实践工具中你输入的全部内容，只保存在当前浏览器的 LocalStorage 里；你可以随时在工具顶部导出为 JSON 文件或一键清空。</p>

        <h2>版权与许可</h2>
        <p>本站文字内容采用 <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a> 许可协议，欢迎在注明出处的前提下用于非商业分享。网站代码以 MIT 许可开源，仓库地址：<a href="${site.repoUrl}" target="_blank" rel="noopener">github.com/steque/life-os</a>。站内使用的摄影图片均来自 Unsplash，遵循 Unsplash License，具体来源与授权信息见 <a href="${rel}IMAGE_SOURCES.md" target="_blank" rel="noopener">IMAGE_SOURCES.md</a>。</p>

        <h2>反馈与参与</h2>
        <p>如果你发现文章中的事实错误、失效链接，或者有想看到的主题，欢迎在 GitHub 仓库提交 Issue 或 Pull Request。这个项目会持续更新，你的反馈会让它变得更有用。</p>
      </div>
      <aside>
        <div class="about-card">
          <h3>本站包含</h3>
          <div class="about-stat">
            <div class="stat-card"><div class="stat-value">${modules.length}</div><div class="stat-label">知识模块</div></div>
            <div class="stat-card"><div class="stat-value">${articles.length}</div><div class="stat-label">深度文章</div></div>
            <div class="stat-card"><div class="stat-value">${tools.length}</div><div class="stat-label">实践工具</div></div>
            <div class="stat-card"><div class="stat-value">${Object.keys(images).length}</div><div class="stat-label">本地图片</div></div>
          </div>
        </div>
        <div class="about-card">
          <h3>快速入口</h3>
          <ul>
            <li><a href="${rel}reading-list/">阅读清单：全部文章</a></li>
            <li><a href="${rel}tools/">六个实践工具</a></li>
            <li><a href="${rel}sitemap/">网站地图</a></li>
            <li><a href="${site.githubPagesUrl}" target="_blank" rel="noopener">在线访问地址</a></li>
            <li><a href="${site.repoUrl}" target="_blank" rel="noopener">GitHub 仓库</a></li>
          </ul>
        </div>
        <div class="about-card">
          <h3>内容声明</h3>
          <ul>
            <li>本站内容为一般性自我管理参考，不构成医疗、心理或财务专业建议。</li>
            <li>理论引用尽量注明出处，但不替代阅读原著。</li>
            <li>示例中的个人与情境均为虚构或明确标注的假设。</li>
          </ul>
        </div>
      </aside>
    </div>
  </div>
</section>
`;
  writeFileSafe(
    "about/index.html",
    layout({
      rel,
      route: "/about/",
      title: "关于本站：定位、内容原则、隐私与版权",
      description:
        "人生操作系统（Life OS）的定位、设计理念、内容原则、隐私说明与版权许可。纯静态网站，无账号系统，工具数据只保存在本地浏览器。",
      active: "about",
      main,
      keywords: "关于人生操作系统,Life OS,隐私说明,版权许可",
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: `关于 · ${site.name}`,
          url: `${BASE}/about/`,
          inLanguage: "zh-CN",
          isPartOf: { "@type": "WebSite", name: site.name, url: `${BASE}/` },
        },
      ],
    })
  );
}

/* --------------------------------------------------------------------------
   网站地图（HTML）
   -------------------------------------------------------------------------- */
function buildSitemapPage() {
  const rel = "../";
  const articleLinks = modules
    .map((m) => {
      const list = byModule[m.id] || [];
      return `<div class="sitemap-col">
        <h2>${m.name}</h2>
        <ul>
          <li><a href="${modHref(rel, m)}">${m.name} · 模块首页</a><span class="sub">${m.tagline}</span></li>
          ${list.map((a) => `<li><a href="${articleHref(rel, a)}">${a.title}</a><span class="sub">${a.minutes} 分钟阅读</span></li>`).join("")}
        </ul>
      </div>`;
    })
    .join("\n");

  const main = `
${breadcrumbHtml(rel, [
  { name: "首页", href: `${rel}index.html` },
  { name: "网站地图" },
])}

<header class="page-head">
  <div class="container">
    <span class="eyebrow">Sitemap</span>
    <h1>网站地图</h1>
    <p class="lead">站内全部页面、模块、文章与工具的索引。你也可以在 <a href="${rel}sitemap.xml" target="_blank" rel="noopener">sitemap.xml</a> 中获取供搜索引擎使用的 XML 版本。</p>
  </div>
</header>

<section class="section" style="padding-top:10px">
  <div class="container">
    <div class="sitemap-grid">
      <div class="sitemap-col">
        <h2>主要页面</h2>
        <ul>
          <li><a href="${rel}index.html">首页</a></li>
          <li><a href="${rel}tools/">实用工具总览</a></li>
          <li><a href="${rel}reading-list/">阅读清单</a></li>
          <li><a href="${rel}about/">关于本站</a></li>
          <li><a href="${rel}sitemap/">网站地图</a></li>
        </ul>
        <h2 style="margin-top:26px">实践工具</h2>
        <ul>
          ${tools.map((t) => `<li><a href="${rel}tools/${t.id}/">${t.name}</a><span class="sub">${t.en}</span></li>`).join("")}
        </ul>
      </div>
      ${articleLinks}
    </div>
  </div>
</section>
`;
  writeFileSafe(
    "sitemap/index.html",
    layout({
      rel,
      route: "/sitemap/",
      title: "网站地图：全部页面与文章索引",
      description: "人生操作系统网站地图：全部页面、八大知识模块、所有文章与实践工具的完整索引。",
      active: "",
      main,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: `网站地图 · ${site.name}`,
          url: `${BASE}/sitemap/`,
          inLanguage: "zh-CN",
        },
      ],
    })
  );
}

/* --------------------------------------------------------------------------
   404 页面
   -------------------------------------------------------------------------- */
function build404() {
  const base = "/life-os/";
  const main = `
<section class="section" style="padding-top:clamp(60px,12vh,140px);text-align:center">
  <div class="container container-narrow">
    <span class="eyebrow" style="justify-content:center">404 · Page Not Found</span>
    <h1 style="margin-top:16px;font-size:clamp(2.2rem,5vw,3.4rem);letter-spacing:-0.03em">这个页面好像走丢了</h1>
    <p style="margin:18px auto 0;max-width:34rem;font-size:16.5px;line-height:1.9;color:var(--ink-600)">你访问的地址不存在，或者对应的文章已经迁移。别担心，可以从下面的入口重新开始。</p>
    <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin-top:30px">
      <a class="btn btn-primary" href="${base}">返回首页</a>
      <a class="btn btn-secondary" href="${base}reading-list/">浏览阅读清单</a>
      <a class="btn btn-secondary" href="${base}tools/">打开实践工具</a>
    </div>
  </div>
</section>
`;
  const html = layout({
    rel: "",
    route: "/404.html",
    title: "页面未找到（404）",
    description: "你访问的页面不存在。可以返回首页，或浏览人生操作系统的知识模块与实践工具。",
    main,
  }).replace('<meta name="robots" content="index, follow">', "");
  // 404 页面中的资源与导航使用绝对子路径，保证在任意错误地址下都能正确加载
  const fixed = html
    .replace(/href="assets\//g, `href="${base}assets/`)
    .replace(/src="assets\//g, `src="${base}assets/`)
    .replace(/href="(tools|reading-list|about|sitemap|life-direction|goal-management|time-management|energy-management|habits-execution|learning-growth|life-balance|life-review)\//g, `href="${base}$1/`)
    .replace(/href="index\.html"/g, `href="${base}"`)
    .replace(/href="index\.html#/g, `href="${base}#`)
    .replace(/data-root=""/, `data-root="${base}"`)
    .replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex">');
  writeFileSafe("404.html", fixed);
}

/* --------------------------------------------------------------------------
   搜索索引 / sitemap.xml / robots.txt / 图标 / 信息图 / IMAGE_SOURCES.md
   -------------------------------------------------------------------------- */
function buildDataFiles() {
  const index = articles.map((a) => ({
    title: a.title,
    description: a.description,
    url: `articles/${a.slug}/`,
    moduleId: a.module.id,
    moduleName: a.module.name,
    readingTime: a.minutes,
    tags: a.tags,
    keywords: a.module.keywords.join(" "),
  }));
  writeFileSafe("assets/data/articles.json", JSON.stringify(index, null, 2));

  const urls = [
    { loc: `${BASE}/`, priority: "1.0", changefreq: "weekly" },
    { loc: `${BASE}/tools/`, priority: "0.9", changefreq: "monthly" },
    { loc: `${BASE}/reading-list/`, priority: "0.9", changefreq: "weekly" },
    { loc: `${BASE}/about/`, priority: "0.5", changefreq: "yearly" },
    { loc: `${BASE}/sitemap/`, priority: "0.3", changefreq: "monthly" },
    ...modules.map((m) => ({ loc: `${BASE}/${m.path}/`, priority: "0.9", changefreq: "weekly" })),
    ...tools.map((t) => ({ loc: `${BASE}/tools/${t.id}/`, priority: "0.8", changefreq: "monthly" })),
    ...articles.map((a) => ({ loc: `${BASE}/articles/${a.slug}/`, priority: "0.7", changefreq: "monthly" })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) =>
      `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${site.updated}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
  )
  .join("\n")}
</urlset>
`;
  writeFileSafe("sitemap.xml", xml);

  writeFileSafe(
    "robots.txt",
    `User-agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`
  );

  // 图标
  writeFileSafe("assets/images/icons/favicon.svg", faviconSvg());
  writeFileSafe("assets/images/icons/sprite.svg", spriteSvg());
  for (const name of Object.keys(icons)) {
    writeFileSafe(`assets/images/icons/${name}.svg`, standaloneIcon(name));
  }

  // 信息图独立文件
  const figs = allInfographicFiles();
  for (const [name, content] of Object.entries(figs)) {
    writeFileSafe(`assets/images/infographics/${name}`, content);
  }

  // 占位图（若真实图片尚未下载，避免页面空白）
  writeFileSafe(".nojekyll", "");

  // 图片版权清单
  const keys = Object.keys(images);
  if (keys.length) {
    const rows = keys
      .map((k) => {
        const im = images[k];
        const license = im.licenseUrl ? `[${im.license || "—"}](${im.licenseUrl})` : im.license || "—";
        return `| \`${k}\` | [${im.file.replace(/^assets\//, "")}](${im.file.replace(/^assets\//, "")}) | ${im.author || "—"} | ${license} | ${im.source ? `[原图地址](${im.source})` : "—"} |`;
      })
      .join("\n");
    const md = `# 图片来源与授权说明（IMAGE_SOURCES）

本站所有摄影图片均已下载到 \`assets/images/\` 目录并转换为 WebP 格式，页面中不直接引用任何远程图片地址，也不使用授权不明的素材。

- 主要来源：Unsplash（[unsplash.com](https://unsplash.com/)，图库图片通过 \`images.unsplash.com\` 获取）
- 授权方式：[Unsplash License](https://unsplash.com/license) —— 允许免费用于商业与非商业用途，无需事先许可；不得将原图未经实质修改地单独出售，也不得汇编成竞品图库
- 图片说明：页面中全部图片均经过尺寸压缩与 WebP 格式转换，未改变画面内容；图片描述（alt）为本站编辑撰写
- 作者信息：所使用图片的元数据中未提供可核实的摄影师姓名，因此统一标注为「Unsplash 社区摄影师」；表格中的「原图地址」即图片在 Unsplash CDN 上的唯一地址
- 版权归属：图片版权归各自摄影师所有，本站仅在 Unsplash License 允许的范围内使用

> 如果某张图片的作者希望补充署名或撤下图片，请在 [GitHub 仓库](${site.repoUrl}) 提交 Issue，我们会尽快处理。

| 键名 | 本地文件 | 作者 / 来源方 | 授权协议 | 原图地址 |
| --- | --- | --- | --- | --- |
${rows}

## 处理脚本

图片下载、压缩与元数据生成脚本位于 \`scripts/fetch_images.py\`，运行 \`python scripts/fetch_images.py --force\` 可重新拉取并覆盖本地文件。
`;
    writeFileSafe("IMAGE_SOURCES.md", md);
  }
}

/* --------------------------------------------------------------------------
   执行构建
   -------------------------------------------------------------------------- */
buildHome();
buildModules();
buildArticles();
buildToolsIndex();
buildToolPages();
buildReadingList();
buildAbout();
buildSitemapPage();
build404();
buildDataFiles();

console.log(`[build] 首页、${modules.length} 个模块、${articles.length} 篇文章、${tools.length} 个工具页面已生成。`);
modules.forEach((m) => console.log(`  - ${m.name}：${(byModule[m.id] || []).length} 篇`));
