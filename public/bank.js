export const types = [
  { id: "choice", label: "单项选择", short: "单选题", points: 4 },
  { id: "multi", label: "多项选择", short: "多选题", points: 6 },
  { id: "fill", label: "填空题", short: "填空题", points: 4 },
  { id: "judge", label: "判断题", short: "判断题", points: 2 },
  { id: "written", label: "简答与论述", short: "简答题", points: 10 },
  { id: "calculation", label: "计算与证明", short: "计算题", points: 10 },
];
export const defaults = { difficulty: "标准", duration: 60, counts: { choice: 4, multi: 2, fill: 2, judge: 2, written: 1, calculation: 1 } };
export const difficulties = ["基础", "标准", "挑战"];
export const maxText = 30000;
export const maxFile = 20 * 1024 * 1024;
export const maxFiles = 8;
export const maxPoints = 192;
export const maxBatchPoints = 18;
export const maxStudyText = 120000;
export const models = [
  { id: "deepseek-flash", label: "DeepSeek Flash" },
  { id: "deepseek-v4-pro", label: "DeepSeek V4 Pro" },
];
export const fileTypes = {
  pdf: "application/pdf",
  doc: "application/msword",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain",
  md: "text/markdown",
};
export function fileExtension(name) { return /\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase(); }

export const sampleStudy = {
  id: "linear-algebra-sample",
  mode: "sample",
  course: "线性代数",
  material: "线性代数 · 矩阵与特征值",
  summary: "复习行列式、矩阵的秩、特征值、正交与线性方程组。重点把定义、判定条件和计算步骤连起来。",
  points: [
    { id: "p1", title: "行列式与可逆性", summary: "方阵可逆当且仅当 det A ≠ 0。上三角矩阵的行列式等于对角线元素的乘积。", locator: "第 1 节 · 行列式", excerpt: "det A ≠ 0 是方阵可逆的充要条件。" },
    { id: "p2", title: "矩阵的秩", summary: "矩阵的秩等于行最简形中主元的个数。初等行变换保持矩阵的秩。", locator: "第 2 节 · 矩阵的秩", excerpt: "rank A 等于行最简形中的主元个数。" },
    { id: "p3", title: "特征值与特征向量", summary: "从 det(A − λI) = 0 求特征值，再解 (A − λI)v = 0 得到非零特征向量。", locator: "第 3 节 · 特征值", excerpt: "若 Av = λv 且 v ≠ 0，则 v 是对应于 λ 的特征向量。" },
    { id: "p4", title: "正交与内积", summary: "实向量的内积为 0 当且仅当它们正交。向量投影需除以内积 〈v,v〉。", locator: "第 4 节 · 内积空间", excerpt: "u 在非零向量 v 方向上的投影为 (〈u,v〉/〈v,v〉)v。" },
    { id: "p5", title: "线性方程组", summary: "方程组 Ax = b 相容当且仅当系数矩阵与增广矩阵同秩。相容解集中，自由变量数为未知量个数减去秩。", locator: "第 5 节 · 线性方程组", excerpt: "Ax = b 有解当且仅当 rank A = rank[A|b]。" },
    { id: "p6", title: "线性无关与基", summary: "一组向量线性无关当且仅当它们的零线性组合只有全零系数。n 维空间中的 n 个线性无关向量构成一组基。", locator: "第 6 节 · 线性无关", excerpt: "n 维空间中的 n 个线性无关向量构成一组基。" },
    { id: "p7", title: "秩与零空间的维数", summary: "对有 n 列的矩阵 A，rank A + dim ker A = n。可以用主元数确定秩，也可以由自由变量数确定零空间的维数。", locator: "第 7 节 · 秩与零空间", excerpt: "rank A + dim ker A = n。" },
    { id: "p8", title: "相似与矩阵的迹", summary: "相似矩阵具有相同的特征值、迹和行列式。矩阵的迹等于对角线元素之和。", locator: "第 8 节 · 相似矩阵", excerpt: "相似矩阵具有相同的特征值、迹和行列式。" },
  ],
};
export const sampleText = sampleStudy.points.map(point => "## " + point.locator + "\n" + point.summary).join("\n\n");

