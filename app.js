import { types, defaults, difficulties, cleanConfig, cleanCustom, examTypes, examScore, paperTotals, validPoints, hasAnswer, makeReviewPaper, reviewCorrectness, models, fileTypes, fileExtension, maxFiles, maxPoints, maxBatchPoints, maxStudyText, totals, makeDemo, sampleStudy, sampleText, maxFile, maxText, localStudy, localTypeLimit, makeLocalPaper, compareAnswer } from "./bank.js";
import { materialSections, readMaterial } from "./documents.js";
import { legacyTime, paperRecord, summarize, withCheck } from "./records.js";
import { groupedKnowledge, knowledgeBatches, mergeKnowledge } from "./knowledge.js";
import { storePaper, retrievePaper, removePaper } from "./paper-library.js";
const icons = {
  folder: '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  key: '<circle cx="8" cy="15.5" r="4.5"/><path d="m11.2 12.3 8-8L21 6l-3 3 1.5 1.5L17 13l-1.5-1.5-2 2"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',

  chart: '<path d="M4 4v16h16M8 16v-4m4 4V7m4 9v-6m4 6V5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
  arrow: '<path d="m10 6 6 6-6 6"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',

  upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>',
  text: '<path d="M5 5h14M5 10h14M5 15h14M5 20h9"/>',
  brand: '<path d="M4 18c3-10 7-14 16-14 0 9-4 13-13 15"/><path d="M3 21 14 10m-8 7v-5m5 0h6"/>',
  grid: '<rect x="3.5" y="3.5" width="6" height="6" rx="1.4"/><rect x="14.5" y="3.5" width="6" height="6" rx="1.4"/><rect x="3.5" y="14.5" width="6" height="6" rx="1.4"/><rect x="14.5" y="14.5" width="6" height="6" rx="1.4"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5v-13A2.5 2.5 0 0 1 6.5 3Z"/><path d="M9 7h6m-6 4h4"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  sparkle: '<path d="M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z"/>',
  sparkles: '<path d="M9 3c0 4-3 7-7 7 4 0 7 3 7 7 0-4 3-7 7-7-4 0-7-3-7-7ZM18 12c0 3-2 5-5 5 3 0 5 2 5 5 0-3 2-5 5-5-3 0-5-2-5-5ZM19 2v5m-2.5-2.5h5"/>',
  sliders: '<path d="M4 6h5m6 0h5M4 12h9m6 0h1M4 18h2m6 0h8"/><circle cx="12" cy="6" r="2.5"/><circle cx="16" cy="12" r="2.5"/><circle cx="9" cy="18" r="2.5"/>',
  file: '<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10Zm0 0v7h7M8 14h8m-8 3h6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M5 12h14m-7-7v14"/>',
  eye: '<path d="M2 12s3-6 10-6 10 6 10 6-3 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  print: '<path d="M6 9V3h12v6M6 17H3V9h18v8h-3m-12-3h12v7H6zM17 12h1"/>',
};

const $ = (selector, root = document) => root.querySelector(selector);
const pagesEdition = document.documentElement?.dataset.edition === "pages";
const pagesApiOrigin = pagesEdition ? document.documentElement.dataset.apiOrigin || "" : "";
const pagesPreview = pagesEdition && !pagesApiOrigin;
const localFileExtensions = ["docx", "txt", "md"];
const acceptedFiles = (pagesPreview ? localFileExtensions : Object.keys(fileTypes)).map(type => "." + type).join(",");
const view = $("#view");
const dialog = $("#paper-dialog");
const paperContent = $("#paper-content");
const e = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]);
const icon = name => '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[name] + '</svg>';
const tile = (name, color = "") => '<span class="tile-icon ' + color + '">' + icon(name) + '</span>';

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem("yunjian.v1." + key)) ?? fallback; } catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem("yunjian.v1." + key, JSON.stringify(value)); } catch { notify("浏览器存储不可用，本次记录仅在当前页面保留。"); }
}
function upsert(key, fallback, entry) {
  const current = read(key, fallback);
  const existing = current.findIndex(item => item.id === entry.id);
  const next = existing < 0 ? [entry, ...current] : current.map(item => item.id === entry.id ? entry : item);
  write(key, next);
  return next;
}

let latest = read("latest", null);
let mistakes = read("mistakes", []);
let config = { ...structuredClone(defaults), custom: read("custom-types", []), scores: read("type-scores", {}), brief: "" };
let activeModel = read("deepseek-model", models[0].id);
if (!models.some(model => model.id === activeModel)) activeModel = models[0].id;
const legacyStudy = read("study", null);
let archives = read("archives", legacyStudy ? [{ ...legacyStudy, createdAt: legacyTime(legacyStudy.id) }] : []);
let papers = read("papers", latest ? [paperRecord(latest)] : []);
const inMemoryPapers = new Map(latest ? [[latest.id, latest]] : []);
const pendingPaperSaves = new Map();
let currentExamPaper = latest?.exam?.startedAt && !latest.exam.submittedAt ? latest : null;
let historySearch = "";
let historyFilter = "all";
let storageWarningShown = false;
let archiveId = "";
let archiveSearch = "";
let folders = read("folders", []);
let openFolders = new Set(read("open-folders", []));
let studyQuery = "";
let archivePointQuery = "";
let knowledgeDepth = read("knowledge-depth", "detailed");
let archivePointSelection = new Set();
let reportRange = 30;
let reportDay = "";
let study = null;
let selected = new Set();
let material = { tab: "file", course: "", text: "", outline: "", files: [], sample: false };
let sourceFeedback = "";
let sourceError = false;
let visibleView = "";
let renderPaperState = null;
let filter = "all";
let search = "";
let toastTimer;
let connection = { ready: false, available: false, connected: false, needsSignIn: false, browserConnection: false };
let pagesSession = "";
let connectionBusy = false;
let connectionMessage = "";
let connectionError = false;
let analyzeJob = null;
let generating = false;
let pendingQuestion = "";
let webEnabled = false;

function notify(text) {
  const toast = $("#toast");
  clearTimeout(toastTimer);
  toast.textContent = text;
  toast.classList.add("show");
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3100);
}

const routes = { compose: "组卷工作台", notes: "知识点档案", history: "试卷档案", mistakes: "错题本", analytics: "学习分析", settings: pagesPreview ? "使用说明" : "API 连接" };
function route() {
  const value = location.hash.slice(1) || new URLSearchParams(location.search).get("view");
  return Object.hasOwn(routes, value) ? value : "compose";
}

