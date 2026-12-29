# 人生操作系统 · Life OS

> 把人生当作一个系统来经营。Design Your Life. Manage Your Energy. Focus on What Matters.

人生操作系统是一个面向普通人的个人成长知识网站：用 **八大知识模块**、**40 篇原创深度中文文章** 和 **6 个本地交互工具**，帮助你重新设计方向、目标、时间、精力与行动方式。

- 在线访问：<https://steque.github.io/life-os/>
- 源码仓库：<https://github.com/steque/life-os>

纯静态站点，零外部运行时依赖，无账号系统、无统计脚本；所有工具数据只保存在你自己的浏览器里。

## 截图

| 桌面端首页 | 移动端首页 |
| --- | --- |
| ![桌面端首页](docs/screenshots/home-pc.webp) | ![移动端首页](docs/screenshots/home-mobile.webp) |

| 知识模块（时间管理） | 文章详情页 |
| --- | --- |
| ![模块页](docs/screenshots/module-pc.webp) | ![文章页](docs/screenshots/article-pc.webp) |

| 实践工具首页 | 人生平衡评估 |
| --- | --- |
| ![工具索引](docs/screenshots/tools-pc.webp) | ![人生平衡评估](docs/screenshots/tool-life-balance.webp) |

| 每周复盘工具 | 全部文章阅读清单 |
| --- | --- |
| ![每周复盘](docs/screenshots/tool-weekly-review.webp) | ![阅读清单](docs/screenshots/reading-list-pc.webp) |

| 移动端模块页 | 移动端工具页 |
| --- | --- |
| ![移动端模块页](docs/screenshots/module-mobile.webp) | ![移动端工具页](docs/screenshots/tool-mobile.webp) |

## 内容与功能

### 八大知识模块（每模块 5 篇文章，共 40 篇）

| 模块 | 路径 | 核心问题 | 文章数 |
| --- | --- | --- | --- |
| 人生方向 | `/life-direction/` | 我想过什么样的人生？ | 5 |
| 目标管理 | `/goal-management/` | 如何把想法转化为可执行的目标？ | 5 |
| 时间管理 | `/time-management/` | 为什么每天都很忙，却感觉没有真正进步？ | 5 |
| 精力管理 | `/energy-management/` | 为什么有时间，却没有精力行动？ | 5 |
| 习惯与执行 | `/habits-execution/` | 为什么知道很多道理，却依然无法改变？ | 5 |
| 知识与成长 | `/learning-growth/` | 如何持续提升自己的能力？ | 5 |
| 生活平衡 | `/life-balance/` | 如何让人生不只剩下工作和效率？ | 5 |
| 人生复盘 | `/life-review/` | 如何让人生系统持续变好？ | 5 |

每篇文章包含问题拆解、概念解释、常见误区、可执行步骤、表格或清单、明确标注为虚构的示例，以及方法与局限说明。

### 六个本地交互工具

| 工具 | 路径 | 用途 |
| --- | --- | --- |
| 人生平衡评估 | `/tools/life-balance/` | 给八个生活维度打分，实时生成雷达图与失衡建议 |
| 人生目标规划器 | `/tools/goal-planner/` | 添加目标、拆解步骤、追踪进度 |
| 时间审计工具 | `/tools/time-audit/` | 记录一天 24 小时的真实去向并生成分析 |
| 每周计划工具 | `/tools/weekly-planner/` | 安排一周重点，确定每天最重要的三件事 |
| 习惯追踪器 | `/tools/habit-tracker/` | 每日打卡，查看连续天数与月度完成率 |
| 每周复盘工具 | `/tools/weekly-review/` | 用八个结构化问题复盘，并导出 / 复制 Markdown |

每个工具都支持本地自动保存、导出 / 导入 JSON、一键清空；每周复盘工具还支持按周保存历史记录并导出 Markdown。

### 其他页面与体验

- 首页：五层人生操作系统全景图、模块导览、推荐内容、使用路径
- 全部文章阅读清单（`/reading-list/`）：按模块分组，支持关键词搜索与模块筛选
- 全站搜索：键盘快捷键 `Ctrl/Cmd + K` 或 `/` 唤起，支持标题、摘要、标签检索
- 响应式布局：适配手机、平板与桌面；支持 `prefers-reduced-motion`
- 每篇文章自动生成目录、阅读进度条、上下篇导航与相关文章
- SEO：每页独立的标题、描述、Canonical、Open Graph 与 JSON-LD 结构化数据，自动生成 `sitemap.xml`、`robots.txt` 与 `404.html`
- 所有图片均已下载到本地并转为 WebP，页面不请求任何远程图片

## 目录结构

