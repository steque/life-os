// 本地 SVG 信息图（由构建脚本写入 assets/images/infographics/ 并内联到相关页面）
import { site } from "../content/site.mjs";

const FONT = "'PingFang SC','Hiragino Sans GB','Microsoft YaHei','Noto Sans SC',system-ui,sans-serif";
const SERIF = "Georgia,'Times New Roman',serif";

const C = {
  ink: "#102a43",
  ink2: "#405d78",
  muted: "#7f93a8",
  line: "#e5dfd2",
  paper: "#fffefb",
  cream: "#f6f2e9",
  navy: "#102a43",
  sage: "#4f7a63",
  sageSoft: "#e6efe9",
  sky: "#3f6f96",
  skySoft: "#e6eff6",
  clay: "#a8623f",
  claySoft: "#f6ebe3",
  gold: "#b08a4a",
  goldSoft: "#f7f0e1",
  violet: "#6b5b95",
  violetSoft: "#ece9f4",
  teal: "#4c8a86",
  tealSoft: "#e3f0ef",
};

/* --------------------------------------------------------------------------
   1. 人生操作系统五层架构图（深色）
   -------------------------------------------------------------------------- */
export function systemArchitectureSvg({ standalone = false } = {}) {
  const layers = [
    { no: "第一层", name: "人生方向", en: "Direction", desc: "价值观 · 愿景 · 人生角色 · 长期选择", color: "#8fb8d8" },
    { no: "第二层", name: "目标系统", en: "Goals", desc: "长期目标 · 年度目标 · 季度目标 · 项目拆解", color: "#dba885" },
    { no: "第三层", name: "资源系统", en: "Resources", desc: "时间 · 精力 · 注意力 · 金钱 · 知识", color: "#e3c587" },
    { no: "第四层", name: "执行系统", en: "Execution", desc: "习惯 · 日程 · 专注 · 行动 · 环境设计", color: "#9fc7ab" },
    { no: "第五层", name: "反馈系统", en: "Feedback", desc: "数据记录 · 日常复盘 · 周期评估 · 系统优化", color: "#c5b8e6" },
  ];

  let cards = "";
  layers.forEach((l, i) => {
    const y = 44 + i * 102;
    cards += `
    <g>
      <rect x="36" y="${y}" width="596" height="86" rx="16" fill="#ffffff" fill-opacity="0.055" stroke="#ffffff" stroke-opacity="0.14"/>
      <rect x="36" y="${y}" width="6" height="86" rx="3" fill="${l.color}"/>
      <text x="62" y="${y + 28}" font-family="${FONT}" font-size="11" letter-spacing="2.4" fill="${l.color}">${l.no} · ${l.en.toUpperCase()}</text>
      <text x="62" y="${y + 62}" font-family="${FONT}" font-size="22" font-weight="700" fill="#f7f3ea">${l.name}</text>
      <text x="608" y="${y + 38}" text-anchor="end" font-family="${FONT}" font-size="12.5" fill="#b6c7d6">${l.desc.split(" · ").slice(0, 2).join(" · ")}</text>
      <text x="608" y="${y + 60}" text-anchor="end" font-family="${FONT}" font-size="11.5" fill="#8ea6ba">${l.desc.split(" · ").slice(2).join(" · ")}</text>
    </g>`;
  });

  const bg = standalone
    ? `<rect width="760" height="620" rx="26" fill="#102a43"/>`
    : "";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 620" role="img" aria-label="人生操作系统五层架构图：人生方向、目标系统、资源系统、执行系统与反馈系统，反馈系统通过复盘回路返回并优化上层系统">
  <defs>
    <marker id="archArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0 0 10 5 0 10z" fill="#9fc7ab"/>
    </marker>
    <linearGradient id="archLoop" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#9fc7ab"/>
      <stop offset="1" stop-color="#8fb8d8"/>
    </linearGradient>
  </defs>
  ${bg}
  <text x="36" y="26" font-family="${FONT}" font-size="11" letter-spacing="2.6" fill="#8ea6ba">LIFE OS · 人生操作系统全景图</text>
  ${cards}
  <path d="M632 495 H688 Q700 495 700 483 V89 Q700 77 688 77 H642" fill="none" stroke="url(#archLoop)" stroke-width="2" stroke-dasharray="5 5" marker-end="url(#archArrow)"/>
  <text x="718" y="290" transform="rotate(90 718 290)" text-anchor="middle" font-family="${FONT}" font-size="12" font-weight="600" letter-spacing="3" fill="#9fc7ab">反馈闭环 · 复盘让系统持续迭代</text>
</svg>
`;
  return standalone ? svg.replace('xmlns="http://www.w3.org/2000/svg"', 'xmlns="http://www.w3.org/2000/svg"') : svg;
}

/* --------------------------------------------------------------------------
   2. 人生平衡轮（示例，8 个维度）
   -------------------------------------------------------------------------- */
export function lifeBalanceWheelSvg() {
  const dims = ["健康", "工作", "财务", "家庭", "关系", "成长", "休闲", "精神生活"];
  const values = [7, 6, 5, 8, 7, 6, 4, 6];
  const cx = 210;
  const cy = 212;
  const R = 128;
  const n = dims.length;
  const angle = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const pt = (i, r) => [cx + Math.cos(angle(i)) * r, cy + Math.sin(angle(i)) * r];
  const fmt = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;

  let rings = "";
  [0.25, 0.5, 0.75, 1].forEach((k) => {
    const points = [];
    for (let i = 0; i < n; i++) points.push(fmt(pt(i, R * k)));
    rings += `<polygon points="${points.join(" ")}" fill="none" stroke="${C.line}" stroke-width="1"/>`;
  });

  let axes = "";
  for (let i = 0; i < n; i++) {
    const p = pt(i, R);
    axes += `<line x1="${cx}" y1="${cy}" x2="${p[0].toFixed(1)}" y2="${p[1].toFixed(1)}" stroke="${C.line}" stroke-width="1"/>`;
  }

  const poly = [];
  for (let i = 0; i < n; i++) poly.push(fmt(pt(i, (values[i] / 10) * R)));

  let dots = "";
  let labels = "";
  for (let i = 0; i < n; i++) {
    const p = pt(i, (values[i] / 10) * R);
    dots += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.6" fill="${C.sage}" stroke="#fff" stroke-width="1.5"/>`;
    const lp = pt(i, R + 26);
    const a = angle(i);
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const anchor = Math.abs(cos) < 0.2 ? "middle" : cos > 0 ? "start" : "end";
    const dx = cos > 0.2 ? 2 : cos < -0.2 ? -2 : 0;
    const dy = sin > 0.75 ? 12 : sin < -0.75 ? -4 : 4;
    const low = values[i] <= 5;
    labels += `<text x="${(lp[0] + dx).toFixed(1)}" y="${(lp[1] + dy).toFixed(1)}" text-anchor="${anchor}" font-family="${FONT}" font-size="12.5" font-weight="600" fill="${C.ink}">${dims[i]}</text>
    <text x="${(lp[0] + dx).toFixed(1)}" y="${(lp[1] + dy + 15).toFixed(1)}" text-anchor="${anchor}" font-family="${SERIF}" font-size="12" fill="${low ? C.clay : C.sage}">${values[i]} / 10</text>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 430" role="img" aria-label="人生平衡轮示例：健康 7 分、工作 6 分、财务 5 分、家庭 8 分、关系 7 分、成长 6 分、休闲 4 分、精神生活 6 分">
  <text x="210" y="26" text-anchor="middle" font-family="${FONT}" font-size="12" letter-spacing="1.6" fill="${C.muted}">示例：八维度平衡轮（1—10 分）</text>
  <g transform="translate(0, 8)">
    ${rings}
    ${axes}
    <polygon points="${poly.join(" ")}" fill="${C.sage}" fill-opacity="0.18" stroke="${C.sage}" stroke-width="2" stroke-linejoin="round"/>
    ${dots}
    ${labels}
  </g>
</svg>
`;
}