function showView() {
  const destination = route();
  if (visibleView === destination) return;
  visibleView = destination;
  $("#breadcrumb").textContent = routes[destination];
  document.querySelectorAll("[data-route]").forEach(link => {
    if (link.dataset.route === destination) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  if (dialog.open) dialog.close();
  if (destination === "compose") compose();
  if (destination === "mistakes") mistakePage();
  if (destination === "notes") notesPage();
  if (destination === "history") historyPage();
  if (destination === "analytics") analyticsPage();
  if (destination === "settings") settingsPage();
  window.scrollTo(0, 0);
}

function renderHead(title, description, iconName, color = "") {
  return '<div class="card-head">' + tile(iconName, color) + '<div><h2>' + title + '</h2><p>' + description + '</p></div></div>';
}

function renderTypes() {
  const grid = $("#type-grid");
  if (!grid) return;
  grid.innerHTML = examTypes(config).map(({ id, short, points, instruction }) => `
    <div class="type-card" data-type="${e(id)}">
      <div class="type-card-title" title="${e(short)}">${e(short)}</div>
      <label class="score-field"><input type="number" data-score="${e(id)}" min="0" max="100" step="0.01" value="${points}" aria-label="${e(short)}每题分值"><span>分/题</span></label>
      <div class="stepper" aria-label="${e(short)}数量">
        <button type="button" aria-label="减少${e(short)}" data-action="step" data-type="${e(id)}" data-delta="-1">${icon("minus")}</button>
        <output aria-label="${e(short)}数量"></output>
        <button type="button" aria-label="增加${e(short)}" data-action="step" data-type="${e(id)}" data-delta="1">${icon("plus")}</button>
      </div>
      ${instruction ? `<button class="type-remove" type="button" data-action="remove-type" data-type="${e(id)}" aria-label="移除${e(short)}">移除</button>` : ""}
    </div>`).join("");
}

function addCustomType() {
  const error = $("#type-error");
  error.hidden = true;
  try {
    config.custom = cleanCustom([...config.custom, {
      id: "custom-" + crypto.randomUUID().slice(0, 8), label: $("#custom-name").value,
      points: $("#custom-points").valueAsNumber, instruction: $("#custom-instruction").value,
    }]);
  } catch (problem) {
    error.textContent = problem.message;
    error.hidden = false;
    return;
  }
  write("custom-types", config.custom);
  $("#custom-name").value = "";
  $("#custom-instruction").value = "";
  renderTypes();
  updateCompose();
  notify("自定义题型已添加，可调整题量。");
}

function removeCustomType(id) {
  config.custom = config.custom.filter(type => type.id !== id);
  delete config.counts[id];
  delete config.scores[id];
  write("type-scores", config.scores);
  write("custom-types", config.custom);
  renderTypes();
  updateCompose();
}

function folderOptions(value, filters = false) {
  const options = [
    ...(filters ? [{ id: "*", name: "全部文件夹" }] : []),
    { id: "", name: "未归档" }, ...folders,
  ];
  return options.map(folder => `<option value="${e(folder.id)}" ${folder.id === value ? "selected" : ""}>${e(folder.name)}</option>`).join("");
}

function createFolder() {
  const field = $("#folder-name");
  const name = field.value.trim();
  if (!name) { field.focus(); return; }
  if (name === "未归档" || name === "全部文件夹" || folders.some(folder => folder.name.toLowerCase() === name.toLowerCase())) {
    notify("已有同名文件夹，请换个名称。");
    return;
  }
  folders = upsert("folders", folders, { id: crypto.randomUUID(), name: name.slice(0, 32) });
  openFolders.add(folders[0].id);
  write("open-folders", [...openFolders]);
  notesPage();
  notify("已创建文件夹。可在档案详情中选择移入。");
}

function moveArchive(id, folderId) {
  const archive = archives.find(item => item.id === id);
  if (!archive || folderId && !folders.some(folder => folder.id === folderId)) return;
  const moved = { ...archive, folderId };
  archives = upsert("archives", archives, moved);
  if (study?.id === id) study = moved;
  if (folderId) {
    openFolders.add(folderId);
    write("open-folders", [...openFolders]);
  }
  archiveId = id;
  archivePointQuery = "";
  archivePointSelection.clear();
  renderArchives();
  notify("档案位置已更新。");
}

function saveArchiveSelection(form) {
  const origin = archives.find(item => item.id === form.dataset.id);
  if (!origin) return;
  const fields = new FormData(form);
  const chosen = archivePointSelection;
  const points = origin.points.filter(point => chosen.has(point.id));
  if (!points.length) { notify("先勾选想保存的考点。"); return; }
  const folderId = String(fields.get("destination") || "");
  if (folderId && !folders.some(folder => folder.id === folderId)) return;
  const entry = {
    ...origin, id: crypto.randomUUID(), createdAt: Date.now(), folderId, points,
    summary: "从「" + origin.course + "」档案中选出的 " + points.length + " 个考点。",
  };
  archives = upsert("archives", archives, entry);
  archiveSearch = "";
  archiveId = entry.id;
  archivePointSelection.clear();
  if (folderId) openFolders.add(folderId);
  write("open-folders", [...openFolders]);
  notesPage();
  notify("已将所选考点另存为一份档案。");
}

function deleteArchive(id) {
  const archive = archives.find(item => item.id === id);
  if (!archive || !window.confirm("删除「" + archive.course + "」的这份知识点档案？关联试卷和错题会保留。")) return;
  archives = read("archives", archives).filter(item => item.id !== id);
  write("archives", archives);
  if (study?.id === id) {
    cancelAnalysis();
    study = null;
    selected = new Set();
    if (material.tab === "archive") material.tab = "file";
  }
  renderArchives();
  notify("知识点档案已删除。");
}

function deleteFolder(id) {
  const folder = folders.find(item => item.id === id);
  if (!folder || !window.confirm("删除文件夹「" + folder.name + "」？其中的档案会移到「未归档」。")) return;
  archives = read("archives", archives).map(archive => archive.folderId === folder.id ? { ...archive, folderId: "" } : archive);
  write("archives", archives);
  if (study?.folderId === folder.id) study = archives.find(archive => archive.id === study.id) || null;
  for (const record of papers.filter(paper => paper.folderId === id)) moveHistoryPaper(record.id, "");
  folders = read("folders", folders).filter(item => item.id !== folder.id);
  write("folders", folders);
  openFolders.delete(id);
  write("open-folders", [...openFolders]);
  notesPage();
}

function compose() {
  view.innerHTML = `
    <section class="hero" aria-labelledby="title">
      <div class="hero-copy">
        <div class="eyebrow">${icon("sparkle")} 大学课程组卷</div>
        <h1 id="title">组卷工作台</h1>
        <p>导入讲义、整理考点，生成适合你的复习卷。</p>
      </div>
      <img class="hero-asset hero-motion" src="./study.webp" alt="" fetchpriority="high">
    </section>
    <div class="workspace">
      <div class="studio-stack">
        <section class="card course-card" aria-label="课程资料">
          ${renderHead("课程资料", "添加课程资料、考纲和课堂笔记。", "upload")}
          <div class="source-top">
            <div class="switcher" aria-label="资料输入方式">
              <button type="button" data-action="source-tab" data-tab="file">${icon("file")} 上传文档</button>
              <button type="button" data-action="source-tab" data-tab="text">${icon("text")} 粘贴笔记</button>
            </div>
            <button class="button small plain" type="button" data-action="load-demo">载入线代示例</button>
          </div>
          <div class="source-panel" id="source-panel"></div>
          <input type="file" id="material-file" accept="${acceptedFiles}" multiple hidden>
          <input type="file" id="outline-file" accept="${acceptedFiles}" multiple hidden>
          <details class="field-details"${material.outline || material.files.some(file => file.role === "outline") ? " open" : ""}>
            <summary>考纲与考试范围</summary>
            <textarea class="answer-input" id="outline-text" aria-label="考纲描述" maxlength="5500" placeholder="例如：第 1–4 章，重点是特征值和对角化。">${e(material.outline)}</textarea>
            <div class="outline-actions"><button class="button small plain" type="button" data-action="pick-outline">${icon("upload")} 上传考纲</button><span>支持和课程资料相同的格式</span></div>
            <div class="file-list" id="outline-files"></div>
          </details>
          <div class="depth-row">
            <label class="label" for="knowledge-depth">整理深度</label>
            <select id="knowledge-depth" class="choice-select">
              <option value="detailed" ${knowledgeDepth === "detailed" ? "selected" : ""}>详细整理</option>
              <option value="focused" ${knowledgeDepth === "focused" ? "selected" : ""}>只看重点</option>
            </select>
          </div>
          <p class="subtext">${pagesPreview ? "在浏览器中整理资料，可用内置题库或原文生成练习。" : "长资料会分批提炼，详细整理会增加 API 用量。"}</p>
          <div class="source-actions">
            <div><label for="course" class="label">课程名称</label><input class="answer-input" type="text" id="course" maxlength="64" placeholder="例如：线性代数" value="${e(material.course)}"></div>
            <button class="button primary" type="button" data-action="analyze" id="analyze">${icon("layers")} 提炼考点</button>
          </div>
          <p id="source-feedback" class="source-feedback" role="status"></p>
        </section>
        <section class="card settings-card" aria-label="试卷设置">
          ${renderHead("试卷设置", "调整难度、考试时长与题型。", "sliders", "blue")}
          <form id="compose-form">
            <div class="config-grid">
              <fieldset>
                <legend>试卷难度</legend>
                <div class="segments">${difficulties.map(level => `<label class="segment"><input name="difficulty" type="radio" value="${level}" ${level === config.difficulty ? "checked" : ""}><span>${level}</span></label>`).join("")}</div>
              </fieldset>
              <div class="duration-field"><label class="label" for="duration">时长（分钟）</label><input class="answer-input" type="number" id="duration" min="15" max="240" step="1" required value="${e(config.duration)}"></div>
            </div>
            <fieldset class="control-section">
              <legend>题型与题量</legend>
              <div class="type-grid" id="type-grid"></div><p class="subtext">每题分值可以修改，总分按题量实时计算。</p>
              <details class="field-details custom-editor"${pagesPreview ? " hidden" : ""}>
                <summary>添加自定义题型</summary>
                <div class="custom-fields">
                  <label class="label">题型名称<input id="custom-name" class="answer-input" maxlength="24" placeholder="例如：案例分析"></label>
                  <label class="label">每题分值<input id="custom-points" class="answer-input" type="number" min="0" max="100" step="0.01" value="10"></label>
                </div>
                <label for="custom-instruction" class="label">题目要求</label>
                <textarea class="answer-input" id="custom-instruction" maxlength="360" placeholder="例如：提供一个案例，要求指出两个风险并给出理由。"></textarea>
                <button class="button small plain" type="button" data-action="add-type">${icon("plus")} 保存题型</button>
                <p class="subtext">自定义题型由 AI 出题，交卷后对照解析自评。</p>
                <p id="type-error" class="form-error" role="status" hidden></p>
              </details>
            </fieldset>
            <div class="brief-field"${pagesPreview ? " hidden" : ""}>
              <label class="label" for="paper-brief">告诉 AI 你的出题要求</label>
              <textarea class="answer-input" id="paper-brief" maxlength="1400" placeholder="例如：偏重实际应用，少考背诵。计算题给出完整推导。">${e(config.brief)}</textarea>
            </div>
            <label class="web-option"${pagesPreview ? " hidden" : ""}>
              <span class="web-option-copy">${icon("globe")}<span><strong>联网补充参考资料</strong><small id="web-help">联网检索会增加 DeepSeek API 用量。</small></span></span>
              <input type="checkbox" id="web-enabled">
            </label>
            <div class="form-footer">
              <div class="totals" id="totals" aria-live="polite"></div>
              <button type="submit" class="button primary" id="generate">${icon("sparkles")} 生成试卷</button>
            </div>
            <p class="generate-help" id="generate-help"></p>
            <p id="form-error" class="form-error" role="alert" hidden></p>
          </form>
        </section>
      </div>
      <aside class="studio-stack" aria-label="考点和试卷预览">
        <section class="card points-card" aria-label="考点清单">
          ${renderHead("考点清单", "勾选本次试卷要覆盖的内容。", "layers", "sky")}
          <div class="knowledge-tools" id="study-tools" hidden>
            <input class="answer-input" id="search-study-points" type="search" aria-label="搜索所在资料和考点" placeholder="搜考点、页码或资料名" value="${e(studyQuery)}">
            <div class="outline-actions"><button class="button small plain" type="button" data-action="select-visible-points">选中筛选结果</button><button class="button small plain" type="button" data-action="clear-points">清空勾选</button><span id="study-count" aria-live="polite"></span></div>
          </div>
          <div id="study-panel"></div>
          <div class="study-footer"><a href="#notes">${icon("layers")} 查看知识点档案</a><span id="archive-total"></span></div>
        </section>
        <section class="card preview-card">
          ${renderHead("试卷预览", "查看试卷、模拟考试和答案解析。", "file", "blue")}
          <div class="preview-frame"><div class="mini-sheet" id="mini"></div></div>
          <div class="preview-actions"><button class="button plain" type="button" data-action="preview">${icon("eye")} <span>查看线代样卷</span></button></div>
          <div class="study-footer"><a href="#history">${icon("file")} 查看试卷档案</a></div>
        </section>
      </aside>
    </div>`;
  renderSource();
  renderStudy();
  renderTypes();
  updateCompose();
}

function fileRows(role) {
  return material.files.filter(entry => entry.role === role).map(entry => `
    <div class="file-row">
      ${tile("file")}<div class="filename">${e(entry.name)}<small>${e(entry.status)}</small></div>
      <button class="icon-btn" type="button" data-action="remove-file" data-id="${entry.id}" aria-label="移除 ${e(entry.name)}">${icon("close")}</button>
    </div>`).join("");
}

function renderSource() {
  const panel = $("#source-panel");
  if (!panel) return;
  for (const button of view.querySelectorAll('[data-action="source-tab"]')) {
    button.setAttribute("aria-pressed", String(button.dataset.tab === material.tab));
  }
  if (material.tab === "archive") {
    panel.innerHTML = `<div class="file-row">${tile("layers")}<div class="filename">${e(study?.material)}<small>已载入考点档案</small></div></div>`;
  } else if (material.tab === "text") {
    panel.innerHTML = `<textarea class="answer-input source-text" id="source-text" aria-label="课堂笔记" maxlength="${maxText}" placeholder="粘贴课件文字或课堂笔记。它们可以和上传的文档一起整理。">${e(material.text)}</textarea>`;
  } else {
    const formats = pagesPreview ? "含正文的 DOCX、TXT、MD" : "PPT/PPTX、PDF、DOC/DOCX、TXT/MD";
    panel.innerHTML = `<button class="drop-zone" type="button" data-action="pick-file">${tile("upload")}<span class="drop-title">拖放或选择多份课程资料</span><span class="drop-hint">${formats} · 每份 20 MB 以内</span></button>
      <div class="file-list">${fileRows("material")}</div>`;
  }
  $("#outline-files").innerHTML = fileRows("outline");
  const feedback = $("#source-feedback");
  feedback.textContent = sourceFeedback;
  feedback.classList.toggle("error", sourceError);
  updateAnalyze();
}

function hasMaterials() {
  return material.files.length || material.text.trim().length >= 6 || material.outline.trim().length >= 6;
}
function updateAnalyze() {
  const button = $("#analyze");
  if (!button) return;
  button.disabled = Boolean(study || analyzeJob) || !hasMaterials();
  const label = analyzeJob ? "整理中…" : study ? "已整理" : connection.connected && !material.sample ? "AI 提炼考点" : "提炼考点";
  button.innerHTML = icon(study ? "check" : "layers") + " " + label;
}

function cancelAnalysis() {
  if (!analyzeJob) return;
  analyzeJob.abort();
  analyzeJob = null;
  updateAnalyze();
}
function invalidateStudy() {
  cancelAnalysis();
  if (!study) return;
  study = null;
  studyQuery = "";
  selected = new Set();
  renderStudy();
  updateCompose();
  updateAnalyze();
}
function clearFeedback() {
  sourceFeedback = "";
  sourceError = false;
  const feedback = $("#source-feedback");
  if (feedback) feedback.textContent = "";
}

function attachFiles(files, role = "material") {
  const additions = [];
  const errors = [];
  for (const file of Array.from(files)) {
    const extension = fileExtension(file.name);
    if (pagesPreview && !localFileExtensions.includes(extension)) {
      errors.push("体验版支持 DOCX、TXT 和 MD。可将 " + file.name + " 的正文粘贴到笔记中");
      continue;
    }
    if (!Object.hasOwn(fileTypes, extension)) {
      errors.push(file.name + " 的格式不受支持");
      continue;
    }
    if (!file.size || file.size > maxFile) {
      errors.push(file.name + " 需为非空且不超过 20 MB");
      continue;
    }
    if (material.files.length + additions.length >= maxFiles) {
      errors.push("课程资料和考纲合计最多 8 份");
      break;
    }
    if ([...material.files, ...additions].some(item => item.role === role && item.name === file.name && item.file.size === file.size && item.file.lastModified === file.lastModified)) continue;
    additions.push({ id: crypto.randomUUID(), role, name: file.name, file, status: "等待识别" });
  }
  clearFeedback();
  if (additions.length) {
    invalidateStudy();
    if (material.sample) material.text = "";
    material.sample = false;
    if (role === "material") material.tab = "file";
    material.files.push(...additions);
    if (!material.course && role === "material") {
      material.course = additions[0].name.replace(/\.[^.]+$/, "").slice(0, 64);
      $("#course").value = material.course;
    }
  }
  if (errors.length) {
    sourceFeedback = errors.join("。") + "。";
    sourceError = true;
  }
  renderSource();
}

function currentAnalysis(job) {
  if (analyzeJob !== job || job.signal.aborted) throw new DOMException("Aborted", "AbortError");
}
async function readSource(entry, job) {
  if (entry.content) return entry.content;
  const extension = fileExtension(entry.name);
  const localFormat = localFileExtensions.includes(extension);
  if (localFormat) {
    try {
      const local = await readMaterial(entry.file);
      currentAnalysis(job);
      return { sections: materialSections(local.text), truncated: local.truncated };
    } catch (error) {
      if (error.name === "AbortError" || extension !== "docx" || !connection.connected) throw error;
    }
  }
  if (!connection.connected) throw new Error("请先在「API 连接」页连接 DeepSeek，以识别 PDF、PPT 和旧版 Word。");
  return requestApi("/api/ocr", { file: entry.file, signal: job.signal });
}

function capDocuments(documents) {
  const len = document => document.sections.reduce((total, section) => total + section.text.length, 0);
  const original = documents.reduce((total, document) => total + len(document), 0);
  if (original <= maxStudyText) return { documents, clipped: false };
  const limit = Math.floor(maxStudyText / documents.length);
  return { clipped: true, documents: documents.map(document => {
    let available = limit;
    const sections = [];
    for (const section of document.sections) {
      if (!available) break;
      const text = section.text.slice(0, available);
      available -= text.length;
      sections.push({ ...section, text });
    }
    return { ...document, sections };
  }) };
}

function localDocumentsStudy(course, documents) {
  const perDocument = documents.map(document => localStudy(
    course, document.name, document.sections.map(section => section.text).join("\n\n"),
  ).points.map(point => {
    const section = document.sections.find(item => item.text.includes(point.excerpt));
    const locator = section?.locator || point.locator;
    return { ...point, locator, source: { name: document.name, role: document.role, locator, excerpt: point.excerpt } };
  }));
  const points = Array.from({ length: maxPoints }, (_, index) => perDocument.flatMap(group => group[index] || []))
    .flat().slice(0, knowledgeDepth === "focused" ? 12 : maxPoints).map((point, index) => ({ ...point, id: "p" + (index + 1) }));
  return { mode: "local", course: course || "课程资料", summary: "已按每份资料的原文摘录考点。", points };
}

async function analyzeBatches(course, documents, outline, model, job) {
  const batches = knowledgeDepth === "detailed" ? knowledgeBatches(documents) : [];
  if (batches.length <= 1) {
    return requestApi("/api/analyze", { body: {
      course, documents, model, outline, limit: knowledgeDepth === "focused" ? 10 : maxBatchPoints,
    }, signal: job.signal });
  }
  const results = new Array(batches.length);
  let next = 0;
  let finished = 0;
  async function run() {
    while (next < batches.length) {
      currentAnalysis(job);
      const index = next++;
      try {
        results[index] = await requestApi("/api/analyze", { body: {
          course, documents: [batches[index]], model, outline, limit: maxBatchPoints,
        }, signal: job.signal });
      } catch (error) {
        if (error.name === "AbortError" || [401, 402, 403, 422].includes(error.status)) throw error;
        results[index] = { points: [], failed: batches[index].name, error };
      }
      currentAnalysis(job);
      finished++;
      sourceFeedback = "正在分批提炼考点，已完成 " + finished + " / " + batches.length + " 批…";
      renderSource();
    }
  }
  try {
    await Promise.all([run(), run()]);
  } catch (error) {
    job.abort();
    throw error;
  }
  const points = mergeKnowledge(results);
  const failed = results.filter(result => result.failed);
  if (!points.length && failed.length) throw failed[0].error;
  const incomplete = failed.length ? " 有 " + failed.length + " 批未整理：" + [...new Set(failed.map(result => result.failed))].join("、") + "。" : "";
  return { points, summary: "按课程资料分批整理，展开条目可查看考点和原文位置。" + incomplete };
}

async function analyze() {
  if (study || analyzeJob || !hasMaterials()) return;
  clearFeedback();
  const course = material.course.trim();
  const useModel = connection.connected && !material.sample;
  const chosenModel = activeModel;
  const job = new AbortController();
  analyzeJob = job;
  sourceFeedback = "正在读取课程资料…";
  renderSource();
  try {
    let result;
    let clipped = false;
    let outline = "";
    let sources = [];
    if (material.sample) {
      result = { ...sampleStudy, course: course || sampleStudy.course };
      sources = [{ name: sampleStudy.material, role: "material" }];
    } else {
      const documents = [];
      if (material.text.trim()) documents.push({ name: "课堂笔记", role: "material", sections: materialSections(material.text) });
      if (material.outline.trim()) documents.push({ name: "考纲描述", role: "outline", sections: materialSections(material.outline) });
      for (const entry of material.files) {
        entry.status = "正在读取…";
        renderSource();
        try {
          entry.content = await readSource(entry, job);
          currentAnalysis(job);
          entry.status = entry.content.truncated ? "已读取部分内容" : "已读取";
          clipped ||= Boolean(entry.content.truncated);
          documents.push({ name: entry.name, role: entry.role, sections: entry.content.sections });
        } catch (error) {
          entry.status = error.name === "AbortError" ? "等待读取" : "读取失败";
          if (error.name === "AbortError") throw error;
          throw new Error(entry.name + "：" + error.message);
        }
      }
      currentAnalysis(job);
      const bounded = capDocuments(documents);
      clipped ||= bounded.clipped;
      sources = documents.map(({ name, role }) => ({ name, role }));
      outline = documents.filter(document => document.role === "outline")
        .flatMap(document => document.sections.map(section => section.text)).join("\n\n").slice(0, 5500);
      if (useModel) {
        sourceFeedback = "DeepSeek 正在整理考点…";
        renderSource();
        const extracted = await analyzeBatches(course, bounded.documents, outline, chosenModel, job);
        currentAnalysis(job);
        result = { ...extracted, mode: "ai", course: course || "课程资料" };
      } else {
        result = localDocumentsStudy(course, bounded.documents);
      }
    }
    if (!result.points.length) throw new Error("没有找到可用的考点，请补充课程正文。");
    const shortName = sources.length === 1 ? sources[0].name : sources.length + " 份课程资料与考纲";
    study = { ...result, id: crypto.randomUUID(), createdAt: Date.now(), material: shortName, materials: sources, outline };
    archives = upsert("archives", archives, study);
    archiveId = study.id;
    selected = new Set(study.points.map(point => point.id));
    studyQuery = "";
    if (!usesAI(study)) clampLocalCounts();
    sourceFeedback = "已整理并归档 " + study.points.length + " 个考点。" + (clipped ? "较长资料已截取部分内容。" : "");
    renderStudy();
    updateCompose();
    if (visibleView !== "compose") {
      if (visibleView === "notes") notesPage();
      notify(sourceFeedback);
    }
  } catch (error) {
    if (analyzeJob === job && error.name !== "AbortError") {
      sourceFeedback = error.message;
      sourceError = true;
      if (visibleView !== "compose") notify(sourceFeedback);
    }
  } finally {
    if (analyzeJob === job) {
      analyzeJob = null;
      renderSource();
    }
  }
}

function usesAI(item = study) { return Boolean(item && item.mode !== "sample" && connection.connected); }
function selectedPoints() { return study?.points.filter(point => selected.has(point.id)) || []; }

function typeCap(id) {
  if (id.startsWith("custom-") && !usesAI()) return 0;
  if (study && study.mode !== "sample" && !usesAI()) return localTypeLimit(id, selectedPoints(), study.points);
  return 8;
}
function clampLocalCounts() {
  for (const { id } of examTypes(config)) config.counts[id] = Math.min(config.counts[id] || 0, typeCap(id));
}
function renderStudy() {
  const panel = $("#study-panel");
  if (!panel) return;
  $("#archive-total").textContent = archives.length + " 份";
  $("#study-tools").hidden = !study;
  if (!study) {
    panel.innerHTML = `<div class="panel-empty">${tile("layers", "sky")}<p>导入资料后，点「提炼考点」查看清单。</p></div>`;
    return;
  }
  const searchField = $("#search-study-points");
  if (searchField.value !== studyQuery) searchField.value = studyQuery;
  const groups = groupedKnowledge(study.points, studyQuery);
  panel.innerHTML = `<p class="study-summary">${e(study.summary)}</p>
    <div class="knowledge-browser">${groups.map((group, index) => `<details class="knowledge-group" ${index === 0 || studyQuery ? "open" : ""}>
      <summary><strong>${e(group.inOutline ? "考纲 · " + group.name : group.name)}</strong><span class="tag">${group.points.length} 个考点</span></summary>
      <div class="study-list">${group.points.map(point => `<div class="point">
        <input id="${e("point-" + point.id)}" type="checkbox" name="point" value="${e(point.id)}" ${selected.has(point.id) ? "checked" : ""}>
        <div><label for="${e("point-" + point.id)}">${e(point.title)}</label><p>${e(point.summary)}</p><small class="subtext">${e(point.locator)}</small></div>
      </div>`).join("")}</div></details>`).join("") || '<div class="inline-empty">没有找到匹配的考点。</div>'}</div>`;
  updateSelectedCount();
}

function updateSelectedCount() {
  if (study && $("#study-count")) $("#study-count").textContent = "已选 " + selected.size + " / " + study.points.length + " 个考点";
}

function updateCompose() {
  if (visibleView !== "compose") return;
  const { count, points } = totals(config.counts, config.custom, config.scores);
  for (const { id } of examTypes(config)) {
    const value = config.counts[id] || 0;
    const cap = typeCap(id);
    const card = $('.type-card[data-type="' + id + '"]');
    card.classList.toggle("active", value > 0);
    card.classList.toggle("unavailable", cap === 0);
    $('output', card).textContent = value;
    $('button[data-delta="-1"]', card).disabled = value === 0;
    $('button[data-delta="1"]', card).disabled = value >= cap || count >= 24;
  }
  const topics = selected.size ? ' · ' + selected.size + ' 个考点' : '';
  updateSelectedCount();
  $("#totals").innerHTML = '<strong>' + count + '</strong> 题<span class="sep">·</span><strong>' + points + '</strong> 分' + topics;
  const generate = $("#generate");
  const ai = usesAI();
  generate.disabled = generating || !count || !selected.size;
  generate.innerHTML = icon("sparkles") + (generating ? " 正在组卷…" : ai ? " AI 生成试卷" : " 生成试卷");
  const web = $("#web-enabled");
  web.disabled = !ai || generating;
  web.checked = ai && webEnabled;
  $("#web-help").textContent = ai
    ? "使用考点关键词检索，组卷时保留参考来源。"
    : study?.mode === "sample" ? "线代示例使用本地题库。" : "连接 DeepSeek 并整理资料后可用。";
  const help = $("#generate-help");
  help.textContent = generating ? "正在生成和检查试卷，题量较多时需要稍等。"
    : !study ? "先提炼考点，或载入线代示例。"
    : ai ? "组卷将计入 DeepSeek API 用量。"
    : study.mode === "sample" ? "使用内置线代题库，可体验全部题型。"
    : pagesPreview ? "依据原文生成本地阅读练习。" : "当前依据原文生成阅读练习。连接 DeepSeek 可使用全部题型。";
  const title = latest?.title || (study ? study.course + " · 练习卷" : "线性代数 · 期末复习卷");
  const info = latest ? paperTotals(latest) : { count, points };
  $("#mini").innerHTML = `<h3>${e(title)}</h3>
    <span class="mini-meta">${info.count} 题 · 满分 ${info.points} · ${e(latest?.config.duration || config.duration || 60)} 分钟</span>
    <div class="paper-divider"></div><p class="mini-label">一、${e(examTypes(latest?.config || config).find(type => (latest?.config.counts || config.counts)[type.id])?.label || "试卷预览")}</p>
    ${latest?.questions[0] ? '<p class="mini-sample">' + e(latest.questions[0].prompt) + '</p>' : '<div class="empty-preview-line"></div><div class="empty-preview-line"></div>'}`;
  $('[data-action="preview"] span').textContent = examRunning(currentExamPaper) ? "继续模拟考试" : latest ? "打开最近试卷" : "查看线代样卷";
}

view.addEventListener("change", event => {
  const input = event.target;
  if (input.id === "deepseek-model") {
    activeModel = input.value;
    write("deepseek-model", activeModel);
    return;
  }
  if (input.dataset?.movePaper) { moveHistoryPaper(input.dataset.movePaper, input.value); return; }
  if (input.id === "history-filter") { historyFilter = input.value; renderHistory(); return; }
  if (input.dataset?.moveArchive) { moveArchive(input.dataset.moveArchive, input.value); return; }
  if (input.name === "archive-point") {
    if (input.checked) archivePointSelection.add(input.value);
    else archivePointSelection.delete(input.value);
    const badge = $("#archive-point-count");
    if (badge) badge.textContent = (archives.find(item => item.id === archiveId)?.points.filter(point =>
      groupedKnowledge([point], archivePointQuery).length).length || 0) + " 个结果 · 已勾选 " + archivePointSelection.size;
    return;
  }
  if (visibleView !== "compose") return;
  if (input.id === "material-file" || input.id === "outline-file") {
    attachFiles(input.files, input.id === "outline-file" ? "outline" : "material");
    input.value = "";
  }
  if (input.id === "knowledge-depth") {
    knowledgeDepth = input.value;
    write("knowledge-depth", knowledgeDepth);
    if (!material.sample && material.tab !== "archive") { clearFeedback(); invalidateStudy(); renderSource(); }
  }
  if (input.dataset?.score) {
    const score = input.valueAsNumber;
    if (validPoints(score)) {
      config.scores[input.dataset.score] = score;
      write("type-scores", config.scores);
    } else {
      input.value = examTypes(config).find(type => type.id === input.dataset.score)?.points ?? 0;
      notify("每题分值为 0 至 100 分，最多两位小数。");
    }
  }
  if (input.name === "difficulty") config.difficulty = input.value;
  if (input.name === "point") {
    if (input.checked) selected.add(input.value);
    else selected.delete(input.value);
    if (study.mode !== "sample" && !usesAI() && selected.size) clampLocalCounts();
  }
  if (input.id === "duration") config.duration = input.valueAsNumber;
  if (input.id === "web-enabled") webEnabled = input.checked;
  $("#form-error").hidden = true;
  updateCompose();
});

view.addEventListener("input", event => {
  const input = event.target;
  if (input.id === "paper-brief") config.brief = input.value;
  if (input.dataset?.score && validPoints(input.valueAsNumber)) {
    config.scores[input.dataset.score] = input.valueAsNumber;
    updateCompose();
  }
  if (input.id === "source-text" || input.id === "outline-text") {
    if (input.id === "source-text") material.text = input.value;
    else material.outline = input.value;
    material.sample = false;
    clearFeedback();
    invalidateStudy();
    updateAnalyze();
  }
  if (input.id === "course") {
    if (analyzeJob) { cancelAnalysis(); clearFeedback(); }
    material.course = input.value;
    if (study) {
      const title = material.course.trim() || (material.sample ? sampleStudy.course : "课程资料");
      study = { ...study, course: title };
      archives = upsert("archives", archives, study);
      updateCompose();
    }
  }
  if (input.id === "search-study-points") {
    studyQuery = input.value;
    renderStudy();
  }
  if (input.id === "search-history") { historySearch = input.value; renderHistory(); }
  if (input.id === "search-archive-points") {
    archivePointQuery = input.value;
    renderArchivePoints();
  }
  if (input.id === "search-archives") {
    archiveSearch = input.value;
    renderArchives();
  }
  if (input.id === "search-mistakes") {
    search = input.value;
    mistakeList();
  }
});

view.addEventListener("dragover", event => {
  const zone = event.target.closest(".drop-zone");
  if (!zone || !event.dataTransfer.types.includes("Files")) return;
  event.preventDefault();
  zone.classList.add("drag-over");
});
view.addEventListener("dragleave", event => {
  const zone = event.target.closest(".drop-zone");
  if (zone && !zone.contains(event.relatedTarget)) zone.classList.remove("drag-over");
});
view.addEventListener("drop", event => {
  if (!event.target.closest(".drop-zone")) return;
  event.preventDefault();
  $(".drop-zone")?.classList.remove("drag-over");
  if (event.dataTransfer.files.length) attachFiles(event.dataTransfer.files);
});

view.addEventListener("submit", async event => {
  if (event.target.id === "copy-points-form") {
    event.preventDefault();
    saveArchiveSelection(event.target);
    return;
  }
  if (event.target.id === "folder-form") {
    event.preventDefault();
    createFolder();
    return;
  }
  if (event.target.id === "connection-form") {
    event.preventDefault();
    connectDeepSeek();
    return;
  }
  if (event.target.id !== "compose-form") return;
  event.preventDefault();
  if (!study || !selected.size || generating) return;
  const feedback = $("#form-error");
  feedback.hidden = true;
  const inputStudy = study;
  const chosen = selectedPoints();
  const ai = usesAI(inputStudy);
  generating = true;
  updateCompose();
  try {
    const submitted = cleanConfig(config);
    let paper;
    if (ai) {
      const response = await requestApi("/api/papers", {
        body: { course: inputStudy.course, config: submitted, points: chosen, web: webEnabled, model: activeModel, outline: inputStudy.outline },
      });
      paper = response.paper;
    } else if (inputStudy.mode === "sample") {
      paper = makeDemo(submitted, chosen, Math.floor(Math.random() * 54) + 1);
      paper.config.course = inputStudy.course;
      paper.title = inputStudy.course + " · 期末复习卷";
    } else {
      paper = makeLocalPaper(submitted, inputStudy, chosen);
    }
    const completed = { ...paper, id: crypto.randomUUID(), studyId: inputStudy.id, createdAt: Date.now(), responses: {} };
    registerPaper(completed);
    if (visibleView === "compose") openPaper(completed);
    else {
      notify("试卷已生成，可回工作台打开。");
      if (visibleView === "notes") notesPage();
      if (visibleView === "analytics") analyticsPage();
    }
  } catch (error) {
    if (visibleView === "compose") {
      const output = $("#form-error");
      output.textContent = error.message || "生成失败，请调整设置后重试。";
      output.hidden = false;
    } else notify(error.message);
  } finally {
    generating = false;
    updateCompose();
  }
});
function pageIntro(title, description, actions = "") {
  return `<section class="page-intro"><div><h1>${title}</h1><p>${description}</p></div>${actions}</section>`;
}
function empty(iconName, title, description, link = "") {
  return `<div class="card empty">${tile(iconName,"blue")}<h2>${title}</h2><p>${description}</p>${link}</div>`;
}
function matchingMistakes() {
  const query = search.trim().toLowerCase();
  return mistakes.filter(item => !query || [item.prompt, item.topic, item.subject]
    .some(value => String(value ?? "").toLowerCase().includes(query)));
}

function refreshReviewAction() {
  const button = $('[data-action="start-review"]');
  if (!button) return;
  const pending = matchingMistakes().filter(item => !item.mastered).length;
  button.disabled = !pending;
  button.textContent = pending ? "组卷重做（" + Math.min(24, pending) + " 题）" : "组卷重做";
  const help = $("#review-hint");
  help.textContent = pending > 24 ? "按当前搜索范围，每轮重做最近 24 道待复习错题。" :
    pending ? "用当前搜索范围内的待复习错题组卷。" : "收录错题后可以在这里组卷重做。";
}

function startReviewPaper() {
  const pending = matchingMistakes().filter(item => !item.mastered);
  if (!pending.length) return;
  const paper = makeReviewPaper(pending);
  registerPaper(paper);
  openPaper(paper);
}

function reviewOutcomes(paper) {
  return paper.questions.flatMap(question => {
    const value = reviewCorrectness(question, paper.responses[question.id]);
    return value === null ? [] : [{ id: question.id, type: question.type, correct: value, key: question.reviewKey }];
  });
}

function commitReviewResults(paper) {
  const outcomes = reviewOutcomes(paper);
  const byKey = new Map(outcomes.map(result => [result.key, result.correct]));
  let mastered = 0;
  if (byKey.size) {
    mistakes = read("mistakes", mistakes).map(item => {
      if (!byKey.has(item.key)) return item;
      const correct = byKey.get(item.key);
      if (correct && !item.mastered) mastered++;
      return { ...item, mastered: correct };
    });
    write("mistakes", mistakes);
    updatePracticeRecord(paper, outcomes.map(({ id, type, correct }) => ({ id, type, correct })));
  }
  return { checked: outcomes.length, correct: outcomes.filter(outcome => outcome.correct).length, mastered };
}

function reviewCheck(paper) {
  if (!answeredCount(paper)) { notify("先答至少一道题，再检查重做结果。"); return; }
  const result = commitReviewResults(paper);
  paper.report = (result.checked ? "已批改 " + result.checked + " 题，答对 " + result.correct + " 题。" : "") +
    (result.mastered ? "已将 " + result.mastered + " 道错题移到已掌握。" : "") +
    (result.checked < paper.questions.length ? "未批改的题可以对照解析自评。" : "");
  persistPaper(paper);
  renderPaperState.tab = "answers";
  renderExam();
}

function selfAssessReview(paper, question, mastered) {
  const current = read("mistakes", mistakes);
  if (!current.some(item => item.key === question.reviewKey)) {
    notify("原错题已从错题本移除。");
    return;
  }
  mistakes = current.map(item => item.key === question.reviewKey ? { ...item, mastered } : item);
  write("mistakes", mistakes);
  const line = $("#review-state-" + question.id, paperContent);
  if (line) {
    line.textContent = mastered ? "已掌握" : "待复习";
    line.classList.toggle("ok", mastered);
  }
  if (visibleView === "mistakes") mistakeList();
  notify(mastered ? "已移到已掌握。" : "已保留在待复习。");
}

function reviewActions(paper, question) {
  const item = mistakes.find(entry => entry.key === question.reviewKey);
  const code = e(question.id);
  return `<div class="mistake-actions review-actions"><span class="tag ${item?.mastered ? "ok" : ""}" id="review-state-${code}">${item ? item.mastered ? "已掌握" : "待复习" : "原错题已移除"}</span>
    ${item && !question.options.length ? `<button class="button small" data-action="review-correct" data-question-id="${code}">答对了，标为已掌握</button>
      <button class="button small plain" data-action="review-again" data-question-id="${code}">继续复习</button>` : ""}
  </div>`;
}

function mistakePage() {
  view.innerHTML = pageIntro("错题本", "答对错题后，系统会更新这道题的掌握状态。",
    '<button type="button" class="button primary" data-action="start-review">组卷重做</button>') + `
    <p class="subtext review-hint" id="review-hint"></p>
    <div class="toolbar">
      <div class="filter" aria-label="掌握状态">
        <button class="button small" data-action="filter" data-filter="all">全部</button>
        <button class="button small" data-action="filter" data-filter="review">待复习</button>
        <button class="button small" data-action="filter" data-filter="mastered">已掌握</button>
      </div>
      <input class="search" type="search" id="search-mistakes" aria-label="搜索错题" placeholder="搜索题目或知识点" value="${e(search)}">
    </div>
    <div class="page-stack mistake-list" id="mistake-list"></div>`;
  mistakeList();
}
function mistakeList() {
  const list = $("#mistake-list");
  if (!list) return;
  refreshReviewAction();
  const visible = matchingMistakes().filter(item => filter === "all" || (filter === "mastered") === item.mastered);
  document.querySelectorAll('[data-action="filter"]').forEach(button => {
    const mode = button.dataset.filter;
    const count = mistakes.filter(item => mode === "all" || (mode === "mastered") === item.mastered).length;
    button.textContent = ({all:"全部",review:"待复习",mastered:"已掌握"})[mode] + " " + count;
    button.setAttribute("aria-pressed", String(mode === filter));
  });
  list.innerHTML = visible.length ? visible.map(item => `
    <article class="card mistake-item">
      <div class="tags"><span class="tag">${e(item.subject)} · ${e(item.topic)}</span><span class="tag ${item.mastered ? "ok" : "review"}">${item.mastered ? "已掌握" : "待复习"}</span></div>
      <h2>${e(item.prompt)}</h2>
      <details><summary>展开答案与解析</summary><div class="answer-box">${item.response ? `<p><strong>我的作答</strong>　${e(displayAnswer(item.response))}</p>` : ""}<p><strong>参考答案</strong>　${e(item.answer)}</p><p>${e(item.explanation)}</p></div></details>
      <div class="mistake-actions">
        <button class="button small" data-action="master" data-id="${e(item.key)}">${item.mastered ? "移回待复习" : "标为已掌握"}</button>
        <button class="button small plain" data-action="remove" data-id="${e(item.key)}">移除</button>
      </div>
    </article>`).join("") : mistakes.length
      ? empty("book", "没有符合条件的错题", "换个关键词或查看全部错题。")
      : empty("book", "你的错题本还是空的", "完成练习后，可收录答错的选择题和判断题，也可以在解析页手动收录。", '<a class="button primary" href="#compose">去组卷</a>');
}

function courseName(paper) { return paper.config.course || paper.config.subject || "课程"; }
function displayAnswer(value) { return Array.isArray(value) ? value.join("；") : value; }

const displayDate = new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "short", day: "numeric" });
const shortDate = new Intl.DateTimeFormat("zh-CN", { month: "short", day: "numeric" });