export function validPoints(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100 &&
    Math.abs(value * 100 - Math.round(value * 100)) < 1e-8;
}
export function examTypes(config = {}) {
  const listed = [...types, ...(config.custom || [])];
  return listed.map(type => validPoints(config.scores?.[type.id]) ? { ...type, points: config.scores[type.id] } : type);
}

export function totals(counts = {}, custom = [], scores = {}) {
  const sum = examTypes({ custom, scores }).reduce((result, type) => ({
    count: result.count + (counts[type.id] || 0),
    cents: result.cents + (counts[type.id] || 0) * Math.round(type.points * 100),
  }), { count: 0, cents: 0 });
  return { count: sum.count, points: sum.cents / 100 };
}

export function paperTotals(paper) {
  return { count: paper.questions.length, points: sumQuestionPoints(paper.questions) };
}

function sumQuestionPoints(questions) {
  return questions.reduce((sum, question) => sum + Math.round((question.points || 0) * 100), 0) / 100;
}

export function cleanCustom(value = []) {
  if (!Array.isArray(value) || value.length > 4) throw new Error("最多可以设置 4 种自定义题型。");
  const seen = new Set(types.map(type => type.short));
  const keys = new Set();
  return value.map(item => {
    const id = item?.id;
    const label = typeof item?.label === "string" ? item.label.trim().slice(0, 24) : "";
    const instruction = typeof item?.instruction === "string" ? item.instruction.trim().slice(0, 360) : "";
    if (!/^custom-[a-f0-9]{8}$/.test(id) || !label || !instruction || seen.has(label) || keys.has(id) ||
        !validPoints(item.points)) throw new Error("自定义题型需要互不重复的名称、题目要求和 0 至 100 分的分值（最多两位小数）。");
    seen.add(label);
    keys.add(id);
    return { id, label, short: label, points: item.points, instruction };
  });
}

export function cleanConfig(value) {
  if (!value || typeof value !== "object") throw new Error("请提交完整的试卷配置。");
  const { difficulty, duration, counts } = value;
  if (!difficulties.includes(difficulty) || !Number.isInteger(duration) || duration < 15 || duration > 240 || !counts) {
    throw new Error("请选择难度，考试时长须在 15 至 240 分钟之间。");
  }
  const custom = cleanCustom(value.custom);
  const verified = {};
  const scores = {};
  for (const { id } of examTypes({ custom })) {
    if (value.scores && Object.hasOwn(value.scores, id)) {
      if (!validPoints(value.scores[id])) throw new Error("每题分值应在 0 至 100 分之间，最多两位小数。");
      scores[id] = value.scores[id];
    }
    const count = counts[id] ?? 0;
    if (!Number.isInteger(count) || count < 0 || count > 8) throw new Error("每种题型须在 0 至 8 题之间。");
    verified[id] = count;
  }
  const { count } = totals(verified, custom, scores);
  if (!count || count > 24) throw new Error("每张试卷须包含 1 至 24 题。");
  return { difficulty, duration, counts: verified, custom, scores, brief: typeof value.brief === "string" ? value.brief.trim().slice(0, 1400) : "" };
}

export function hasAnswer(value) {
  return Array.isArray(value) ? value.length > 0 : typeof value === "string" && Boolean(value.trim());
}

export function examScore(questions, responses) {
  const objective = questions.filter(question => question.options.length);
  const correct = objective.filter(question => compareAnswer(question, responses[question.id]));
  return {
    answered: questions.filter(question => hasAnswer(responses[question.id])).length,
    correct: correct.length,
    score: sumQuestionPoints(correct),
    objectiveTotal: sumQuestionPoints(objective),
    toReview: questions.length - objective.length,
  };
}

