# 文章写作规范（给内容贡献者）

本文件说明 `content/articles/<module>/` 下 Markdown 文章的格式与质量标准。写完后运行 `node scripts/build.mjs` 即可生成页面。

## 一、文件与命名

- 目录：`content/articles/<模块 id>/`，模块 id 只能是：
  `life-direction`、`goal-management`、`time-management`、`energy-management`、`habits-execution`、`learning-growth`、`life-balance`、`life-review`
- 文件名：`<两位序号>-<英文短横线 slug>.md`，例如 `02-how-to-build-values.md`。序号决定文章在模块内的顺序。
- 最终 URL 为 `/articles/<去掉序号后的文件名>/`，例如 `/articles/how-to-build-values/`。slug 必须全站唯一。

## 二、Frontmatter（必须严格使用以下字段）

```
---
title: 文章标题（中文，具体、有信息量，可以带问号，不超过 30 字）
description: 60—95 字的摘要，说明文章解决什么问题、给出什么，用于列表卡片与 SEO 描述，不要用引号包裹
order: 2
tags: 标签1, 标签2, 标签3
featured: false
date: 2026-12-20
---
```

- `tags`：3 个左右，用英文逗号分隔，不要加 `#`。
- `featured`：本批次统一写 `false`。
- `date`：使用 `2026-12-XX` 格式，可在 2026-12-10 到 2026-12-28 之间取值。

## 三、正文长度与结构

- 每篇 **1800—2800 个中文字符**（不含 Markdown 符号）。不得少于 1600 字。
- 只使用 `##`（一级小节）与 `###`（二级小节）作为标题，不要使用 `#`。
- 开头提出一个普通人真实面临的问题或场景（不要用「在当今社会」这类空话开头）。
- 必须覆盖以下要素（顺序可自然组织）：
  1. 真实问题与场景；
  2. 问题背后的根本原因分析；
  3. 相关概念与理论解释（来自心理学、行为科学、管理学或哲学）；
  4. 常见误区（单独成节或使用 callout）；
  5. 可执行的方法、步骤与流程；
  6. 具体案例或示例，必须明确标注为虚构或假设（放在 `:::case` 中）；
  7. 清单、表格或模板（至少包含一个 Markdown 表格或任务清单）；
  8. 方法的适用场景与局限性（放在 `:::warn` 中）；
  9. 结尾的行动建议与总结。
- 每篇文章至少包含一个 Markdown 表格，以及 1—3 个 callout 容器。

## 四、可用的 Markdown 语法

- 段落、`**加粗**`、`*斜体*`、`~~删除线~~`、`[链接文字](地址)`、行内代码
- 无序列表 `- `、有序列表 `1. `、任务清单 `- [ ] 待办` / `- [x] 已完成`
- 引用 `> 文字`
- 表格（标准 GFM 表格，第二行写 `| --- | --- |`）
- 分隔线 `---`
- Callout 容器（第一行写类型与可选标题，最后一行单独写 `:::`）：

```
:::tip 实践提示的标题
内容可以是段落、列表等 Markdown。
:::
```

可用类型：`tip`（实践提示，默认标题「实践提示」）、`note`（补充说明）、`warn`（注意 / 适用边界）、`case`（示例）、`key`（关键要点）。

- 站内链接必须使用根路径写法（构建时会自动补全相对路径），例如：
  `[时间审计](/tools/time-audit/)`、`[目标管理](/goal-management/)`。
  只链接到以下确定存在的页面：
  `/life-direction/`、`/goal-management/`、`/time-management/`、`/energy-management/`、`/habits-execution/`、`/learning-growth/`、`/life-balance/`、`/life-review/`、`/tools/life-balance/`、`/tools/goal-planner/`、`/tools/time-audit/`、`/tools/weekly-planner/`、`/tools/habit-tracker/`、`/tools/weekly-review/`、`/reading-list/`。不要链接到具体文章（slug 尚未固定）。
- 不要使用内联 HTML、不要使用 emoji、不要使用「首先/其次/最后」式机械罗列。

## 五、内容质量与事实要求

- 内容要像一本认真编写的实用知识书：有思想深度，也有可操作的方法；不写空洞鸡汤、成功学口号、效率崇拜或伪科学。
- 承认现实约束：家庭责任、工作环境、健康、经济条件、偶然性都会影响一个人能改变多少。不要把一切归因于自律不足。
- **不得虚构**研究、作者、书名、论文、统计数字或名人名言。引用理论时必须真实、准确、谨慎：
  - 只引用你确定存在的公开著作与理论，例如：Stephen Covey《高效能人士的七个习惯》、David Allen《搞定》、James Clear《原子习惯》、Cal Newport《深度工作》《优秀到不能被忽视》、Oliver Burkeman《四千周》、Jim Loehr 与 Tony Schwartz《精力管理》、Daniel Kahneman《思考，快与慢》（规划谬误）、Deci 与 Ryan 的自我决定论、Locke 与 Latham 的目标设置理论、Gollwitzer 的实施意图（implementation intentions）、Wood 与 Neal 的习惯研究、Ebbinghaus 的遗忘曲线、Bjork 的「合意困难」、Sweller 的认知负荷理论、Ericsson 的刻意练习（注意：流行文化中的「一万小时定律」是对其研究的简化，可指出这一点）、Dweck 的成长型思维（可提及学界对效应大小的讨论）、Baumeister 的自我损耗（可提及重复性争议）、Maslach 的职业倦怠研究、Sonnentag 的恢复研究、Pychyl 与 Sirois 关于拖延作为情绪调节的研究、Schwartz 的基本价值观理论、Festinger 的社会比较理论、Csikszentmihalyi 的心流、Zeigarnik 效应。
  - 不确定的年份、数字、实验细节宁可省略，也不要编造。
  - 不要写「研究表明，87% 的人……」这类无法核实的数据。
- 健康相关（睡眠、运动、心理）只写一般性自我管理参考，不做医学诊断或治疗建议，并提醒持续不适时寻求专业帮助。
- 文章之间不要重复：每篇只聚焦自己的主题，避免大段复述其他文章的框架；需要关联时写一句并用链接指向对应模块或工具即可。
- 文风：简洁、克制、具体、有同理心；多用短句和具体例子；少用感叹号、反问句和口号；人称以「你」「我们」为主。
- 结尾给出一句总结性的行动建议即可，可附 1—2 个站内链接（如配套工具或本模块页面）。
- 不要在正文里写「本文将……」式的目录式开场，直接进入问题。