function notesPage() {
  view.innerHTML = pageIntro("知识点档案", "展开文件夹查看已经归档的资料，或者在未归档列表直接选择要移入的文件夹。",
    '<a class="button primary" href="#compose">' + icon("plus") + ' 整理新资料</a>') +
    `<div class="archive-layout">
      <section class="card archive-list-card" aria-labelledby="archive-list-title">
        <div class="section-head"><h2 id="archive-list-title">档案目录</h2><span class="tag" id="archive-list-total">${archives.length} 份</span></div>
        <form id="folder-form" class="outline-actions folder-form">
          <input class="answer-input" id="folder-name" maxlength="32" required aria-label="新文件夹名称" placeholder="文件夹名称">
          <button type="submit" class="button small plain">${icon("plus")} 新建文件夹</button>
        </form>
        <label class="archive-search">${icon("search")}<input class="search" type="search" id="search-archives" aria-label="搜索课程或资料" placeholder="搜索档案或资料名" value="${e(archiveSearch)}"></label>
        <div id="archive-list" class="archive-list archive-tree"></div>
      </section>
      <section class="card archive-detail" id="archive-detail" aria-label="选中的档案"></section>
    </div>`;
  renderArchives();
}

function archiveRows(items, active) {
  if (!items.length) return '<p class="tree-empty">这里还没有档案。</p>';
  return items.map(item => `
    <div class="archive-tree-row">
      <button type="button" class="archive-entry" data-action="show-archive" data-id="${e(item.id)}" aria-pressed="${item.id === active?.id}">
        ${tile("file")}
        <span class="archive-entry-copy"><strong>${e(item.course)}</strong><small>${item.createdAt ? shortDate.format(item.createdAt) : "旧版档案"} · ${item.points.length} 个考点</small></span>
      </button>
      <select class="choice-select archive-move" data-move-archive="${e(item.id)}" aria-label="${e(item.course)}归档到文件夹" ${!folders.length ? "disabled" : ""}>
        <option value="-" selected disabled>归档到</option>
        ${folderOptions(null)}
      </select>
    </div>`).join("");
}