```text
.
├── content/                  # 站点源数据与文章源稿
│   ├── site.mjs              # 站点信息、核心理念、五层架构、八大模块、六个工具
│   ├── images.json           # 图片清单（本地文件、alt、尺寸、来源与授权）
│   ├── ARTICLE_GUIDE.md      # 文章写作规范
│   ├── articles/<module>/    # 40 篇文章的 Markdown 源稿
│   └── tools/*.html          # 六个工具页面的 HTML 片段
├── scripts/
│   ├── build.mjs             # 静态站点生成器（零依赖，仅用 Node 内置模块）
│   ├── markdown.mjs          # Markdown 渲染（表格、任务清单、Callout 容器等）
│   ├── icons.mjs             # 内联 SVG 图标
│   ├── infographics.mjs      # 内联 SVG 信息图（系统架构等）
│   └── fetch_images.py       # 下载、压缩图片并写入 content/images.json
├── assets/
│   ├── css/style.css         # 全站样式与设计系统
│   ├── js/                   # 通用交互、本地存储、阅读清单与六个工具脚本
│   └── images/               # 本地 WebP 图片、图标与信息图
├── docs/screenshots/         # README 使用的界面截图
├── .github/workflows/pages.yml  # GitHub Pages 自动部署工作流
├── index.html / <module>/ / articles/<slug>/ / tools/<id>/   # 构建产物
├── 404.html / sitemap.xml / robots.txt / IMAGE_SOURCES.md / .nojekyll
└── README.md
```

## 本地运行

环境要求：Node.js 18+（构建脚本只使用 Node 内置模块，无需 `npm install`）。

```bash
# 1. 重新生成全部静态页面
node scripts/build.mjs

# 2. 启动本地预览服务器
python -m http.server 8765 --bind 127.0.0.1
```

然后访问 <http://127.0.0.1:8765/>。构建产物直接输出在仓库根目录，页面内的站内链接均为 `/life-os/` 下的相对路径，因此在本地根路径和 GitHub Pages 子路径下都能正常访问。修改文章或样式后重新运行 `node scripts/build.mjs` 即可，静态资源（CSS / JS）不需要构建步骤。

## 内容创作

1. 在 `content/articles/<模块 id>/` 下新建 `<两位序号>-<slug>.md`。
2. 按 `content/ARTICLE_GUIDE.md` 填写 frontmatter 与正文；支持 `:::tip`、`:::note`、`:::warn`、`:::case`、`:::key` 五种 Callout、GFM 表格与任务清单。
3. 站内链接使用根路径写法（如 `/tools/time-audit/`），构建时会自动改写为带前缀的相对路径。
4. 运行 `node scripts/build.mjs`，脚本会打印各模块的文章数量并生成对应页面。

模块、工具、站点文案等全局配置在 `content/site.mjs` 中维护；全站文章索引在构建时生成到 `assets/data/articles.json`，供阅读清单与全站搜索使用。

## 数据与隐私

- 六个工具的数据全部保存在浏览器的 LocalStorage 中，不会上传到任何服务器。
- 每个工具支持导出为 JSON 文件、从 JSON 导入以及单独清空；清除浏览器数据、使用无痕窗口或更换设备后记录不会保留。
- 站点没有后端、账号、Cookie 与第三方统计脚本。

本站内容为一般性自我管理参考，不构成医疗、心理或财务专业建议。涉及健康、心理与财务的内容请结合自身情况判断，必要时寻求专业人士帮助。

## 图片与构建脚本

站点使用的摄影图片均来自 Unsplash，遵循 [Unsplash License](https://unsplash.com/license)，已下载到 `assets/images/` 并转换为 WebP。每张图片的本地路径、说明与原图 CDN 地址见 [IMAGE_SOURCES.md](IMAGE_SOURCES.md)。

重新拉取图片（可选，需要 Python 3 与 Pillow）：

```bash
python scripts/fetch_images.py --force
node scripts/build.mjs
```

## 技术栈

- 内容：Markdown + 少量自定义 Callout 语法
- 构建：Node.js 自写静态站点生成器，无第三方依赖
- 前端：原生 HTML、CSS、JavaScript，无框架、无构建打包
- 图表：手写内联 SVG（系统架构图、雷达图与统计图）
- 部署：GitHub Pages（GitHub Actions 自动构建并发布）

## 许可协议

- 站内文章与文字内容采用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans) 许可协议，欢迎在注明出处的前提下用于非商业分享。
- 网站代码（`scripts/`、`assets/` 等）以 [MIT License](LICENSE) 开源。
- 摄影图片版权归各自摄影师所有，按 Unsplash License 使用。