/* --------------------------------------------------------------------------
   3. 目标拆解树
   -------------------------------------------------------------------------- */
export function goalTreeSvg() {
  const box = (x, y, w, h, title, sub, opts = {}) => {
    const fill = opts.fill || C.paper;
    const stroke = opts.stroke || C.line;
    const titleFill = opts.titleFill || C.ink;
    const subFill = opts.subFill || C.muted;
    let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${fill}" stroke="${stroke}"/>`;
    if (sub) {
      s += `<text x="${x + w / 2}" y="${y + 24}" text-anchor="middle" font-family="${FONT}" font-size="13.5" font-weight="700" fill="${titleFill}">${title}</text>`;
      s += `<text x="${x + w / 2}" y="${y + 43}" text-anchor="middle" font-family="${FONT}" font-size="11" fill="${subFill}">${sub}</text>`;
    } else {
      s += `<text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle" font-family="${FONT}" font-size="13.5" font-weight="700" fill="${titleFill}">${title}</text>`;
    }
    return s;
  };

  const line = (d) => `<path d="${d}" fill="none" stroke="#b9c6d3" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 372" role="img" aria-label="目标拆解树：长期愿景拆解为年度目标，再拆解为季度关键结果和本周行动">
  <text x="30" y="22" font-family="${FONT}" font-size="11.5" letter-spacing="1.6" fill="${C.muted}">从愿景到行动：目标拆解树（示例）</text>
  <g transform="translate(0, 12)">
    ${line("M380 76 V 94 M130 94 H630 M130 94 V 112 M380 94 V 112 M630 94 V 112")}
    ${line("M380 168 V 186 M380 186 H 130 M380 186 V 204 M380 186 H 630")}
    ${line("M380 260 V 278 M230 278 H 530 M230 278 V 292 M380 278 V 292 M530 278 V 292")}

    ${box(240, 28, 280, 48, "长期愿景 · 3—5 年", "我想成为什么样的人、过什么样的生活", { fill: C.navy, stroke: C.navy, titleFill: "#f7f3ea", subFill: "#b6c7d6" })}

    ${box(30, 112, 200, 56, "年度目标 · 事业", "升任团队负责人 / 独立交付项目")}
    ${box(280, 112, 200, 56, "年度目标 · 健康", "每周运动 3 次，稳定作息")}
    ${box(530, 112, 200, 56, "年度目标 · 学习", "系统学习数据分析并做出作品")}

    ${box(30, 204, 200, 56, "季度关键结果 1", "完成管理课程并带教 1 位新人", { fill: C.skySoft, stroke: "#c9dbe9" })}
    ${box(280, 204, 200, 56, "季度关键结果 2", "建立 3 个可复用的项目模板", { fill: C.skySoft, stroke: "#c9dbe9" })}
    ${box(530, 204, 200, 56, "季度关键结果 3", "完成一次跨部门流程优化", { fill: C.skySoft, stroke: "#c9dbe9" })}

    ${box(160, 292, 140, 52, "本周行动", "访谈 2 位同事", { fill: C.sageSoft, stroke: "#cbdcd1" })}
    ${box(310, 292, 140, 52, "本周行动", "列出 3 个痛点", { fill: C.sageSoft, stroke: "#cbdcd1" })}
    ${box(460, 292, 140, 52, "本周行动", "预约周五复盘", { fill: C.sageSoft, stroke: "#cbdcd1" })}
  </g>
</svg>
`;
}