function renderArchives() {
  const list = $("#archive-list");
  if (!list) return;
  $("#archive-list-total").textContent = archives.length + " 份";
  const query = archiveSearch.trim().toLowerCase();
  const matches = item => !query || [item.course, item.material, ...(item.materials || []).map(source => source.name)]
    .some(value => String(value ?? "").toLowerCase().includes(query));
  const validFolderIds = new Set(folders.map(folder => folder.id));
  const matching = archives.filter(matches);
  const unfiled = matching.filter(item => !validFolderIds.has(item.folderId));
  const visibleFolders = folders.map(folder => ({ ...folder, items: matching.filter(item => item.folderId === folder.id) }))
    .filter(folder => !query || folder.items.length || folder.name.toLowerCase().includes(query));
  const active = matching.find(item => item.id === archiveId) || unfiled[0] || visibleFolders.find(folder => folder.items.length)?.items[0];
  if (active?.id !== archiveId) {
    archiveId = active?.id || "";
    archivePointQuery = "";
    archivePointSelection.clear();
  }
  list.innerHTML = `
    <section class="tree-section"><div class="tree-heading"><h3>文件夹</h3><span>${folders.length}</span></div>
      ${visibleFolders.map(folder => {
        const open = Boolean(query) || openFolders.has(folder.id);
        return `<div class="folder-node">
          <div class="folder-row">
            <button type="button" class="folder-toggle" data-action="toggle-folder" data-id="${e(folder.id)}" aria-expanded="${open}">
              <span class="folder-chevron">${icon("arrow")}</span>${icon("folder")}
              <strong>${e(folder.name)}</strong><span class="folder-count">${folder.items.length}</span>
            </button>
            <button type="button" class="folder-remove" data-action="delete-folder" data-id="${e(folder.id)}" aria-label="删除文件夹 ${e(folder.name)}" title="删除文件夹">${icon("close")}</button>
          </div>
          <div class="folder-children" ${open ? "" : "hidden"}>${archiveRows(folder.items, active)}</div>
        </div>`;
      }).join("") || '<p class="tree-empty">新建文件夹后，可以把档案收进这里。</p>'}
    </section>
    <section class="tree-section unfiled-section"><div class="tree-heading"><h3>未归档</h3><span>${unfiled.length}</span></div>${archiveRows(unfiled, active)}</section>`;
  const detail = $("#archive-detail");
  if (!active) {
    detail.innerHTML = `<div class="panel-empty archive-empty">${tile("layers")}<h2>${query ? "未找到档案" : "还没有考点档案"}</h2><p>${query ? "试试其他课程名称或资料名称。" : "整理资料或载入线性代数示例，就可以在这里查看考点。"} </p></div>`;
    return;
  }
  const related = papers.filter(paper => paper.studyId === active.id && !paper.deleted);
  detail.innerHTML = `
    <div class="archive-detail-head">
      <div>
        <div class="tags"><span class="tag">${active.mode === "sample" ? "示例资料" : active.mode === "ai" ? "DeepSeek 整理" : "课程资料"}</span><span class="tag">${active.points.length} 个考点</span></div>
        <h2>${e(active.course)}</h2>
        <p>${e(active.material)}</p>
      </div>
      <div class="archive-actions">
        <button class="button small plain" data-action="use-archive" data-id="${e(active.id)}">${icon("sliders")} 使用这份档案</button>
        <button class="button small plain danger" data-action="delete-archive" data-id="${e(active.id)}">删除档案</button>
      </div>
    </div>
    <div class="knowledge-tools archive-tools">
      <input class="answer-input" id="search-archive-points" type="search" placeholder="搜索考点、资料名或原文" aria-label="搜索当前档案的考点" value="${e(archivePointQuery)}">
      <div class="outline-actions"><button class="button small plain" data-action="expand-knowledge">展开全部</button><button class="button small plain" data-action="collapse-knowledge">收起全部</button><span id="archive-point-count"></span></div>
    </div>
    <form id="copy-points-form" data-id="${e(active.id)}">
      <div id="archive-point-view"></div>
      <div class="outline-actions save-points-actions">
        <label for="points-destination">保存所选考点到</label>
        <select id="points-destination" class="choice-select" name="destination">${folderOptions(active.folderId || "")}</select>
        <button class="button small plain" type="submit">另存所选考点</button>
      </div>
    </form>
    <div class="archive-related">
      <div class="section-head"><h3>关联试卷</h3><span class="tag">${related.length} 份</span></div>
      ${related.length ? `<ul>${related.map(paper => `<li>
        ${paper.hasContent || paper.id === latest?.id ? `<button class="text-action" data-action="open-history-paper" data-id="${e(paper.id)}">${e(paper.title)}</button>` : `<span>${e(paper.title)}</span>`}
        <small>${paper.questionCount} 题${paper.createdAt ? " · " + shortDate.format(paper.createdAt) : ""}</small>
      </li>`).join("")}</ul>` : '<p>使用这份档案生成的试卷会记录在这里。</p>'}
    </div>`;
  renderArchivePoints();
}

