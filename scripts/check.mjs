import assert from "node:assert/strict";
import { cleanConfig, cleanCustom, examScore, compareAnswer, defaults, makeReviewPaper, reviewCorrectness, paperTotals, difficulties, localStudy, localTypeLimit, makeDemo, makeLocalPaper, sampleStudy, totals, types } from "../public/bank.js";
import { readMaterial } from "../public/documents.js";
import { groupedKnowledge, knowledgeBatches, mergeKnowledge } from "../public/knowledge.js";
import { legacyTime, paperRecord, summarize, withCheck } from "../public/records.js";
import { handle } from "../worker/index.js";
import site from "../dist/server/index.js";

assert.deepEqual(totals(defaults.counts), { count: 12, points: 60 });
assert.deepEqual(totals({ choice: 6, fill: 4, judge: 0, written: 2 }), { count: 12, points: 60 });
assert.throws(() => cleanConfig({ ...defaults, duration: 0 }));
assert.throws(() => cleanConfig({ ...defaults, counts: { ...defaults.counts, choice: 9 } }));

for (const difficulty of difficulties) {
  const selected = [sampleStudy.points[1], sampleStudy.points[3]];
  const config = cleanConfig({ ...defaults, difficulty });
  const paper = makeDemo(config, selected, 9);
  assert.equal(paper.questions.length, 12);
  for (const question of paper.questions) {
    assert.ok(selected.some(point => question.topic === point.title));
    assert.equal(question.points, types.find(type => type.id === question.type).points);
    if (question.type === "multi") {
      const answers = question.answer.split("\n").reverse();
      assert.ok(answers.every(answer => question.options.includes(answer)));
      assert.ok(compareAnswer(question, answers));
      assert.equal(compareAnswer(question, [answers[0]]), false);
    } else if (question.options.length) assert.ok(question.options.includes(question.answer));
  }
}
const lecture = "# 医学统计学\n\n## 抽样\n\n样本均值可以作为总体均值的估计量。\n\n## 区间估计\n置信水平反映区间估计方法的覆盖频率。\n\n## 假设检验\n检验步骤包括建立假设、选择统计量和作出决策。\n\n## 相关分析\n相关系数衡量两个变量之间线性联系的方向与程度。";
const study = localStudy("统计学", "讲义", lecture);
assert.deepEqual(study.points.map(p => p.title), ["抽样", "区间估计", "假设检验", "相关分析"]);
assert.equal(localTypeLimit("calculation", study.points, study.points), 0);
const sub = [study.points[0], study.points[1]];
const local = makeLocalPaper(cleanConfig({
  ...defaults, counts: { choice: 2, multi: 0, fill: 2, judge: 2, written: 2, calculation: 0 },
}), study, sub);
assert.equal(local.questions.length, 8);
for (const question of local.questions) {
  assert.ok(sub.some(point => question.topic === point.title));
  if (question.options.length) assert.ok(question.options.includes(question.answer));
}
assert.equal(localStudy("统计学", "笔记", "样本均值估计总体均值。").points.length, 1);

const document = await readMaterial(new File([lecture], "notes.md"));
assert.equal(document.text, lecture);
await assert.rejects(() => readMaterial(new File([""], "blank.txt")));
await assert.rejects(() => readMaterial(new File(["invalid"], "broken.docx")));
await assert.rejects(() => readMaterial(new File(["invalid"], "file.pdf")));