export function localStudy(course, name, text) {
  const blocks = [];
  let heading = "";
  for (const block of text.trim().split(/\n\s*\n|\n(?=\s*#{1,6}\s+)/u)) {
    const [first, ...rest] = block.trim().split("\n");
    const title = /^#{1,6}\s+(.+)$/u.exec(first)?.[1];
    if (title) {
      heading = title;
      if (!rest.length) continue;
    }
    const body = (title ? rest.join("\n") : block).trim();
    if (body.length >= 6) blocks.push({ heading, body });
    heading = "";
  }
  const chunks = blocks.flatMap(({ heading, body }) => {
    if (body.length <= 360 && (blocks.length !== 1 || heading)) return [{ heading, body }];
    const sentences = body.split(/(?<=[。！？!?；;])\s*|\n/u).map(value => value.trim()).filter(value => value.length >= 6);
    if (sentences.length < 2) return [{ heading, body }];
    return sentences.map((sentence, index) => ({ heading: heading ? heading + " · " + (index + 1) : "", body: sentence }));
  });
  return {
    id: "local-" + Date.now().toString(36), mode: "local", course: course || "课程资料", material: name,
    summary: "已按原文顺序摘录。配置 AI 后可归纳考点并据此出题。",
    points: chunks.slice(0, maxPoints).map(({ heading, body }, index) => ({
      id: "p" + (index + 1), title: (heading || body.split(/[。！？!?；;\n]/u)[0]).replace(/^[\s•-]+/, "").slice(0, 36),
      summary: body.slice(0, 280), locator: heading || "原文段落 " + (index + 1), excerpt: body.slice(0, 180),
    })),
  };
}
function sampleItem(point, n, difficulty) {
  const a = 2 + n % 17 + difficulties.indexOf(difficulty);
  const b = a + 1 + n % 3;
  const linear = [
    ["A = [[" + a + ", 1], [0, " + b + "]]，求 det A。", String(a * b), ["上三角矩阵的行列式为对角线乘积。", "矩阵 A 可逆。", "det A = " + (a + b) + "。", "A 至少有一个零特征值。"], "det A = " + a + " × " + b + " = " + a * b + "，行列式非零，因此 A 可逆。"],
    ["A = [[" + a + ", 1, 0], [" + (a * 2) + ", 2, 0], [0, 0, " + b + "]]，求 rank A。", "2", ["前两行线性相关。", "第三行与第一行线性无关。", "A 的秩是 3。", "A 的第三行是第一行的倍数。"], "第二行是第一行的两倍，第三行与第一行线性无关，因此恰有两个独立行。"],
    ["A = [[" + a + ", 1], [0, " + b + "]]，求 A 的较大特征值。", String(b), ["矩阵的特征值包括 " + a + "。", "两个特征值互不相同。", "矩阵 A 的两个特征值相加等于 1。", "矩阵 A 的特征值全部为零。"], "A 为上三角矩阵，两个特征值分别为 " + a + " 和 " + b + "，因此较大值为 " + b + "。"],
    ["设 u = (" + a + ", 1)，v = (1, " + b + ")，求 u · v。", String(a + b), ["u · v 为正数。", "u 与 v 不正交。", "u · v 等于零。", "u 与 v 的夹角为钝角。"], "u · v = " + a + " + " + b + " = " + (a + b) + "。其值不为零，因此两个向量不正交。"],
    ["方程组 x + y = " + a + "，2x + 2y = " + (a * 2) + "。求自由变量的个数。", "1", ["方程组相容。", "系数矩阵的秩为 1。", "方程组存在唯一解。", "增广矩阵的秩为 2。"], "两个方程等价。矩阵的秩为 1，未知数为 2，因此自由变量数为 2 − 1 = 1。"],
    ["设 u = (1, 0)，v = (0, " + b + ")。它们张成的空间有几维？", "2", ["u 与 v 线性无关。", "这组向量是 R² 的一组基。", "u 与 v 平行。", "它们只张成一维空间。"], "两向量沿不同坐标轴且都非零，线性无关，张成整个 R²。"],
    ["矩阵 A 有 " + (a + 2) + " 列，秩为 " + a + "。求 dim ker A。", "2", ["零空间的维数等于列数减去秩。", "方程 Ax = 0 有非零解。", "A 的所有列都线性无关。", "Ax = 0 只有零解。"], "由秩－零化度定理，dim ker A = " + (a + 2) + " − " + a + " = 2。"],
    ["B 与 A = [[" + a + ", 1], [0, " + b + "]] 相似，求 B 的迹。", String(a + b), ["A 与 B 的迹相同。", "B 的特征值为 " + a + " 和 " + b + "。", "B 的迹等于两个对角元素的乘积。", "相似变换会改变矩阵的迹。"], "相似矩阵的迹相同，因此 tr B = tr A = " + a + " + " + b + " = " + (a + b) + "。"],
  ];
  return linear[Number(point.id.slice(1)) - 1];
}

export function makeDemo(config, selected = sampleStudy.points, seed = 0) {
  const questions = [];
  for (const [group, type] of examTypes(config).filter(type => Object.hasOwn(defaults.counts, type.id)).entries()) {
    for (let i = 0; i < (config.counts[type.id] || 0); i++) {
      const n = seed + i + group * 19;
      const point = selected[(group + i) % selected.length];
      let [prompt, answer, statements, explanation] = sampleItem(point, n, config.difficulty);
      let options = [];
      if (type.id === "choice") {
        const numeric = Number(answer);
        options = [answer, String(numeric + 1), String(numeric - 1), String(numeric + 2)];
      }
      if (type.id === "multi") {
        prompt = prompt.split("，求")[0].replace(/。$/, "") + "。选择所有正确的判断。";
        options = statements.slice();
        answer = statements.slice(0, 2).join("\n");
        explanation += " 两项正确结论分别为“" + statements[0] + "”和“" + statements[1] + "”。";
      }
      if (type.id === "judge") {
        const correct = n % 2 === 0;
        prompt = prompt.split("，求")[0].replace(/。$/, "") + "。\n判断说法是否正确：" + statements[correct ? 0 : 2];
        options = ["正确", "错误"];
        answer = correct ? "正确" : "错误";
      }
      if (type.id === "choice" || type.id === "multi") {
        const shift = n % options.length;
        options = [...options.slice(shift), ...options.slice(0, shift)];
      }
      if (type.id === "calculation") prompt += "\n列出计算式并写出主要步骤。";
      if (type.id === "written") {
        prompt += "\n写出适用的判定方法，并结合本题说明理由。";
        answer = explanation;
      }
      questions.push({ id: "q" + (questions.length + 1), type: type.id, points: type.points, prompt, answer, options, explanation, topic: point.title, note: point.summary, locator: point.locator, source: point.source || { name: sampleStudy.material, locator: point.locator, excerpt: point.excerpt }, sources: [] });
    }
  }
  return {
    id: "sample-" + Date.now().toString(36) + "-" + seed, source: "demo",
    title: sampleStudy.course + " · 期末复习卷",
    config: { ...config, course: sampleStudy.course }, questions, sources: [],
  };
}

export function compareAnswer(question, response) {
  if (question.type !== "multi") return question.answer === response;
  if (!Array.isArray(response)) return false;
  const expected = question.answer.split("\n");
  return expected.length === response.length && expected.every(option => response.includes(option));
}

export function localTypeLimit(type, selected, available) {
  if (type === "multi" || type === "calculation") return 0;
  const distinct = new Set(available.map(point => point.excerpt));
  if ((type === "choice" && distinct.size < 4) || (type === "judge" && distinct.size < 2)) return 0;
  return Math.min(8, selected.length);
}

export function makeLocalPaper(config, study, selected, variation = 0) {
  const questions = [];
  for (const type of examTypes(config).filter(type => Object.hasOwn(defaults.counts, type.id))) {
    const count = config.counts[type.id];
    if (count > localTypeLimit(type.id, selected, study.points)) throw new Error("所选资料无法生成这组题型，请调整题量。");
    for (let index = 0; index < count; index++) {
      const point = selected[index];
      const label = "「" + point.title + "」段落";
      const alternatives = [...new Set(study.points.map(candidate => candidate.excerpt))].filter(excerpt => excerpt !== point.excerpt);
      let options = [];
      let prompt;
      let answer;
      let explanation = point.summary;
      if (type.id === "choice") {
        const shift = (index + variation) % 4;
        const current = [point.excerpt, ...alternatives.slice(0, 3)];
        options = [...current.slice(shift), ...current.slice(0, shift)];
        prompt = variation % 2 ? "阅读课程资料，选出与" + label + "对应的原句。" : "以下哪一项摘录自资料的" + label + "？";
        answer = point.excerpt;
      }
      if (type.id === "judge") {
        const correct = (index + variation) % 2 === 0;
        options = ["正确", "错误"];
        prompt = "判断下面文字是否摘录自资料的" + label + "。\n" + (correct ? point.excerpt : alternatives[0]);
        answer = correct ? "正确" : "错误";
      }
      if (type.id === "fill") {
        const glyphs = Array.from(point.excerpt);
        const length = Math.min(8 + difficulties.indexOf(config.difficulty) * 3, Math.floor(glyphs.length / 2));
        const start = Math.floor((glyphs.length - length) * (variation % 2 ? .68 : .4));
        answer = glyphs.slice(start, start + length).join("");
        prompt = "补全" + label + "中的原文。\n" + glyphs.slice(0, start).join("") + "＿＿＿＿" + glyphs.slice(start + length).join("");
      }
      if (type.id === "written") {
        prompt = variation % 2 ? "说明" + label + "涉及的核心概念，并写出原文提到的一条要点。" : "根据资料，用自己的话概括" + label + "的核心内容。";
        answer = point.summary;
        explanation = "对照原文检查概括是否保留主要概念和适用条件。";
      }
      questions.push({
        id: "q" + (questions.length + 1), type: type.id, points: type.points,
        prompt, answer, options, explanation, topic: point.title, note: point.summary, locator: point.locator, source: point.source || { name: study.material, locator: point.locator, excerpt: point.excerpt },
      });
    }
  }
  return {
    id: "local-paper-" + Date.now().toString(36), source: "local",
    title: study.course + " · 资料练习卷", config: { ...config, course: study.course }, questions,
  };
}

export function makeReviewPaper(items) {
  const custom = new Map();
  const sources = [];
  const prepared = items.slice(0, 24).map((item, index) => {
    let type = item.type;
    if (!types.some(entry => entry.id === type)) {
      if (/^custom-[a-f0-9]{8}$/.test(type) && (custom.has(type) || custom.size < 4)) {
        const label = item.typeLabel || "自定义题";
        custom.set(type, { id: type, label, short: label, instruction: item.typeInstruction || "按原题要求作答", points: validPoints(item.points) ? item.points : 0 });
      } else type = "written";
    }
    const { key, response, mastered, subject, sourceLinks, createdAt, ...question } = item;
    const references = (sourceLinks || []).map(source => {
      const existing = sources.find(entry => entry.url === source.url);
      if (existing) return existing.id;
      const id = "r" + (sources.length + 1);
      sources.push({ id, url: source.url, title: source.title });
      return id;
    });
    return { ...question, id: "review-" + (index + 1), type, points: validPoints(item.points) ? item.points : 0, options: item.options || [], sources: references, reviewKey: key, reviewCourse: subject };
  });
  const allTypes = examTypes({ custom: [...custom.values()] });
  const questions = allTypes.flatMap(type => prepared.filter(question => question.type === type.id));
  return {
    id: crypto.randomUUID(), title: "错题重做 · " + questions.length + " 题", source: "review", createdAt: Date.now(),
    config: {
      difficulty: "错题复习", duration: Math.max(15, questions.length * 3), course: "错题重做",
      custom: [...custom.values()], counts: Object.fromEntries(allTypes.map(type => [type.id, questions.filter(question => question.type === type.id).length])),
    },
    questions, sources, searched: sources.length > 0, responses: {},
  };
}

export function reviewCorrectness(question, response) {
  if (!hasAnswer(response)) return null;
  if (question.options?.length) return compareAnswer(question, response);
  if (question.type === "fill" && typeof response === "string") {
    const normalized = value => String(value).normalize("NFKC").trim().replace(/−/gu, "-");
    if (normalized(response) === normalized(question.answer)) return true;
  }
  return null;
}