function renderArchivePoints() {
  const panel = $("#archive-point-view");
  const active = archives.find(item => item.id === archiveId);
  if (!panel || !active) return;
  const groups = groupedKnowledge(active.points, archivePointQuery);
  $("#archive-point-count").textContent = groups.reduce((count, group) => count + group.points.length, 0) + " 个结果 · 已勾选 " + archivePointSelection.size;
  panel.innerHTML = `<div class="knowledge-browser archive-knowledge">${groups.map((group, index) => `
    <details class="knowledge-group" data-knowledge-group ${index === 0 || archivePointQuery ? "open" : ""}>
      <summary><strong>${e(group.inOutline ? "考纲 · " + group.name : group.name)}</strong><span class="tag">${group.points.length} 个考点</span></summary>
      <ul class="point-detail-list">${group.points.map(point => `<li class="archive-point-item">
        <input class="archive-point-checkbox" type="checkbox" name="archive-point" value="${e(point.id)}" aria-label="勾选 ${e(point.title)}" ${archivePointSelection.has(point.id) ? "checked" : ""}>
        <details data-knowledge-point ${archivePointQuery ? "open" : ""}>
          <summary><strong>${e(point.title)}</strong><small>${e(point.locator)}</small></summary>
          <p>${e(point.summary)}</p>
          ${point.excerpt ? `<blockquote>${e(point.excerpt)}</blockquote>` : ""}
        </details>
      </li>`).join("")}</ul>
    </details>`).join("") || '<p class="inline-empty">没有找到匹配的考点。</p>'}</div>`;
}

function toggleArchiveFolder(button) {
  const id = button.dataset.id;
  if (openFolders.has(id)) openFolders.delete(id);
  else openFolders.add(id);
  write("open-folders", [...openFolders]);
  const isOpen = openFolders.has(id);
  button.setAttribute("aria-expanded", String(isOpen));
  const body = button.closest(".folder-node")?.querySelector(".folder-children");
  if (body) body.hidden = !isOpen;
}

function loadArchive(value) {
  const archived = archives.find(item => item.id === value);
  if (!archived) return;
  study = archived;
  selected = new Set(archived.points.map(point => point.id));
  studyQuery = "";
  config.counts = { ...defaults.counts };
  if (study.mode !== "sample" && !usesAI()) clampLocalCounts();
  cancelAnalysis();
  material = { tab: "archive", course: study.course, text: "", outline: "", files: [], sample: study.mode === "sample" };
  clearFeedback();
  location.hash = "compose";
}

function historyPage() {
  view.innerHTML = pageIntro("试卷档案", "查找以前生成的试卷、错题重做卷和模拟考试结果。",
    '<a class="button primary" href="#compose">' + icon("plus") + " 去组卷</a>") + `
    <section class="card history-card" aria-label="试卷历史">
      <div class="section-head"><h2>试卷历史</h2><span class="tag" id="history-count"></span></div>
      <div class="toolbar history-toolbar">
        <label class="archive-search">${icon("search")}<input class="search" type="search" aria-label="搜索试卷" id="search-history" placeholder="搜索试卷名称或课程" value="${e(historySearch)}"></label>
        <select class="choice-select" id="history-filter" aria-label="筛选试卷类型">
          <option value="all">全部类型</option><option value="review" ${historyFilter === "review" ? "selected" : ""}>错题重做</option>
          <option value="exam" ${historyFilter === "exam" ? "selected" : ""}>模拟考试</option>
        </select>
      </div>
      <div id="history-list"></div>
    </section>`;
  renderHistory();
}

function historyStatus(record) {
  if (record.examStatus === "running") return "考试进行中";
  if (record.examStatus === "submitted") return "已交卷";
  if (record.source === "review") return "错题重做";
  return record.source === "ai" ? "AI 组卷" : "练习卷";
}

function renderHistory() {
  const list = $("#history-list");
  if (!list) return;
  const query = historySearch.trim().toLowerCase();
  const visible = papers.filter(paper => !paper.deleted &&
    (historyFilter === "all" || (historyFilter === "review" && paper.source === "review") || (historyFilter === "exam" && paper.examStatus)) &&
    (!query || [paper.title, paper.course].some(value => String(value || "").toLowerCase().includes(query))));
  $("#history-count").textContent = visible.length + " 份";
  if (!visible.length) {
    list.innerHTML = `<div class="panel-empty archive-empty">${tile("file")}<h3>${query || historyFilter !== "all" ? "没有匹配的试卷" : "还没有保存的试卷"}</h3><p>生成试卷或从错题组卷后，会自动保存到这里。</p></div>`;
    return;
  }
  const matched = visible.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const groups = new Map();
  for (const record of matched) {
    const id = record.folderId;
    const folder = folders.find(item => item.id === id);
    const name = folder?.name || "未归档";
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(record);
  }
  list.innerHTML = [...groups].map(([name, entries]) => `
    <details class="history-group" open>
      <summary>${icon("folder")}<strong>${e(name)}</strong><span class="tag">${entries.length} 份</span></summary>
      ${entries.map(record => {
        const full = record.hasContent || inMemoryPapers.has(record.id);
        const date = record.createdAt ? displayDate.format(record.createdAt) : "日期未知";
        return `<article class="history-row">
          ${tile("file")}
          <div class="history-row-title"><strong>${e(record.title)}</strong><small>${e(record.course)} · ${date} · ${record.questionCount} 题${record.totalPoints !== undefined ? " · " + e(record.totalPoints) + " 分" : ""}</small>
            <span class="tag">${full ? historyStatus(record) : "旧版记录 · 题目未保存"}</span></div>
          <div class="archive-actions">
            ${full ? `<button class="button small plain" data-action="open-history-paper" data-id="${e(record.id)}">${record.examStatus === "running" ? "继续考试" : "打开试卷"}</button>` : ""}
            <select class="choice-select archive-move" data-move-paper="${e(record.id)}" aria-label="${e(record.title)}归档到" ${folders.length ? "" : "disabled"}>
              <option value="-" selected disabled>归档到</option>${folderOptions(null)}
            </select>
            <button class="button small plain danger" data-action="delete-history-paper" data-id="${e(record.id)}">删除</button>
          </div>
        </article>`;
      }).join("")}
    </details>`).join("");
}

function moveHistoryPaper(id, folderId) {
  const record = papers.find(item => item.id === id);
  if (!record || folderId && !folders.some(folder => folder.id === folderId)) return;
  const known = inMemoryPapers.get(id);
  if (known) known.folderId = folderId;
  papers = upsert("papers", papers, { ...record, folderId });
  renderHistory();
}

async function openHistoryPaper(id) {
  const saved = papers.find(item => item.id === id && !item.deleted);
  if (!saved) return;
  const page = visibleView;
  let paper = inMemoryPapers.get(id);
  try {
    paper ||= await retrievePaper(id);
  } catch {
    if (!paper) notify("无法读取这个浏览器中的试卷正文。");
    return;
  }
  if (!paper) { notify("这条旧版记录只有标题和题数。"); return; }
  if (visibleView !== page) return;
  paper.folderId = saved.folderId || "";
  inMemoryPapers.set(id, paper);
  if (examRunning(paper)) {
    currentExamPaper = paper;
    write("active-exam", paper.id);
  }
  openPaper(paper);
}

async function deleteHistoryPaper(id) {
  const record = papers.find(item => item.id === id && !item.deleted);
  if (!record) return;
  if (record.id === currentExamPaper?.id && examRunning(currentExamPaper)) {
    notify("这场考试正在计时，交卷后可以删除。");
    return;
  }
  if (!window.confirm("从试卷档案删除「" + record.title + "」？已收录的错题和学习统计会保留。")) return;
  try {
    await pendingPaperSaves.get(id);
    if (record.hasContent) await removePaper(id);
  } catch {
    notify("试卷未能删除，请重试。");
    return;
  }
  inMemoryPapers.delete(id);
  papers = upsert("papers", papers, { ...record, deleted: true });
  if (latest?.id === id) {
    latest = null;
    write("latest", null);
  }
  renderHistory();
  notify("已删除试卷。");
}

function registerPaper(paper, { makeLatest = true } = {}) {
  if (makeLatest) latest = paper;
  const existing = papers.find(record => record.id === paper.id);
  if (!existing) {
    const folderId = paper.folderId || archives.find(archive => archive.id === paper.studyId)?.folderId || "";
    paper.folderId = folderId;
    papers = upsert("papers", papers, { ...paperRecord(paper), hasContent: false, totalPoints: paperTotals(paper).points });
  }
  persistPaper(paper);
  if (visibleView === "history") renderHistory();
}

function restoreActiveExam() {
  const id = read("active-exam", "");
  if (!id || currentExamPaper) return;
  retrievePaper(id).then(paper => {
    if (examRunning(paper) && !currentExamPaper) {
      currentExamPaper = paper;
      inMemoryPapers.set(id, paper);
      tickExam();
    }
  }).catch(() => {});
}

function metric(iconName, title, value, suffix, description) {
  return `<article class="card metric">
    <div class="metric-label">${tile(iconName)}<h2>${title}</h2></div>
    <div class="metric-value">${value}<span>${suffix}</span></div>
    <p>${description}</p>
  </article>`;
}

