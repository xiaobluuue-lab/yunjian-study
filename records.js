export function dayKey(date) {
  const local = new Date(date);
  return [local.getFullYear(), local.getMonth() + 1, local.getDate()]
    .map((part, index) => index ? String(part).padStart(2, "0") : part).join("-");
}

export function legacyTime(id) {
  const value = /^(?:local-paper-|local-|sample-|demo-)([a-z0-9]+)(?:-|$)/.exec(id || "")?.[1];
  const timestamp = value ? Number.parseInt(value, 36) : 0;
  return timestamp >= Date.UTC(2020, 0, 1) && timestamp <= Date.now() ? timestamp : 0;
}

export function paperRecord(paper) {
  return {
    id: paper.id, studyId: paper.studyId || null,
    createdAt: paper.createdAt || legacyTime(paper.id),
    title: paper.title, course: paper.config.course || paper.config.subject || "课程",
    questionCount: paper.questions.length, source: paper.source || "demo", folderId: paper.folderId || "",
    hasContent: false, checks: [],
  };
}

export function withCheck(record, results, time = Date.now()) {
  const day = dayKey(time);
  const existing = record.checks.find(check => dayKey(check.at) === day);
  const byQuestion = new Map((existing?.results || []).map(result => [result.id, result]));
  for (const result of results) byQuestion.set(result.id, result);
  const checks = record.checks.filter(check => dayKey(check.at) !== day);
  return { ...record, checks: [...checks, { at: time, results: [...byQuestion.values()] }] };
}

export function summarize({ archives, papers, mistakes }, range = 30, now = Date.now()) {
  const date = new Date(now);
  const days = Array.from({ length: range }, (_, index) => {
    const day = new Date(date.getFullYear(), date.getMonth(), date.getDate() - range + index + 1);
    return { key: dayKey(day), date: day, count: 0 };
  });
  const daysByKey = new Map(days.map(day => [day.key, day]));
  const contains = time => Boolean(time && daysByKey.has(dayKey(time)));
  const events = [];
  const signal = (time, title, action) => {
    if (!contains(time)) return;
    daysByKey.get(dayKey(time)).count++;
    events.push({ time, title, action });
  };

  for (const archive of archives) signal(archive.createdAt, archive.course, "整理考点");

  let checked = 0;
  let correct = 0;
  const byType = new Map();
  for (const paper of papers) {
    signal(paper.createdAt, paper.title, "生成试卷");
    const unique = new Map();
    const visible = paper.checks.filter(check => contains(check.at)).sort((a, b) => a.at - b.at);
    for (const check of visible) {
      signal(check.at, paper.title, "检查作答");
      for (const result of check.results) unique.set(result.id, result);
    }
    for (const result of unique.values()) {
      const counts = byType.get(result.type) || { count: 0, correct: 0 };
      counts.count++;
      counts.correct += Number(result.correct);
      byType.set(result.type, counts);
      checked++;
      correct += Number(result.correct);
    }
  }
  const visibleMistakes = mistakes.filter(item => contains(item.createdAt));
  const mastered = visibleMistakes.filter(item => item.mastered).length;
  return {
    archiveCount: archives.filter(archive => contains(archive.createdAt)).length,
    paperCount: papers.filter(paper => contains(paper.createdAt)).length,
    checked, correct, byType, days,
    mastered, collected: visibleMistakes.length,
    events: events.sort((a, b) => b.time - a.time),
  };
}
