import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { handle } from "../worker/index.js";
import { files } from "./assets.mjs";
import { httpsOrigin } from "./https-origin.mjs";

const production = process.argv.includes("--production");
const port = Number(process.env.PORT || 4173);
const host = process.env.YUNJIAN_HOST || (production ? "127.0.0.1" : "0.0.0.0");
const publicOrigin = new URL(production ? httpsOrigin(process.env.YUNJIAN_ORIGIN, "YUNJIAN_ORIGIN") : "http://localhost:" + port);
const pagesOrigin = production && process.env.YUNJIAN_PAGES_ORIGIN
  ? httpsOrigin(process.env.YUNJIAN_PAGES_ORIGIN, "YUNJIAN_PAGES_ORIGIN") : undefined;
if (production && !/^[A-Za-z0-9_-]{43}$/.test(process.env.YUNJIAN_CONNECTION_SECRET ?? "")) {
  throw new Error("请设置 YUNJIAN_CONNECTION_SECRET 为 32 字节随机值的 Base64URL 编码。");
}

createServer(async (incoming, outgoing) => {
  try {
    if (!incoming.url?.startsWith("/") || (production && incoming.headers.host !== publicOrigin.host)) {
      outgoing.writeHead(400);
      outgoing.end();
      return;
    }
    const localHost = incoming.headers.host || "localhost:" + port;
    const origin = production ? publicOrigin.origin : "http://" + localHost;
    const method = incoming.method;
    const headers = new Headers(incoming.headers);
    headers.delete("oai-authenticated-user-id");
    const request = new Request(origin + incoming.url, {
      method,
      headers,
      ...(method === "POST" ? { body: incoming, duplex: "half" } : {}),
    });
    const response = await handle(request, process.env, async (path, head, headers) => {
      const asset = Object.hasOwn(files, path) ? files[path] : null;
      if (!asset) return new Response("页面不存在", { status: 404, headers });
      const [name, mime] = asset;
      const bytes = head ? null : await readFile(new URL("../public/" + name, import.meta.url));
      return new Response(bytes, { headers: { ...headers, "Content-Type": mime, "Cache-Control": "no-cache" } });
    }, { browserConnection: true, pagesOrigin });
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    outgoing.writeHead(500, { "Content-Type": "text/plain; charset=UTF-8" });
    outgoing.end("服务暂不可用。");
  }
}).listen(port, host, () => console.log("云笺已启动", publicOrigin.origin));
