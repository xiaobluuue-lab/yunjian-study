import { fileExtension, maxText } from "./bank.js";

const maxXml = 3 * 1024 * 1024;

function findDocumentXml(bytes) {
  const data = new DataView(bytes);
  let end = bytes.byteLength - 22;
  const floor = Math.max(0, end - 65535);
  while (end >= floor && data.getUint32(end, true) !== 0x06054b50) end--;
  if (end < floor) throw new Error("无法读取 DOCX 文件。");
  const count = data.getUint16(end + 10, true);
  let cursor = data.getUint32(end + 16, true);
  for (let index = 0; index < count && cursor + 46 <= end; index++) {
    if (data.getUint32(cursor, true) !== 0x02014b50) break;
    const nameLength = data.getUint16(cursor + 28, true);
    const name = new TextDecoder().decode(new Uint8Array(bytes, cursor + 46, nameLength));
    if (name === "word/document.xml") {
      const size = data.getUint32(cursor + 20, true);
      const expanded = data.getUint32(cursor + 24, true);
      const method = data.getUint16(cursor + 10, true);
      const header = data.getUint32(cursor + 42, true);
      if (expanded > maxXml || header + 30 > end || data.getUint32(header, true) !== 0x04034b50) break;
      const start = header + 30 + data.getUint16(header + 26, true) + data.getUint16(header + 28, true);
      if (start + size > end || (method !== 0 && method !== 8)) break;
      return { data: new Uint8Array(bytes, start, size), method };
    }
    cursor += 46 + nameLength + data.getUint16(cursor + 30, true) + data.getUint16(cursor + 32, true);
  }
  throw new Error("没有找到可读取的 DOCX 正文。");
}

async function xmlText(part) {
  if (part.method === 0) {
    if (part.data.length > maxXml) throw new Error("文档正文过长。");
    return new TextDecoder().decode(part.data);
  }
  const body = new Blob([part.data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let length = 0;
  let text = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return text + decoder.decode();
      length += value.length;
      if (length > maxXml) throw new Error("文档正文过长。");
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    await reader.cancel();
  }
}

export async function readMaterial(file) {
  const extension = fileExtension(file.name);
  if (!["docx", "txt", "md"].includes(extension)) throw new Error("这种格式需要通过 DeepSeek 识别。");
  if (extension !== "docx") {
    const text = (await file.text()).replace(/^\uFEFF/, "").trim();
    if (text.includes("\0") || text.includes("\uFFFD")) throw new Error("请使用 UTF-8 编码的文本文档。");
    if (!text) throw new Error("这份文档没有可读文字。");
    return { text: text.slice(0, maxText), truncated: text.length > maxText };
  }
  try {
    const xml = await xmlText(findDocumentXml(await file.arrayBuffer()));
    const documentXml = new DOMParser().parseFromString(xml, "application/xml");
    if (documentXml.querySelector("parsererror")) throw new Error("DOCX 解析失败。");
    const paragraphs = [];
    for (const node of documentXml.getElementsByTagNameNS("*", "p")) {
      const text = Array.from(node.getElementsByTagNameNS("*", "t"), element => element.textContent).join("").trim();
      if (text) paragraphs.push(text);
    }
    const text = paragraphs.join("\n\n");
    if (!text) throw new Error("这份 DOCX 没有可摘录的正文。");
    return { text: text.slice(0, maxText), truncated: text.length > maxText };
  } catch (error) {
    if (error instanceof RangeError) throw new Error("无法读取 DOCX，请检查文件是否完整。");
    throw error;
  }
}


export function materialSections(text) {
  const blocks = text.trim().split(/\n\s*\n|\n(?=\s*#{1,6}\s+)/u).filter(Boolean);
  const sections = [];
  let first = 1;
  let included = 0;
  let batch = "";
  const save = () => {
    if (!batch) return;
    const range = first === included ? String(first) : first + "–" + included;
    sections.push({ locator: "第 " + range + " 段", text: batch });
    batch = "";
    first = included + 1;
  };
  for (const paragraph of blocks) {
    if (batch.length + paragraph.length > 2800) save();
    included++;
    batch += (batch ? "\n\n" : "") + paragraph;
  }
  save();
  return sections;
}