function analyticsPage() {
  const analysis = summarize({ archives, papers, mistakes }, reportRange);
  const { days, events } = analysis;
  const activeDays = days.filter(day => day.count).length;
  if (!days.some(day => day.key === reportDay)) reportDay = days.findLast(day => day.count)?.key || days.at(-1).key;
  const focus = days.find(day => day.key === reportDay);
  const leftPad = (days[0].date.getDay() + 6) % 7;
  const rates = types.flatMap(type => {
    const stats = analysis.byType.get(type.id);
    return stats ? [{ label: type.short, ...stats, percent: Math.round(stats.correct * 100 / stats.count) }] : [];
  });
  const percentage = (correct, total) => total ? Math.round(correct / total * 100) : "—";
  view.innerHTML = pageIntro("学习分析", "统计此浏览器内的组卷、作答和错题复习记录。", `
    <div class="switcher report-range" aria-label="统计时间范围">
      <button data-action="report-range" data-days="7" aria-pressed="${reportRange === 7}">近 7 天</button>
      <button data-action="report-range" data-days="30" aria-pressed="${reportRange === 30}">近 30 天</button>
    </div>`) + `
    <section class="metric-grid" aria-label="学习汇总">
      ${metric("layers", "整理档案", analysis.archiveCount, "份", "已整理的课程资料")}
      ${metric("file", "生成试卷", analysis.paperCount, "份", "从考点档案生成")}
      ${metric("target", "客观题正确率", percentage(analysis.correct, analysis.checked), analysis.checked ? "%" : "", analysis.checked ? "答对 " + analysis.correct + " / " + analysis.checked + " 题" : "完成一次客观题检查后计算")}
      ${metric("check", "错题掌握率", percentage(analysis.mastered, analysis.collected), analysis.collected ? "%" : "", analysis.collected ? "已掌握 " + analysis.mastered + " / " + analysis.collected + " 题" : "收录并复习错题后计算")}
    </section>
    <div class="analytics-grid">
      <section class="card activity-card" aria-labelledby="activity-title">
        <div class="section-head"><h2 id="activity-title">学习活动</h2><span class="tag">${activeDays} 个活跃日</span></div>
        <p class="section-caption">按天查看整理、组卷和检查作答的次数。</p>
        <div class="heatmap" aria-label="学习活动热力图">
          ${["一","二","三","四","五","六","日"].map(day => '<span class="heat-week">周' + day + '</span>').join("")}
          ${Array.from({ length: leftPad }, () => '<span aria-hidden="true"></span>').join("")}
          ${days.map(day => `<button class="heat-cell" data-action="report-day" data-day="${day.key}" data-intensity="${Math.min(day.count, 4)}"
            aria-label="${shortDate.format(day.date)}，${day.count} 次活动" aria-pressed="${day.key === reportDay}">${day.date.getDate()}</button>`).join("")}
        </div>
        <div class="heat-footer"><p id="heat-selection" aria-live="polite">${shortDate.format(focus.date)} · ${focus.count} 次活动</p><div class="heat-legend" aria-label="颜色由浅到深表示活动次数由少到多">少 <i></i><i></i><i></i><i></i> 多</div></div>
      </section>
      <section class="card breakdown-card" aria-labelledby="breakdown-title">
        <div class="section-head"><h2 id="breakdown-title">题型表现</h2></div>
        <p class="section-caption">每道题按所选时段内最后一次检查计。</p>
        ${rates.length ? `<div class="rate-list">${rates.map(rate => `
          <div class="rate"><div><strong>${rate.label}</strong><span>${rate.correct} / ${rate.count} 题 · ${rate.percent}%</span></div>
            <progress max="100" value="${rate.percent}" aria-label="${rate.label}正确率"></progress>
          </div>`).join("")}</div>` : `<div class="panel-empty">${tile("target")}<p>检查选择题或判断题后，这里会显示各题型的正确率。</p></div>`}
      </section>
      <section class="card recent-card" aria-labelledby="recent-title">
        <div class="section-head"><h2 id="recent-title">近期记录</h2><a class="subtle-link" href="#notes">查看档案</a></div>
        ${events.length ? `<ul class="event-list">${events.slice(0, 8).map(event => `
          <li>${tile(event.action === "整理考点" ? "layers" : event.action === "生成试卷" ? "file" : "check")}
            <span><strong>${e(event.title)}</strong><small>${event.action}</small></span><time datetime="${new Date(event.time).toISOString()}">${shortDate.format(event.time)}</time>
          </li>`).join("")}</ul>` : '<p class="inline-empty">这个时段还没有学习记录。<a class="subtle-link" href="#compose">去组卷</a></p>'}
      </section>
    </div>`;
}