const now = new Date(2026, 11, 7, 18, 0).getTime();
const yesterday = new Date(2026, 11, 6, 18, 0).getTime();
const weekAgo = new Date(2026, 10, 28, 18, 0).getTime();
assert.equal(legacyTime("old-document"), 0);
assert.equal(legacyTime("local-paper-" + weekAgo.toString(36)), weekAgo);
const record = paperRecord({ ...local, createdAt: yesterday, studyId: "session-1" });
const firstCheck = withCheck(record, [{ id: "q1", type: "choice", correct: false }], yesterday);
const secondCheck = withCheck(firstCheck, [{ id: "q1", type: "choice", correct: true }], now);
const thirdCheck = withCheck(secondCheck, [{ id: "q2", type: "choice", correct: false }], now + 60000);
assert.equal(thirdCheck.checks.length, 2);
assert.equal(thirdCheck.checks.at(-1).results.length, 2);
const summary = summarize({
  archives: [{ course: "数学", createdAt: now }, { course: "数学", createdAt: weekAgo }],
  papers: [thirdCheck], mistakes: [{ createdAt: now, mastered: true }, { createdAt: yesterday, mastered: false }],
}, 7, now + 60000);
assert.deepEqual([summary.archiveCount, summary.paperCount, summary.checked, summary.correct, summary.mastered, summary.collected], [1, 1, 2, 1, 1, 2]);
assert.deepEqual(summary.byType.get("choice"), { count: 2, correct: 1 });
assert.equal(summary.days.length, 7);
assert.equal(summary.days.at(-1).count, 2);
assert.equal(summary.events.length, 4);

const priced = cleanConfig({ ...defaults, counts: { choice: 2, fill: 1 }, scores: { choice: 0.15, fill: 3.7 } });
assert.deepEqual(totals(priced.counts, priced.custom, priced.scores), { count: 3, points: 4 });
assert.equal(paperTotals(makeDemo(priced)).points, 4);
assert.equal(paperTotals(makeLocalPaper(priced, study, sub)).points, 4);
assert.throws(() => cleanConfig({ ...priced, scores: { choice: 1.234 } }));
assert.equal(paperTotals(makeDemo(cleanConfig({ ...defaults, counts: { judge: 1 }, scores: { judge: 0 } }))).points, 0);
const review = makeReviewPaper([
  { ...local.questions[0], key: "original-choice", subject: "统计学" },
  { ...local.questions.find(question => question.type === "fill"), key: "original-fill", subject: "统计学" },
]);
assert.equal(review.questions[0].reviewKey, "original-choice");
assert.equal(reviewCorrectness(review.questions[0], review.questions[0].answer), true);
assert.equal(reviewCorrectness(review.questions[0], "选错"), false);
assert.equal(reviewCorrectness(review.questions[1], review.questions[1].answer), true);
assert.equal(reviewCorrectness(review.questions[1], "换一种说法"), null);
assert.equal(reviewCorrectness(review.questions[1], ""), null);
const batchInput = [{ name: "A.pdf", role: "material", sections: [{ locator: "第 2 页", text: "长".repeat(18000) }] },
  { name: "B.x", role: "outline", sections: [{ locator: "段落", text: "范围描述" }] }];
const batches = knowledgeBatches(batchInput);
assert.equal(batches.length, 3);
assert.equal(batches[0].sections[0].locator, "第 2 页");
const merged = mergeKnowledge(Array.from({ length: 20 }, (_, index) => ({ points: [
  { title: "第 " + index + " 个理解重点", excerpt: "不同条目 " + index, source: { name: index % 2 ? "A.pdf" : "B.x" } },
] })));
assert.equal(merged.length, 20);
assert.ok(merged.every((point, index) => point.id === "p" + (index + 1)));
assert.equal(groupedKnowledge(merged, "a.pdf")[0].points.length, 10);

const get = path => site.fetch(new Request("https://example.test" + path));
assert.equal((await get("/")).status, 200);
assert.match(await (await get("/")).text(), /大学课程组卷/);
assert.equal((await get("/study.webp")).headers.get("content-type"), "image/webp");
assert.equal((await get("/documents.js")).status, 200);
assert.equal((await get("/records.js")).status, 200);
assert.equal((await get("/paper-library.js")).status, 200);
assert.equal((await get("/knowledge.js")).status, 200);
assert.equal((await get("/api/status")).status, 404);
const guestConnection = await get("/api/connection");
assert.equal(guestConnection.status, 200);
assert.deepEqual(await guestConnection.json(), { connected: false, available: false, needsSignIn: true });
for (const path of ["/api/connection", "/api/papers"]) {
  assert.equal((await site.fetch(new Request("https://example.test" + path, { method: "POST" }))).status, 401);
}