/* --------------------------------------------------------------------------
   4. 时间分配图（24 小时示例）
   -------------------------------------------------------------------------- */
export function timeAllocationSvg() {
  const segments = [
    { name: "睡眠", hours: 7.5, color: "#8ea6ba" },
    { name: "工作", hours: 8, color: "#3f6f96" },
    { name: "通勤", hours: 1, color: "#c9bfa9" },
    { name: "家庭", hours: 2, color: "#b08a4a" },
    { name: "娱乐", hours: 2.5, color: "#a8623f" },
    { name: "学习", hours: 0.5, color: "#4f7a63" },
    { name: "运动", hours: 0.5, color: "#4c8a86" },
    { name: "其他", hours: 2, color: "#d8d0c0" },
  ];
  const total = segments.reduce((s, x) => s + x.hours, 0);
  const x0 = 30;
  const w = 700;
  let cursor = x0;
  let bars = "";
  segments.forEach((seg) => {
    const sw = (seg.hours / total) * w;
    bars += `<rect x="${cursor.toFixed(1)}" y="70" width="${Math.max(sw - 2, 1).toFixed(1)}" height="46" rx="7" fill="${seg.color}"/>`;
    if (sw >= 42) {
      bars += `<text x="${(cursor + sw / 2).toFixed(1)}" y="98" text-anchor="middle" font-family="${SERIF}" font-size="13" font-weight="700" fill="#ffffff">${seg.hours}h</text>`;
    }
    cursor += sw;
  });

  let legend = "";
  segments.forEach((seg, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 30 + col * 178;
    const y = 166 + row * 38;
    const pct = Math.round((seg.hours / total) * 100);
    legend += `<circle cx="${x + 6}" cy="${y - 4}" r="5" fill="${seg.color}"/>
    <text x="${x + 18}" y="${y}" font-family="${FONT}" font-size="13" font-weight="600" fill="${C.ink}">${seg.name}</text>
    <text x="${x + 62}" y="${y}" font-family="${SERIF}" font-size="12.5" fill="${C.ink2}">${seg.hours} 小时</text>
    <text x="${x + 120}" y="${y}" font-family="${SERIF}" font-size="12" fill="${C.muted}">${pct}%</text>`;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 262" role="img" aria-label="一天 24 小时时间分配示例：睡眠 7.5 小时、工作 8 小时、通勤 1 小时、家庭 2 小时、娱乐 2.5 小时、学习 0.5 小时、运动 0.5 小时、其他 2 小时">
  <text x="30" y="30" font-family="${FONT}" font-size="11.5" letter-spacing="1.6" fill="${C.muted}">一天 24 小时都去了哪里（示例）</text>
  <text x="30" y="58" font-family="${FONT}" font-size="15" font-weight="700" fill="${C.ink}">先记录，再优化：一周时间审计的典型分布</text>
  ${bars}
  <line x1="30" y1="132" x2="730" y2="132" stroke="${C.line}" stroke-width="1"/>
  ${legend}
  <text x="30" y="250" font-family="${FONT}" font-size="11.5" fill="${C.muted}">真正的问题往往不是「不够努力」，而是睡眠被压缩、学习被挤到最后、娱乐以被动方式悄悄膨胀。</text>
</svg>
`;
}

/* --------------------------------------------------------------------------
   5. 精力管理模型（四维度）
   -------------------------------------------------------------------------- */
export function energyModelSvg() {
  const boxes = [
    { x: 26, y: 18, color: C.sage, soft: C.sageSoft, title: "身体 · Physical", sub: "睡眠、运动、饮食、休息节律" },
    { x: 504, y: 18, color: C.clay, soft: C.claySoft, title: "情绪 · Emotional", sub: "关系质量、压力、安全感与支持" },
    { x: 26, y: 208, color: C.sky, soft: C.skySoft, title: "认知 · Mental", sub: "专注、决策、信息负荷、切换成本" },
    { x: 504, y: 208, color: C.violet, soft: C.violetSoft, title: "精神 · Spiritual", sub: "意义感、价值观、与更大整体的连接" },
  ];
  const boxW = 230;
  const boxH = 72;
  const boxSvg = boxes
    .map(
      (b) => `<rect x="${b.x}" y="${b.y}" width="${boxW}" height="${boxH}" rx="14" fill="${b.soft}" stroke="${b.color}" stroke-opacity="0.35"/>
      <rect x="${b.x}" y="${b.y}" width="5" height="${boxH}" rx="2.5" fill="${b.color}"/>
      <text x="${b.x + 20}" y="${b.y + 30}" font-family="${FONT}" font-size="14.5" font-weight="700" fill="${C.ink}">${b.title}</text>
      <text x="${b.x + 20}" y="${b.y + 52}" font-family="${FONT}" font-size="11.5" fill="${C.ink2}">${b.sub}</text>`
    )
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 300" role="img" aria-label="精力管理的四个维度模型：身体、情绪、认知与精神围绕中心相互影响，需要通过消耗与恢复保持平衡">
  <text x="26" y="14" font-family="${FONT}" font-size="11" letter-spacing="1.6" fill="${C.muted}"></text>
  <line x1="256" y1="90" x2="330" y2="128" stroke="#c3ccd6" stroke-width="1.6" stroke-dasharray="4 4"/>
  <line x1="504" y1="90" x2="430" y2="128" stroke="#c3ccd6" stroke-width="1.6" stroke-dasharray="4 4"/>
  <line x1="256" y1="208" x2="330" y2="172" stroke="#c3ccd6" stroke-width="1.6" stroke-dasharray="4 4"/>
  <line x1="504" y1="208" x2="430" y2="172" stroke="#c3ccd6" stroke-width="1.6" stroke-dasharray="4 4"/>
  ${boxSvg}
  <circle cx="380" cy="150" r="60" fill="${C.navy}"/>
  <circle cx="380" cy="150" r="50" fill="none" stroke="#ffffff" stroke-opacity="0.18" stroke-width="1.4"/>
  <text x="380" y="146" text-anchor="middle" font-family="${FONT}" font-size="18" font-weight="700" fill="#f7f3ea">精力</text>
  <text x="380" y="168" text-anchor="middle" font-family="${FONT}" font-size="11.5" fill="#b6c7d6">消耗 ↔ 恢复</text>
</svg>
`;
}

/* --------------------------------------------------------------------------
   6. 每周复盘流程图
   -------------------------------------------------------------------------- */
export function weeklyReviewFlowSvg() {
  const steps = [
    { t: "回顾事实", s: "记录发生了什么" },
    { t: "评估进度", s: "对比目标与结果" },
    { t: "分析原因", s: "区分可控与不可控" },
    { t: "提炼经验", s: "留下一条可复用的教训" },
    { t: "调整计划", s: "删减、改写或新增" },
    { t: "下一步行动", s: "下周最重要的三件事" },
  ];
  const w = 108;
  const gap = 14;
  const y = 52;
  let boxes = "";
  steps.forEach((st, i) => {
    const x = 22 + i * (w + gap);
    boxes += `<rect x="${x}" y="${y}" width="${w}" height="70" rx="12" fill="${i === 0 ? C.navy : C.paper}" stroke="${i === 0 ? C.navy : C.line}"/>
    <text x="${x + 14}" y="${y + 22}" font-family="${SERIF}" font-size="11" font-weight="700" fill="${i === 0 ? "#9fc7ab" : C.muted}">0${i + 1}</text>
    <text x="${x + w / 2}" y="${y + 43}" text-anchor="middle" font-family="${FONT}" font-size="14" font-weight="700" fill="${i === 0 ? "#f7f3ea" : C.ink}">${st.t}</text>
    <text x="${x + w / 2}" y="${y + 60}" text-anchor="middle" font-family="${FONT}" font-size="9.5" fill="${i === 0 ? "#b6c7d6" : C.muted}">${st.s}</text>`;
    if (i < steps.length - 1) {
      const ax = x + w + 2;
      boxes += `<path d="M${ax} ${y + 35} h8" stroke="#a9b8c8" stroke-width="1.6" marker-end="url(#wrArrow)"/>`;
    }
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 208" role="img" aria-label="每周复盘流程图：回顾事实、评估进度、分析原因、提炼经验、调整计划、确定下一步行动，然后进入下一周循环">
  <defs>
    <marker id="wrArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M0 0 10 5 0 10z" fill="#a9b8c8"/>
    </marker>
  </defs>
  <text x="22" y="30" font-family="${FONT}" font-size="11.5" letter-spacing="1.6" fill="${C.muted}">每周复盘 · 六个步骤形成闭环</text>
  ${boxes}
  <path d="M688 122 V 156 H 76 V 128" fill="none" stroke="${C.sage}" stroke-width="1.8" stroke-dasharray="5 5" marker-end="url(#wrArrow)"/>
  <rect x="292" y="144" width="176" height="24" rx="12" fill="${C.cream}" stroke="${C.line}"/>
  <text x="380" y="160" text-anchor="middle" font-family="${FONT}" font-size="11.5" font-weight="600" fill="${C.sage}">带着调整后的计划进入下一周</text>
</svg>
`;
}

/* 生成全部信息图的独立 SVG 文件内容 */
export function allInfographicFiles() {
  return {
    "system-architecture.svg": systemArchitectureSvg({ standalone: true }),
    "life-balance-wheel.svg": lifeBalanceWheelSvg(),
    "goal-breakdown-tree.svg": goalTreeSvg(),
    "time-allocation.svg": timeAllocationSvg(),
    "energy-model.svg": energyModelSvg(),
    "weekly-review-flow.svg": weeklyReviewFlowSvg(),
  };
}

export { site as _site };
