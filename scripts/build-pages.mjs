import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { files } from "./assets.mjs";
import { httpsOrigin } from "./https-origin.mjs";

const source = new URL("../public/", import.meta.url);
const output = new URL("../dist/pages/", import.meta.url);
const apiOrigin = process.env.YUNJIAN_PAGES_API_ORIGIN
  ? httpsOrigin(process.env.YUNJIAN_PAGES_API_ORIGIN, "YUNJIAN_PAGES_API_ORIGIN") : "";
await mkdir(output, { recursive: true });

for (const [name] of Object.values(files)) {
  const input = new URL(name, source);
  const destination = new URL(name, output);
  if (name === "index.html") {
    const api = apiOrigin ? ` data-api-origin="${apiOrigin}"` : "";
    const html = (await readFile(input, "utf8")).replace('<html lang="zh-CN">', `<html lang="zh-CN" data-edition="pages"${api}>`);
    await writeFile(destination, html);
  } else {
    await copyFile(input, destination);
  }
}
await writeFile(new URL(".nojekyll", output), "");
