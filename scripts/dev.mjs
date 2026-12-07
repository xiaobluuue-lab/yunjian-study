import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { handle } from "../worker/index.js";
import { files } from "./assets.mjs";

const port = Number(process.env.PORT || 4173);
createServer(async (incoming, outgoing) => {
  try {
    const address = "http://" + (incoming.headers.host || "localhost:" + port) + incoming.url;
    const method = incoming.method;
    const request = new Request(address, {
      method,
      headers: incoming.headers,
      ...(method === "POST" ? { body: incoming, duplex: "half" } : {}),
    });
    const response = await handle(request, process.env, async (path, head, headers) => {
      const asset = Object.hasOwn(files, path) ? files[path] : null;
      if (!asset) return new Response("页面不存在", { status: 404, headers });
      const [name, mime] = asset;
      const bytes = head ? null : await readFile(new URL("../public/" + name, import.meta.url));
      return new Response(bytes, { headers: { ...headers, "Content-Type": mime, "Cache-Control": "no-cache" } });
    });
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    outgoing.writeHead(500, { "Content-Type": "text/plain; charset=UTF-8" });
    outgoing.end("服务暂不可用。");
  }
}).listen(port, "0.0.0.0", () => console.log("云笺开发服务已启动", port));
