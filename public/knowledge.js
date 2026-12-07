import { maxPoints } from "./bank.js";

const batchChars = 14000;
const normalize = value => String(value || "").normalize("NFKC").toLowerCase().replace(/[\s\p{P}]/gu, "");

export function knowledgeBatches(documents) {
  const batches = [];
  for (const document of documents) {
    const segments = [];
    for (const section of document.sections) {
      for (let offset = 0; offset < section.text.length; offset += batchChars) {
        segments.push({ ...section, text: section.text.slice(offset, offset + batchChars) });
      }
    }
    let sections = [];
    let size = 0;
    function push() {
      if (sections.length) batches.push({ ...document, sections });
      sections = [];
      size = 0;
    }
    for (const segment of segments) {
      if (size + segment.text.length > batchChars || sections.length >= 100) push();
      sections.push(segment);
      size += segment.text.length;
    }
    push();
  }
  return batches;
}

export function mergeKnowledge(results) {
  const found = new Set();
  const points = [];
  for (const result of results) {
    for (const point of result.points || []) {
      const fingerprint = [point.source?.name, normalize(point.title), normalize(point.excerpt || point.summary)].join("|");
      if (found.has(fingerprint)) continue;
      found.add(fingerprint);
      points.push({ ...point, id: "p" + (points.length + 1) });
      if (points.length === maxPoints) return points;
    }
  }
  return points;
}

export function groupedKnowledge(points, query = "") {
  const needle = query.trim().toLowerCase();
  const groups = new Map();
  for (const point of points) {
    const name = point.source?.name || "档案正文";
    const inOutline = point.source?.role === "outline";
    if (needle && ![point.title, point.summary, point.excerpt, name, point.locator].some(value => String(value || "").toLowerCase().includes(needle))) continue;
    const key = JSON.stringify([name, inOutline]);
    if (!groups.has(key)) groups.set(key, { name, inOutline, points: [] });
    groups.get(key).points.push(point);
  }
  return [...groups.values()];
}
