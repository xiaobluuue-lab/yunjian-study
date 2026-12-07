import { mkdir, readFile, writeFile } from "node:fs/promises";
import { files } from "./assets.mjs";

const root = new URL("../", import.meta.url);
const resolve = path => new URL(path, root);
const assets = {};
for (const [path, [file, mime]] of Object.entries(files)) {
  assets[path] = { mime, bytes: (await readFile(resolve("public/" + file))).toString("base64") };
}
const bundle = [];
for (const path of ["public/bank.js", "worker/deepseek.js", "worker/index.js"]) {
  const code = await readFile(resolve(path), "utf8");
  bundle.push(code.replace(/^import .*;\n/gm, "").replace(/^export /gm, ""));
}
const entry = bundle.join("\n") + `

const siteAssets = ${JSON.stringify(assets)};
export default {
  fetch(request, env = {}) {
    return handle(request, env, (path, head, headers) => {
      const asset = Object.hasOwn(siteAssets, path) ? siteAssets[path] : null;
      if (!asset) return new Response("页面不存在", { status: 404, headers });
      const bytes = head ? null : Uint8Array.from(atob(asset.bytes), character => character.charCodeAt(0));
      return new Response(bytes, { headers: { ...headers, "Content-Type": asset.mime, "Cache-Control": "no-cache" } });
    }, { pagesOrigin: env.YUNJIAN_PAGES_ORIGIN });
  },
};
`;
await mkdir(resolve("dist/server/"), { recursive: true });
try {
  const manifest = await readFile(resolve(".openai/hosting.json"));
  await mkdir(resolve("dist/.openai/"), { recursive: true });
  await writeFile(resolve("dist/.openai/hosting.json"), manifest);
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
await writeFile(resolve("dist/server/index.js"), entry);