async function requestApi(path, { method = "POST", body, file, signal } = {}) {
  const headers = {};
  if (file) {
    headers["Content-Type"] = "application/octet-stream";
    headers["X-Document-Name"] = encodeURIComponent(file.name);
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  const session = pagesSession;
  if (pagesApiOrigin && session) headers.Authorization = "Bearer " + session;
  let response;
  try {
    response = await fetch(pagesApiOrigin + path, {
      method, signal, headers, cache: "no-store",
      credentials: pagesApiOrigin ? "omit" : "same-origin",
      ...(pagesApiOrigin ? { redirect: "error" } : {}),
      body: file ?? (body === undefined ? undefined : JSON.stringify(body)),
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("网络连接中断，请稍后重试。");
  }
  let data;
  try { data = await response.json(); } catch { throw new Error("站点暂时无法完成请求，请刷新后重试。"); }
  if (!response.ok) {
    if (pagesApiOrigin && session && session === pagesSession && response.status === 401) {
      pagesSession = "";
      applyConnection({ available: true, browserConnection: true });
    }
    const error = new Error(data.error || "请求失败，请稍后重试。");
    error.status = response.status;
    throw error;
  }
  return data;
}

function applyConnection(value) {
  connection = {
    ready: true,
    available: value.available === true,
    connected: value.connected === true,
    needsSignIn: value.needsSignIn === true,
    browserConnection: value.browserConnection === true,
  };
  $("#connection-label").textContent = connection.connected ? "DeepSeek 已连接" : connection.needsSignIn ? "登录后连接" : "配置 DeepSeek";
  $("#connection-mode").textContent = connection.connected ? "DeepSeek 已连接" : "本地体验";
  $(".mode").classList.toggle("connected", connection.connected);
  if (visibleView === "compose") {
    if (study && study.mode !== "sample" && !usesAI()) clampLocalCounts();
    updateAnalyze();
    updateCompose();
  }
  if (visibleView === "settings") settingsPage();
}

async function refreshConnection() {
  if (pagesPreview) {
    $("#connection-title").textContent = "使用说明";
    $("#connection-label").textContent = "GitHub Pages";
    $("#connection-mode").textContent = "本地体验";
    return;
  }
  try {
    const state = await requestApi("/api/connection", { method: "GET" });
    if (pagesApiOrigin && state.browserConnection !== true) throw new Error("后端连接模式不匹配");
    applyConnection(state);
  }
  catch { applyConnection({ available: false, connected: false }); }
}

function settingsPage() {
  if (pagesPreview) {
    view.innerHTML = pageIntro("使用说明", "云笺 GitHub Pages 体验版") + `
      <div class="settings-layout">
        <section class="card connection-guide" aria-label="体验版使用方法">
          ${renderHead("在浏览器中组卷", "用讲义文字或内置题库开始练习。", "book", "sky")}
          <ol>
            <li>在组卷工作台上传含正文的 DOCX、TXT 或 MD，也可以粘贴笔记。</li>
            <li>载入线代示例可以体验全部标准题型、模拟考试和解析。</li>
            <li>知识点、试卷和错题保存在当前浏览器。</li>
          </ol>
          <p>AI 出题、联网检索和 PDF、PPT 识别需要云笺后端。</p>
          <a class="subtle-link" href="https://yunjian-study-open.xiaobluuue.chatgpt.site/" target="_blank" rel="noopener noreferrer">打开云笺 AI 版</a>
        </section>
      </div>`;
    return;
  }
  const status = connectionBusy ? "正在验证…" : !connection.ready ? "正在检查…" : connection.connected ? "已连接" : connection.needsSignIn ? "访客" : "待连接";
  const disabled = connectionBusy || !connection.ready || !connection.available;
  const unavailableMessage = pagesApiOrigin ? "暂时无法连接云笺后端，请稍后重试。"
    : connection.browserConnection ? "本站尚未配置 DeepSeek 连接服务。" : "当前无法检查连接，请重新打开网站后再试。";
  const privacy = pagesApiOrigin ? "当前标签页连接有效期为 1 小时。刷新页面后可以重新连接。"
    : connection.browserConnection ? "连接加密后在当前浏览器最多保留 90 天。随时可断开或更换。" : "连接加密后绑定当前登录账号，在此浏览器最多保留 90 天。随时可断开或更换。";
  view.innerHTML = pageIntro("API 连接", "使用自己的 DeepSeek 账号整理考点、生成试卷和联网查找资料。") + `
    <div class="settings-layout">
      <section class="card connection-card" aria-label="DeepSeek 设置">
        <div class="connection-head">
          ${renderHead("DeepSeek", "模型与连接设置", "key")}
          <span class="tag ${connection.connected ? "ok" : ""}">${status}</span>
        </div>
        ${connection.needsSignIn ? `
        <p>访客可直接体验示例组卷、模拟考试和错题本。使用 AI 时，请先登录，再填入自己的 DeepSeek API Key。</p>
        <div class="connection-actions">
          <a class="button primary" href="/signin-with-chatgpt?return_to=%2F%3Fview%3Dsettings" target="_top">${icon("key")} 登录后连接 DeepSeek</a>
        </div>` : `
        <div class="model-field"><label class="label" for="deepseek-model">提炼与出题模型</label>
          <select id="deepseek-model" class="choice-select">${models.map(model => `<option value="${model.id}" ${model.id === activeModel ? "selected" : ""}>${model.label}</option>`).join("")}</select>
        </div>
        <form id="connection-form" class="connection-form">
          <label class="label" for="deepseek-key">${connection.connected ? "更换 API Key" : "DeepSeek API Key"}</label>
          <input class="answer-input" id="deepseek-key" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="245" required placeholder="粘贴从 DeepSeek 开放平台复制的密钥" ${disabled ? "disabled" : ""}>
          <div class="connection-actions">
            <button class="button primary" type="submit" ${disabled ? "disabled" : ""}>${icon("check")} ${connectionBusy ? "正在处理…" : "验证并连接"}</button>
            ${connection.connected ? `<button class="button plain" type="button" data-action="disconnect-api" ${connectionBusy ? "disabled" : ""}>断开连接</button>` : ""}
          </div>
          <p id="connection-feedback" class="source-feedback ${connectionError ? "error" : ""}" role="status">${e(connectionMessage || (connection.ready && !connection.available ? unavailableMessage : ""))}</p>
        </form>
        <p class="connection-privacy">${privacy}</p>`}
      </section>
      <section class="card connection-guide" aria-label="使用说明">
        ${renderHead("连接后怎么用", "继续使用现有组卷工作台。", "layers", "sky")}
        <ol>
          <li>导入课程资料，点击 <strong>AI 提炼考点</strong>。</li>
          <li>选好考点和题型，点击 <strong>AI 生成试卷</strong>。</li>
          <li>需要外部参考时，勾选 <strong>联网补充参考资料</strong>。</li>
        </ol>
        <p>提交给 AI 的资料会发送给 DeepSeek，相关调用计入你的 DeepSeek API 用量。</p>
        <a class="subtle-link" href="https://platform.deepseek.com/api_keys" target="_blank" rel="noopener noreferrer">DeepSeek 开放平台</a>
      </section>
    </div>`;
}

async function connectDeepSeek() {
  if (connectionBusy || !connection.available || connection.needsSignIn) return;
  const input = $("#deepseek-key");
  const key = input.value.trim();
  if (!key) return;
  input.value = "";
  connectionBusy = true;
  connectionMessage = "";
  connectionError = false;
  settingsPage();
  try {
    const result = await requestApi("/api/connection", { body: { key } });
    if (pagesApiOrigin) {
      if (typeof result.token !== "string" || !result.token) throw new Error("后端尚未启用 GitHub Pages 连接。");
      pagesSession = result.token;
    }
    connectionMessage = "已连接。可以回组卷工作台使用 DeepSeek。";
    applyConnection(result);
    notify("DeepSeek 已连接。");
  } catch (error) {
    connectionError = true;
    connectionMessage = error.message;
  } finally {
    connectionBusy = false;
    if (visibleView === "settings") settingsPage();
  }
}

async function disconnectDeepSeek() {
  if (connectionBusy) return;
  connectionBusy = true;
  connectionMessage = "";
  connectionError = false;
  settingsPage();
  try {
    const result = pagesApiOrigin ? { browserConnection: true, available: connection.available }
      : await requestApi("/api/connection", { method: "DELETE" });
    pagesSession = "";
    webEnabled = false;
    connectionMessage = "已断开。在组卷工作台仍可使用本地模式。";
    applyConnection(result);
  } catch (error) {
    connectionError = true;
    connectionMessage = error.message;
  } finally {
    connectionBusy = false;
    if (visibleView === "settings") settingsPage();
  }
}

function linkForSource(source, label) {
  if (!source) return "";
  try {
    const url = new URL(source.url);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return "";
    return `<a class="subtle-link" href="${e(url.href)}" target="_blank" rel="noopener noreferrer">${e(label || "[" + source.id + "]")}</a>`;
  } catch { return ""; }
}
function researchSourcesHtml(sources) {
  const rows = (sources || []).map(source => linkForSource(source, source.title)).filter(Boolean);
  return `<section class="paper-sources"><h4>联网参考资料</h4>${rows.length
    ? "<ol>" + rows.map(link => "<li>" + link + "</li>").join("") + "</ol>"
    : "<p>本次检索没有找到可用的参考资料。</p>"}</section>`;
}

function examRunning(paper) {
  return Boolean(paper?.exam?.startedAt && !paper.exam.submittedAt);
}

function timeLeft(paper) {
  const seconds = Math.max(0, Math.ceil((paper.exam.deadline - Date.now()) / 1000));
  return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
}

function answeredCount(paper) {
  return paper.questions.filter(question => hasAnswer(paper.responses[question.id])).length;
}

function examControls(paper) {
  return `<div class="exam-controls">
    <div class="exam-progress"><span>已答 <strong id="exam-answered">${answeredCount(paper)} / ${paper.questions.length}</strong></span>
      <span class="countdown" title="考试剩余时间" id="exam-clock">${timeLeft(paper)}</span>
      <button class="button small primary" data-action="submit-exam">交卷</button>
    </div>
    <div class="answer-sheet" aria-label="答题卡">
      ${paper.questions.map((question, index) => `<button type="button" class="answer-cell ${hasAnswer(paper.responses[question.id]) ? "answered" : ""}" data-action="jump-question" data-question-id="${e(question.id)}" aria-label="跳到第 ${index + 1} 题，${hasAnswer(paper.responses[question.id]) ? "已答" : "未答"}">${index + 1}</button>`).join("")}
    </div>
  </div>`;
}

function examResult(paper) {
  const score = paper.exam?.grade;
  if (!score) return "";
  const hasObjective = paper.questions.some(question => question.options.length);
  return `<div class="exam-result" role="status">
    <strong>${paper.exam.timedOut ? "时间到，已自动交卷" : "已交卷"}</strong>
    <span>已答 ${score.answered} / ${paper.questions.length} 题</span>
    <span>${hasObjective ? "客观题 " + score.score + " / " + score.objectiveTotal + " 分" : "本卷无客观题"}</span>
    ${score.toReview ? `<span>${score.toReview} 道主观题请对照答案自评</span>` : ""}
  </div>`;
}

function questionSourceHtml(question, paper) {
  const source = question.source;
  const links = (question.sources || []).map(id => linkForSource(paper.sources?.find(item => item.id === id))).filter(Boolean);
  if (!(source || question.locator || links.length)) return "";
  return `<div class="answer-citation">
    ${source ? `<p><strong>${source.role === "outline" ? "考纲依据" : "课程资料"}</strong>　${e(source.name)}${source.locator ? " · " + e(source.locator) : ""}</p>
      ${source.excerpt ? `<blockquote>${e(source.excerpt)}</blockquote>` : ""}` : question.locator ? `<p><strong>资料位置</strong>　${e(question.locator)}</p>` : ""}
    ${links.length ? `<p><strong>联网参考</strong>　${links.join(" ")} </p>` : ""}
  </div>`;
}

function replaceableTypes(paper) {
  if (connection.connected) return examTypes(paper.config);
  if (paper.source === "demo") return types;
  const archived = archives.find(entry => entry.id === paper.studyId);
  const points = archived?.points || [];
  return types.filter(type => localTypeLimit(type.id, points, points) > 0);
}

function questionEditor(question, paper) {
  const options = replaceableTypes(paper);
  if (!options.length) return "";
  const canAsk = connection.connected;
  const selectedType = options.some(type => type.id === question.type) ? question.type : options[0].id;
  return `<details class="question-editor" ${pendingQuestion === question.id ? "open" : ""}>
    <summary>重新生成这题</summary>
    <form class="question-revision" data-question-id="${e(question.id)}">
      <label class="label">题型
        <select name="type" class="choice-select" ${pendingQuestion ? "disabled" : ""}>
          ${options.map(type => `<option value="${e(type.id)}" ${selectedType === type.id ? "selected" : ""}>${e(type.short)}</option>`).join("")}
        </select>
      </label>
      ${canAsk ? `<label class="label">告诉 AI 想怎么改
        <textarea class="answer-input" name="instructions" maxlength="800" placeholder="例如：换成生活应用情境，降低计算难度。" ${pendingQuestion ? "disabled" : ""}></textarea>
      </label>` : ""}
      <button class="button small plain" type="submit" ${pendingQuestion ? "disabled" : ""}>${icon("sparkles")} ${pendingQuestion === question.id ? "生成中…" : canAsk ? "用 AI 改题" : "生成替换题"}</button>
      <p class="form-error" role="status" data-revision-error hidden></p>
    </form>
  </details>`;
}

function openPaper(paper, sample = false) {
  renderPaperState = { paper, tab: paper.exam?.submittedAt ? "answers" : "exam", sample };
  if (!paper.responses) paper.responses = {};
  if (examRunning(paper) && Date.now() >= paper.exam.deadline) finishExam(paper, true);
  renderExam();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

function renderExam() {
  const { paper, sample } = renderPaperState;
  const running = examRunning(paper);
  const completed = Boolean(paper.exam?.submittedAt);
  const reviewing = !running && renderPaperState.tab === "answers";
  const { count, points } = paperTotals(paper);
  let groupNumber = 0;
  const groups = examTypes(paper.config).filter(type => paper.questions.some(question => question.type === type.id));
  paperContent.innerHTML = `
    <div class="dialog-bar">
      <h2 id="dialog-title">${running ? "模拟考试中" : completed ? "模拟考试结果" : sample ? "样卷" : "试卷详情"}</h2>
      ${running ? "" : `<button class="button small" data-action="print">${icon("print")} 打印${reviewing ? "答案解析" : "试卷"}</button>`}
      <button class="icon-btn" data-action="close" type="button" aria-label="关闭试卷">${icon("close")}</button>
    </div>
    <div class="exam-body">
      ${running ? examControls(paper) : `<div class="exam-footer">
        <div class="filter" aria-label="试卷视图">
          <button class="button small" data-action="exam-tab" data-tab="exam" aria-pressed="${!reviewing}">试卷</button>
          <button class="button small" data-action="exam-tab" data-tab="answers" aria-pressed="${reviewing}">答案与解析</button>
        </div>
        <div class="exam-bar-actions">
          ${completed ? '<button class="button small" data-action="copy-paper">复制为编辑版</button>' :
            paper.source === "review" ? '<button class="button small" data-action="mark">批改重做</button>' :
            (!reviewing ? '<button class="button small" data-action="mark">检查客观题</button>' : "")}
          <button class="button small primary" data-action="start-exam" ${pendingQuestion ? "disabled" : ""}>${completed ? "再考一次" : "开始模拟考试"}</button>
          <span class="exam-notice" role="status">${e(completed && paper.source !== "review" ? "" : paper.report || "")}</span>
        </div>
      </div>${examResult(paper)}`}
      <div class="exam-paper">
        <h3>${e(paper.title)}${reviewing ? " · 答案与解析" : ""}</h3>
        <p class="exam-meta">${count} 题 · 满分 ${points} · ${e(paper.config.difficulty)} · ${paper.config.duration || 60} 分钟 · ${e(paper.source === "ai" ? models.find(item => item.id === paper.model)?.label || "DeepSeek 生成" : paper.source === "local" ? "资料练习" : paper.source === "review" ? "错题重做" : "示例题库")}</p>
        <p class="exam-identity">${reviewing ? "" : "姓名 __________　日期 __________"}</p>
        ${groups.map(type => {
          const questions = paper.questions.filter(question => question.type === type.id);
          const number = "一二三四五六七八九十"[groupNumber++];
          return '<section class="exam-group"><h4>' + number + '、' + e(type.label) + '（' + (questions.every(question => question.points === questions[0].points) ? '每题 ' + questions[0].points + ' 分' : '分值见题目') + '）</h4>' +
            questions.map(question => questionHtml(question, paper, reviewing, { running, completed })).join("") + '</section>';
        }).join("")}
        ${reviewing && paper.searched ? researchSourcesHtml(paper.sources) : ""}
      </div>
    </div>`;
}
function questionHtml(question, paper, reviewing, { running, completed }) {
  const ordinal = paper.questions.indexOf(question) + 1;
  const answer = paper.responses[question.id] || "";
  const saved = mistakes.some(item => item.key === mistakeKey(paper, question));
  const code = e(question.id);
  const multiple = question.type === "multi";
  const locked = completed ? " disabled" : "";
  const interactive = question.options.length
    ? '<div class="choices" role="group" aria-label="第 ' + ordinal + ' 题选项">' + question.options.map((option, index) => `
       <label class="choice"><input type="${multiple ? "checkbox" : "radio"}" name="${code}" value="${e(option)}" data-question="${code}" ${(multiple ? answer.includes(option) : answer === option) ? "checked" : ""}${locked}><span>${String.fromCharCode(65 + index)}. ${e(option)}</span></label>`).join("") + '</div>'
    : question.type !== "fill"
      ? `<textarea class="answer-input" data-question="${code}" maxlength="2000" aria-label="第 ${ordinal} 题作答" placeholder="写下作答过程"${locked}>${e(answer)}</textarea><div class="print-lines"><i></i><i></i><i></i></div>`
      : `<input class="answer-input" data-question="${code}" maxlength="200" aria-label="第 ${ordinal} 题答案" placeholder="填写答案" value="${e(answer)}"${locked}><div class="print-lines"><i></i></div>`;
  return `<div class="exam-question" id="question-${code}">
    <div class="question-text"><span class="question-no">${ordinal}.</span><span>${e(question.prompt)}</span>${!running && !completed && !reviewing && paper.source !== "review" ?
      `<label class="question-points question-score"><input type="number" data-question-score="${code}" min="0" max="100" step="0.01" aria-label="第 ${ordinal} 题的分值" value="${e(question.points)}"> 分</label>` :
      `<small class="question-points">${e(question.points)} 分</small>`}</div>
    ${reviewing
      ? `<div class="answer-box">${hasAnswer(answer) ? `<p><strong>我的作答</strong>　${e(displayAnswer(answer))}</p>` : ""}<p><strong>参考答案</strong>　${e(question.answer)}</p><p><strong>解题解析</strong>　${e(question.explanation)}</p>${questionSourceHtml(question, paper)}</div>
         ${question.reviewKey ? reviewActions(paper, question) : `<div class="mistake-actions"><button class="button small" data-question-id="${code}" data-action="save-mistake" ${saved ? "disabled" : ""}>${saved ? "已加入错题本" : "加入错题本"}</button></div>`}`
      : interactive}
    ${running || completed || paper.source === "review" ? "" : questionEditor(question, paper)}
  </div>`;
}

function updatePracticeRecord(paper, results) {
  if (!results.length) return;
  papers = read("papers", papers);
  if (!papers.some(item => item.id === paper.id && !item.deleted)) return;
  const known = papers.find(record => record.id === paper.id) || paperRecord(paper);
  papers = upsert("papers", papers, withCheck(known, results));
}

function recordCheck(paper, answered) {
  const results = answered.map(question => ({
    id: question.id, type: question.type, correct: compareAnswer(question, paper.responses[question.id]),
  }));
  updatePracticeRecord(paper, results);
  const missed = answered.filter(question => !compareAnswer(question, paper.responses[question.id]));
  const added = missed.filter(question => addMistake(paper, question)).length;
  if (missed.length) write("mistakes", mistakes);
  return added;
}

function beginExam(paper) {
  if (pendingQuestion || examRunning(paper)) return;
  if (examRunning(currentExamPaper) && currentExamPaper.id !== paper.id) {
    openPaper(currentExamPaper);
    notify("先继续或交卷这场进行中的模拟考试。");
    return;
  }
  if (answeredCount(paper) && !window.confirm("开始后会清空这份试卷的当前作答，进入限时模拟考试。继续吗？")) return;
  const time = Date.now();
  paper.responses = {};
  paper.report = "";
  paper.exam = { startedAt: time, deadline: time + (paper.config.duration || 60) * 60000 };
  currentExamPaper = paper;
  write("active-exam", paper.id);
  paper.createdAt ||= time;
  registerPaper(paper, { makeLatest: !latest || paper.id === latest.id });
  renderPaperState.sample = false;
  renderPaperState.tab = "exam";
  renderExam();
  $('[data-action="submit-exam"]', paperContent)?.focus();
}
function finishExam(paper, timedOut = false) {
  if (!examRunning(paper)) return;
  paper.exam.submittedAt = Date.now();
  paper.exam.timedOut = timedOut;
  paper.exam.grade = examScore(paper.questions, paper.responses);
  if (currentExamPaper?.id === paper.id) {
    currentExamPaper = null;
    write("active-exam", "");
  }
  if (paper.source === "review") {
    const outcome = commitReviewResults(paper);
    paper.report = outcome.mastered ? "已将 " + outcome.mastered + " 道题移到已掌握。" : "";
  } else {
    recordCheck(paper, paper.questions.filter(question => question.options.length && hasAnswer(paper.responses[question.id])));
  }
  persistPaper(paper);
  if (renderPaperState?.paper === paper) {
    renderPaperState.tab = "answers";
    if (dialog.open) renderExam();
  }
  if (timedOut) notify("模拟考试时间到，已自动交卷。");
}
function tickExam() {
  if (examRunning(currentExamPaper) && Date.now() >= currentExamPaper.exam.deadline) finishExam(currentExamPaper, true);
  if (dialog.open && examRunning(renderPaperState?.paper)) {
    const clock = $("#exam-clock", paperContent);
    if (clock) clock.textContent = timeLeft(renderPaperState.paper);
  }
}
function refreshAnswerCard(paper) {
  const count = $("#exam-answered", paperContent);
  if (!count) return;
  count.textContent = answeredCount(paper) + " / " + paper.questions.length;
  for (const button of paperContent.querySelectorAll(".answer-cell")) {
    const answered = hasAnswer(paper.responses[button.dataset.questionId]);
    button.classList.toggle("answered", answered);
    button.setAttribute("aria-label", "跳到第 " + button.textContent + " 题，" + (answered ? "已答" : "未答"));
  }
}

function copyPaper(paper) {
  const copy = structuredClone(paper);
  copy.id = crypto.randomUUID();
  copy.createdAt = Date.now();
  copy.title += " · 编辑版";
  copy.responses = {};
  delete copy.exam;
  delete copy.report;
  registerPaper(copy);
  openPaper(copy);
}

function reviseLocally(paper, previous, type) {
  const archive = archives.find(item => item.id === paper.studyId);
  const point = (archive?.points || sampleStudy.points).find(item => item.title === previous.topic);
  if (!point) throw new Error("当前资料中的原考点不可用。连接 DeepSeek 可按题目内容重新生成。");
  const single = cleanConfig({ ...paper.config, counts: { [type]: 1 } });
  if (paper.source === "demo") {
    const seed = Math.floor(Math.random() * 97) + 1;
    for (let attempt = 0; attempt < 4; attempt++) {
      const question = makeDemo(single, [point], seed + attempt).questions[0];
      if (!paper.questions.some(item => item.prompt === question.prompt)) return question;
    }
    throw new Error("样卷题库暂无不同的题目变式，可换题型再试。");
  }
  const variations = [1, 0, 3].map(seed => makeLocalPaper(single, archive, [point], seed).questions[0]);
  const next = variations.find(candidate => !paper.questions.some(question => question.prompt === candidate.prompt));
  if (next) return next;
  throw new Error("本地题库暂无不同的变式，可换题型或连接 DeepSeek 后重试。");
}

paperContent.addEventListener("submit", async event => {
  const form = event.target.closest(".question-revision");
  if (!form) return;
  event.preventDefault();
  if (pendingQuestion || !renderPaperState) return;
  const current = renderPaperState;
  const { paper } = current;
  if (paper.exam) return;
  const index = paper.questions.findIndex(question => question.id === form.dataset.questionId);
  if (index < 0) return;
  const previous = paper.questions[index];
  const fields = new FormData(form);
  const type = String(fields.get("type") || "");
  const instruction = String(fields.get("instructions") || "");
  pendingQuestion = previous.id;
  const button = $('button[type="submit"]', form);
  button.textContent = "正在生成…";
  button.disabled = true;
  try {
    let question;
    if (connection.connected) {
      ({ question } = await requestApi("/api/questions/regenerate", { body: {
        course: courseName(paper), model: activeModel, type, request: instruction, previous: previous.prompt,
        others: paper.questions.filter(item => item.id !== previous.id).map(item => item.prompt),
        custom: paper.config.custom, scores: paper.config.scores, difficulty: paper.config.difficulty, brief: paper.config.brief,
        outline: paper.outline, point: { title: previous.topic, summary: previous.note || previous.explanation, excerpt: previous.excerpt || previous.source?.excerpt, locator: previous.locator, source: previous.source },
      } }));
    } else {
      question = reviseLocally(paper, previous, type);
    }
    question.id = "q-" + crypto.randomUUID();
    if (question.type === previous.type) question.points = previous.points;
    paper.questions[index] = question;
    const order = new Map(examTypes(paper.config).map((item, rank) => [item.id, rank]));
    paper.questions.sort((a, b) => order.get(a.type) - order.get(b.type));
    paper.config.counts = Object.fromEntries(examTypes(paper.config).map(item => [item.id, paper.questions.filter(q => q.type === item.id).length]));
    delete paper.responses[previous.id];
    paper.report = "";
    persistPaper(paper);
    notify("已替换这道题，并更新了答案解析。");
    pendingQuestion = "";
    if (renderPaperState?.paper === paper && dialog.open) {
      renderExam();
      $("#question-" + question.id, paperContent)?.scrollIntoView({ block: "nearest" });
    }
  } catch (error) {
    const target = $("[data-revision-error]", form);
    target.textContent = error.message || "生成题目失败。";
    target.hidden = false;
    button.textContent = "重试生成";
    button.disabled = false;
  } finally {
    pendingQuestion = "";
  }
});

function mistakeKey(paper, question) {
  return paper.id + "-" + question.id;
}
function addMistake(paper, question) {
  const key = mistakeKey(paper, question);
  const response = displayAnswer(paper.responses[question.id] || "");
  const previous = mistakes.find(item => item.key === key);
  if (previous) {
    if (previous.mastered && response && response !== previous.response) previous.mastered = false;
    previous.response = response || previous.response;
    return false;
  }
  const type = examTypes(paper.config).find(item => item.id === question.type);
  const sourceLinks = (question.sources || []).map(id => paper.sources?.find(item => item.id === id)).filter(Boolean);
  mistakes.unshift({ ...question, key, response, sourceLinks, typeLabel: type?.short, typeInstruction: type?.instruction,
    subject: courseName(paper), mastered: false, createdAt: Date.now() });
  return true;
}
function persistPaper(paper) {
  if (paper.id === latest?.id) write("latest", paper);
  const known = papers.find(item => item.id === paper.id && !item.deleted);
  if (!known) return;
  inMemoryPapers.set(paper.id, paper);
  const snapshot = structuredClone(paper);
  const next = Promise.resolve(pendingPaperSaves.get(paper.id)).catch(() => {}).then(() => storePaper(snapshot));
  pendingPaperSaves.set(paper.id, next);
  const examStatus = snapshot.exam?.submittedAt ? "submitted" : snapshot.exam?.startedAt ? "running" : "";
  next.then(() => {
    papers = read("papers", papers);
    const record = papers.find(item => item.id === snapshot.id && !item.deleted);
    if (!record) return;
    const totals = paperTotals(snapshot);
    if (!record.hasContent || record.examStatus !== examStatus || record.totalPoints !== totals.points) {
      papers = upsert("papers", papers, { ...record, hasContent: true, source: snapshot.source, examStatus, totalPoints: totals.points });
      if (visibleView === "history") renderHistory();
    }
  }).catch(() => {
    if (!storageWarningShown) {
      storageWarningShown = true;
      notify("浏览器的试卷存储不可用，本次试卷暂时保存在当前页面。");
    }
  }).finally(() => {
    if (pendingPaperSaves.get(paper.id) === next) pendingPaperSaves.delete(paper.id);
  });
}

paperContent.addEventListener("change", event => {
  const input = event.target;
  const id = input.dataset?.questionScore;
  const paper = renderPaperState?.paper;
  if (!id || !paper || paper.exam || paper.source === "review") return;
  const question = paper.questions.find(item => item.id === id);
  if (!question) return;
  if (!validPoints(input.valueAsNumber)) {
    input.value = question.points;
    notify("每题分值为 0 至 100 分，最多两位小数。");
    return;
  }
  if (question.points === input.valueAsNumber) return;
  question.points = input.valueAsNumber;
  persistPaper(paper);
  const y = dialog.scrollTop;
  renderExam();
  dialog.scrollTop = y;
  const next = [...paperContent.querySelectorAll("[data-question-score]")].find(field => field.dataset.questionScore === id);
  next?.focus({ preventScroll: true });
});

paperContent.addEventListener("input", event => {
  const input = event.target;
  if (!input.dataset.question || !renderPaperState) return;
  const { paper } = renderPaperState;
  if (paper.exam?.submittedAt) return;
  if (examRunning(paper) && Date.now() >= paper.exam.deadline) { finishExam(paper, true); return; }
  if (input.type === "checkbox") {
    const current = new Set(paper.responses[input.dataset.question] || []);
    if (input.checked) current.add(input.value);
    else current.delete(input.value);
    paper.responses[input.dataset.question] = [...current];
  } else {
    paper.responses[input.dataset.question] = input.value;
  }
  if (paper.report) {
    paper.report = "";
    $(".exam-notice", paperContent).textContent = "";
  }
  persistPaper(paper);
  if (examRunning(paper)) refreshAnswerCard(paper);
});

dialog.addEventListener("close", () => {
  if (!dialog.open) renderPaperState = null;
  if (visibleView === "compose") updateCompose();
  if (visibleView === "mistakes") mistakeList();
});

document.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const { action } = button.dataset;
  if (action === "source-tab" && material.tab !== button.dataset.tab) {
    material.tab = button.dataset.tab;
    renderSource();
  }
  if (action === "pick-file") $("#material-file").click();
  if (action === "pick-outline") $("#outline-file").click();
  if (action === "remove-file") {
    material.files = material.files.filter(file => file.id !== button.dataset.id);
    clearFeedback();
    invalidateStudy();
    renderSource();
    $('[data-action="pick-file"]')?.focus();
  }
  if (action === "add-type") addCustomType();
  if (action === "remove-type") removeCustomType(button.dataset.type);
  if (action === "load-demo") {
    cancelAnalysis();
    if (study && material.sample) { notify("线代示例已载入。"); return; }
    study = null;
    material = { tab: "text", course: sampleStudy.course, text: sampleText, outline: "", files: [], sample: true };
    config.counts = { ...defaults.counts };
    $("#course").value = material.course;
    analyze();
  }
  if (action === "analyze") analyze();
  if (study && (action === "select-visible-points" || action === "clear-points")) {
    if (action === "clear-points") selected.clear();
    else for (const group of groupedKnowledge(study.points, studyQuery)) for (const point of group.points) selected.add(point.id);
    if (selected.size && !usesAI() && study.mode !== "sample") clampLocalCounts();
    renderStudy();
    updateCompose();
  }
  if (action === "disconnect-api") disconnectDeepSeek();
  if (action === "step") {
    config.counts[button.dataset.type] = (config.counts[button.dataset.type] || 0) + Number(button.dataset.delta);
    $("#form-error").hidden = true;
    updateCompose();
  }
  if (action === "preview") {
    tickExam();
    const paper = examRunning(currentExamPaper) ? currentExamPaper : latest;
    openPaper(paper || makeDemo(defaults), !paper);
  }
  if (action === "start-review") startReviewPaper();
  if (action === "filter") {
    filter = button.dataset.filter;
    mistakeList();
  }
  if (action === "master" || action === "remove") {
    const item = mistakes.find(item => item.key === button.dataset.id);
    if (!item) return;
    if (action === "master") item.mastered = !item.mastered;
    else mistakes = mistakes.filter(candidate => candidate !== item);
    write("mistakes", mistakes);
    mistakeList();
    $('[data-action="filter"][aria-pressed="true"]')?.focus();
    notify(action === "remove" ? "已移除这道错题。" : item.mastered ? "已标为掌握。" : "已移回待复习。");
  }
  if (action === "show-archive") {
    if (archiveId !== button.dataset.id) { archivePointSelection.clear(); archivePointQuery = ""; }
    archiveId = button.dataset.id;
    renderArchives();
    for (const item of view.querySelectorAll("[data-action=show-archive]")) {
      if (item.dataset.id === archiveId) item.focus();
    }
  }
  if (action === "use-archive") loadArchive(button.dataset.id);
  if (action === "open-history-paper") openHistoryPaper(button.dataset.id);
  if (action === "delete-history-paper") deleteHistoryPaper(button.dataset.id);
  if (action === "delete-archive") deleteArchive(button.dataset.id);
  if (action === "delete-folder") deleteFolder(button.dataset.id);
  if (action === "toggle-folder") toggleArchiveFolder(button);
  if (action === "expand-knowledge" || action === "collapse-knowledge") {
    for (const item of view.querySelectorAll("[data-knowledge-group], [data-knowledge-point]")) item.open = action === "expand-knowledge";
  }
  if (action === "report-range") {
    reportRange = Number(button.dataset.days);
    reportDay = "";
    analyticsPage();
    $('[data-action="report-range"][aria-pressed="true"]').focus();
  }
  if (action === "report-day") {
    reportDay = button.dataset.day;
    for (const cell of view.querySelectorAll('[data-action="report-day"]')) {
      cell.setAttribute("aria-pressed", String(cell === button));
    }
    $("#heat-selection").textContent = button.getAttribute("aria-label").replace("，", " · ");
  }
  if (!renderPaperState) return;
  const { paper } = renderPaperState;
  if (action === "close") dialog.close();
  if (action === "print" && !examRunning(paper)) window.print();
  if (action === "start-exam") beginExam(paper);
  if (action === "submit-exam" && examRunning(paper)) {
    const remaining = paper.questions.length - answeredCount(paper);
    if (window.confirm(remaining ? "还有 " + remaining + " 题未答，确定交卷吗？" : "确认交卷并查看解析？")) finishExam(paper);
  }
  if (action === "jump-question") {
    document.getElementById("question-" + button.dataset.questionId)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  if (action === "copy-paper" && paper.exam?.submittedAt) copyPaper(paper);
  if (action === "exam-tab" && !examRunning(paper)) {
    renderPaperState.tab = button.dataset.tab;
    renderExam();
    $('[data-action="exam-tab"][aria-pressed="true"]', dialog)?.focus();
  }
  if (action === "save-mistake") {
    const question = paper.questions.find(item => item.id === button.dataset.questionId);
    if (!question) return;
    addMistake(paper, question);
    write("mistakes", mistakes);
    button.disabled = true;
    button.textContent = "已加入错题本";
    notify("已加入错题本。");
  }
  if (action === "review-correct" || action === "review-again") {
    const question = paper.questions.find(item => item.id === button.dataset.questionId && item.reviewKey);
    if (question && !question.options.length) selfAssessReview(paper, question, action === "review-correct");
  }
  if (action === "mark" && !paper.exam) {
    if (paper.source === "review") { reviewCheck(paper); return; }
    const objective = paper.questions.filter(question => question.options.length);
    const answered = objective.filter(question => paper.responses[question.id]?.length);
    const incorrect = answered.filter(question => !compareAnswer(question, paper.responses[question.id]));
    if (!objective.length) { notify("本卷请对照答案与解析自评。"); return; }
    if (!answered.length) { notify("请先完成至少一道选择题或判断题。"); return; }
    const added = recordCheck(paper, answered);
    paper.report = "客观题答对 " + (answered.length - incorrect.length) + "/" + answered.length +
      (answered.length < objective.length ? "，未答 " + (objective.length - answered.length) + " 道" : "") +
      (added ? " · 收录 " + added + " 道错题" : "");
    persistPaper(paper);
    $(".exam-notice", paperContent).textContent = paper.report;
  }
});


document.querySelectorAll("[data-icon]").forEach(node => { if (node.dataset.icon) node.innerHTML = icon(node.dataset.icon); });
window.addEventListener("hashchange", showView);
showView();
refreshConnection();
if (latest) registerPaper(latest);
restoreActiveExam();
tickExam();
setInterval(tickExam, 1000);