const serviceSecret = "K".repeat(43);
const service = { YUNJIAN_CONNECTION_SECRET: serviceSecret };
const fakeKey = "sk-test-placeholder-only";
const origin = "https://example.test";
function api(path, { method = "GET", user = "example-user", body, cookie, from = origin } = {}) {
  const headers = { "oai-authenticated-user-id": user, Origin: from };
  if (cookie) headers.Cookie = cookie;
  if (body) headers["Content-Type"] = "application/json";
  return site.fetch(new Request(origin + path, { method, headers, body: body && JSON.stringify(body) }), service);
}
const analyzeBody = { course: "统计学", text: "样本均值可以作为总体均值的估计量。" };
const customExample = { id: "custom-abcdef01", label: "案例分析", points: 15, instruction: "用案例解释样本均值的应用。" };
assert.equal(cleanCustom([customExample])[0].points, 15);
assert.throws(() => cleanCustom([customExample, customExample]));
const customConfig = cleanConfig({ ...defaults, counts: { [customExample.id]: 1 }, custom: [customExample], brief: "侧重实际应用" });
assert.deepEqual(totals(customConfig.counts, customConfig.custom), { count: 1, points: 15 });
const initiallyAnswered = { [local.questions[0].id]: local.questions[0].answer };
const localScore = examScore(local.questions, initiallyAnswered);
assert.deepEqual([localScore.answered, localScore.correct, localScore.score, localScore.toReview], [1, 1, 4, 4]);
const apiConfig = { ...defaults, counts: { choice: 1, multi: 1, fill: 0, judge: 0, written: 0, calculation: 0 } };
const apiQuestions = [
  { type: "choice", pointId: "p1", prompt: "下列哪一项可以估计总体均值？", options: ["样本均值", "样本量", "标准差", "组数"], answer: "样本均值", explanation: "样本均值是常用的总体均值估计量。", sourceIds: ["s1", "fabricated"] },
  { type: "multi", pointId: "p1", prompt: "选出两项描述样本均值的表述。", options: ["属于统计量", "可用于估计总体均值", "总等于总体均值", "必须大于总体均值"], answer: ["属于统计量", "可用于估计总体均值"], explanation: "样本均值可以估计总体均值。", sourceIds: [] },
];
let searchCount = 0;
let invalidOutput = false;
let redirectModels = false;
let verificationCalls = 0;
let usedModel = "";
const previousFetch = globalThis.fetch;
try {
  globalThis.fetch = async (url, request) => {
    assert.equal(request.headers.Authorization, "Bearer " + fakeKey);
    assert.equal(request.redirect, "manual");
    if (url.endsWith("/models")) {
      verificationCalls++;
      if (redirectModels) return Response.redirect("https://unrelated.test/models", 302);
      return Response.json({ data: [{ id: "deepseek-flash" }] });
    }
    if (url.endsWith("/v1/tools/ocr")) {
      assert.equal(request.body.get("purpose"), "text_recognition");
      assert.equal(request.body.get("file").name, "课件.pptx");
      assert.ok(!Object.hasOwn(request.headers, "Content-Type"));
      return Response.json({ pages: [{ index: 2, text: "<｜ref｜>样本均值<｜/ref｜><｜box｜>[[1,2,3,4]]<｜/box｜>", finish_reason: "stop" }] });
    }
    if (url.endsWith("/v1/tools/search")) {
      searchCount++;
      const query = JSON.parse(request.body);
      assert.ok(query.query.includes("样本均值"));
      assert.equal(query.need_content, false);
      return Response.json({ results: [{ title: "课程参考", url: "https://example.edu/stat", snippet: "样本均值估计总体均值" }, { title: "非 HTTP", url: "javascript:alert(1)", snippet: "忽略" }] });
    }
    assert.ok(url.endsWith("/chat/completions"));
    const body = JSON.parse(request.body);
    assert.ok(["deepseek-flash", "deepseek-v4-pro"].includes(body.model));
    usedModel = body.model;
    assert.equal(body.response_format.type, "json_object");
    const input = JSON.parse(body.messages[1].content);
    const result = input.materials ? {
      summary: "常用的统计估计量",
      points: [
        { title: "样本均值", summary: "可用于估计总体均值。", excerpt: "样本均值可以作为总体均值的估计量。", sourceId: "m2" },
        { title: "不在资料中", summary: "舍弃", excerpt: "资料里没有这句话" },
      ],
    } : input.revision ? { questions: [{
      type: customExample.id, pointId: "p1", prompt: "给出一次估计均值的生活案例，并解释它的限制。", options: [],
      answer: "例如估算教室学生身高。", explanation: "样本的代表性影响估计。", sourceIds: [],
    }] } : { questions: invalidOutput ? apiQuestions.slice(0, 1) : apiQuestions };
    return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(result) } }] });
  };
  assert.deepEqual(await (await api("/api/connection")).json(), { connected: false, available: true });
  assert.equal((await api("/api/connection", { method: "POST", body: { key: fakeKey }, from: "https://unrelated.test" })).status, 403);
  assert.equal((await api("/api/connection", { method: "POST", body: { key: "short" } })).status, 400);
  redirectModels = true;
  const redirected = await api("/api/connection", { method: "POST", body: { key: fakeKey } });
  assert.equal(redirected.status, 502);
  assert.equal(redirected.headers.get("set-cookie"), null);
  assert.equal(verificationCalls, 1);
  redirectModels = false;
  const link = await api("/api/connection", { method: "POST", body: { key: fakeKey } });
  assert.equal(link.status, 200);
  assert.deepEqual(await link.json(), { connected: true, available: true });
  const header = link.headers.get("set-cookie");
  assert.ok(header.includes("HttpOnly") && header.includes("SameSite=Strict") && !header.includes(fakeKey));
  const cookie = header.split(";")[0];
  assert.equal((await (await api("/api/connection", { cookie, user: "other-user" })).json()).connected, false);
  assert.equal((await (await api("/api/connection", { cookie })).json()).connected, true);
  assert.equal((await api("/api/analyze", { method: "POST", body: analyzeBody })).status, 403);
  const analyzed = await api("/api/analyze", { method: "POST", body: analyzeBody, cookie });
  assert.equal(analyzed.status, 200);
  const { points } = await analyzed.json();
  assert.equal(points.length, 1);
  assert.equal(points[0].title, "样本均值");
  const multiInput = { course: "统计学", model: "deepseek-v4-pro", documents: [
    { name: "课程考纲.docx", role: "outline", sections: [{ locator: "第 1 段", text: "重点复习均值估计" }] },
    { name: "统计课件.pptx", role: "material", sections: [{ locator: "第 3 张幻灯片", text: analyzeBody.text }] },
  ] };
  const multi = await api("/api/analyze", { method: "POST", body: multiInput, cookie });
  assert.equal(multi.status, 200);
  assert.equal(usedModel, "deepseek-v4-pro");
  const multiPoints = (await multi.json()).points;
  assert.deepEqual(multiPoints[0].source, { name: "统计课件.pptx", role: "material", locator: "第 3 张幻灯片", excerpt: analyzeBody.text });
  const binary = await site.fetch(new Request(origin + "/api/ocr", {
    method: "POST", headers: { "oai-authenticated-user-id": "example-user", Origin: origin, Cookie: cookie, "Content-Type": "application/octet-stream", "X-Document-Name": encodeURIComponent("课件.pptx") },
    body: new Uint8Array([1, 2, 3]),
  }), service);
  assert.equal(binary.status, 200);
  assert.deepEqual((await binary.json()).sections, [{ locator: "第 3 张幻灯片", text: "样本均值" }]);
  const revised = await api("/api/questions/regenerate", { method: "POST", cookie, body: {
    course: "统计学", model: "deepseek-v4-pro", type: customExample.id, custom: [customExample], difficulty: "标准",
    previous: apiQuestions[0].prompt, request: "换案例题", point: multiPoints[0],
  } });
  assert.equal(revised.status, 200);
  const changed = (await revised.json()).question;
  assert.equal(changed.type, customExample.id);
  assert.equal(changed.points, 15);
  assert.equal(changed.source.name, "统计课件.pptx");
  const examInput = { course: "统计学", config: apiConfig, points: multiPoints, web: true };
  const exam = await api("/api/papers", { method: "POST", body: examInput, cookie });
  assert.equal(exam.status, 200);
  const { paper } = await exam.json();
  assert.equal(paper.questions.length, 2);
  assert.equal(paper.questions[0].source.locator, "第 3 张幻灯片");
  assert.equal(paper.questions[1].answer, "属于统计量\n可用于估计总体均值");
  assert.deepEqual(paper.questions[0].sources, ["s1"]);
  assert.deepEqual(paper.sources.map(source => source.url), ["https://example.edu/stat"]);
  assert.equal(searchCount, 1);
  invalidOutput = true;
  assert.equal((await api("/api/papers", { method: "POST", cookie, body: { ...examInput, web: false } })).status, 502);
  assert.equal(searchCount, 1);
  const removed = await api("/api/connection", { method: "DELETE", cookie });
  assert.equal((await removed.json()).connected, false);
  assert.match(removed.headers.get("set-cookie"), /Max-Age=0/);

  const browserApi = (path, options = {}) => handle(new Request(origin + path, options), service, null, { browserConnection: true });
  const browserStatus = await browserApi("/api/connection");
  assert.deepEqual(await browserStatus.json(), { connected: false, available: true, browserConnection: true });
  const browserKey = { method: "POST", body: JSON.stringify({ key: fakeKey }) };
  assert.equal((await browserApi("/api/connection", browserKey)).status, 403);
  assert.equal((await browserApi("/api/connection", { ...browserKey, headers: { Origin: "https://unrelated.test", "Content-Type": "application/json" } })).status, 403);
  const browserConnection = await browserApi("/api/connection", { ...browserKey, headers: { Origin: origin, "Content-Type": "application/json" } });
  assert.equal(browserConnection.status, 200);
  assert.deepEqual(await browserConnection.json(), { connected: true, available: true, browserConnection: true });
  const browserCookie = browserConnection.headers.get("set-cookie");
  assert.ok(browserCookie.includes("Secure") && browserCookie.includes("HttpOnly") && !browserCookie.includes(fakeKey));
  const browserAuth = { Cookie: browserCookie.split(";")[0] };
  assert.equal((await (await browserApi("/api/connection", { headers: browserAuth })).json()).connected, true);
  assert.equal((await (await browserApi("/api/connection", { headers: { Cookie: cookie } })).json()).connected, false);
  const browserAnalyze = { method: "POST", body: JSON.stringify(analyzeBody), headers: { Origin: origin, "Content-Type": "application/json" } };
  assert.equal((await browserApi("/api/analyze", browserAnalyze)).status, 403);
  assert.equal((await browserApi("/api/analyze", { ...browserAnalyze, headers: { ...browserAnalyze.headers, ...browserAuth } })).status, 200);
  const clearBrowser = await browserApi("/api/connection", { method: "DELETE", headers: { Origin: origin, ...browserAuth } });
  assert.match(clearBrowser.headers.get("set-cookie"), /Max-Age=0/);

  const pagesOrigin = "https://course-lab.github.io";
  const pagesApi = (path, { method = "GET", body, token, cookie, from = pagesOrigin, ...extra } = {}) => {
    const headers = { Origin: from, ...extra };
    if (body) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = "Bearer " + token;
    if (cookie) headers.Cookie = cookie;
    const request = new Request(origin + path, { method, headers, body: body && JSON.stringify(body) });
    return handle(request, service, null, { browserConnection: true, pagesOrigin });
  };
  const preflight = { method: "OPTIONS", "Access-Control-Request-Method": "POST" };
  const allowed = await pagesApi("/api/ocr", preflight);
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get("access-control-allow-origin"), pagesOrigin);
  assert.match(allowed.headers.get("access-control-allow-headers"), /Authorization.*X-Document-Name/);
  const blocked = await pagesApi("/api/ocr", { ...preflight, from: "https://unrelated.test" });
  assert.equal(blocked.status, 405);
  assert.equal(blocked.headers.get("access-control-allow-origin"), null);
  const pagesInfo = await pagesApi("/api/connection");
  assert.deepEqual(await pagesInfo.json(), { connected: false, available: true, browserConnection: true });
  const pagesLink = await pagesApi("/api/connection", { method: "POST", body: { key: fakeKey } });
  assert.equal(pagesLink.status, 200);
  assert.equal(pagesLink.headers.get("access-control-allow-origin"), pagesOrigin);
  assert.equal(pagesLink.headers.get("access-control-allow-credentials"), null);
  assert.equal(pagesLink.headers.get("set-cookie"), null);
  const linkData = await pagesLink.json();
  assert.equal(linkData.connected, true);
  assert.doesNotMatch(JSON.stringify(linkData), new RegExp(fakeKey));
  const analysis = { method: "POST", body: analyzeBody };
  assert.equal((await pagesApi("/api/analyze", analysis)).status, 401);
  assert.equal((await pagesApi("/api/analyze", { ...analysis, cookie: browserAuth.Cookie })).status, 401);
  assert.equal((await pagesApi("/api/analyze", { ...analysis, token: linkData.token })).status, 200);
  assert.equal((await pagesApi("/api/analyze", { ...analysis, token: linkData.token, from: "https://unrelated.test" })).status, 403);
  assert.equal((await pagesApi("/api/analyze", { ...analysis, token: linkData.token, from: origin })).status, 403);

  const hosted = { ...service, YUNJIAN_PAGES_ORIGIN: pagesOrigin };
  const hostedSettings = headers => site.fetch(new Request(origin + "/api/connection", { headers }), hosted);
  const hostedPages = await hostedSettings({ Origin: pagesOrigin, Authorization: "Bearer " + linkData.token });
  assert.equal(hostedPages.headers.get("access-control-allow-origin"), pagesOrigin);
  assert.deepEqual(await hostedPages.json(), { connected: true, available: true, browserConnection: true });
  assert.deepEqual(await (await hostedSettings({})).json(), { connected: false, available: true, needsSignIn: true });
  const hostedOther = await hostedSettings({ Origin: "https://unrelated.test", Authorization: "Bearer " + linkData.token });
  assert.equal(hostedOther.headers.get("access-control-allow-origin"), null);
  assert.equal((await hostedOther.json()).connected, false);
  const hostedPreflight = await site.fetch(new Request(origin + "/api/papers", {
    method: "OPTIONS", headers: { Origin: pagesOrigin, "Access-Control-Request-Method": "POST" },
  }), hosted);
  assert.equal(hostedPreflight.status, 204);
  assert.equal(hostedPreflight.headers.get("access-control-allow-origin"), pagesOrigin);
  const now = Date.now;
  try {
    Date.now = () => now() + (60 * 60 + 1) * 1000;
    assert.equal((await pagesApi("/api/analyze", { ...analysis, token: linkData.token })).status, 401);
  } finally {
    Date.now = now;
  }
} finally {
  globalThis.fetch = previousFetch;
}
console.log("通过知识点分批、自由分值、错题重做、模拟考试与 DeepSeek 接口检查。");
