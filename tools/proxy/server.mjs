// Server relay lokal untuk mencoba worker.js di komputer sendiri (tanpa Cloudflare).
//   node tools/proxy/server.mjs          -> http://127.0.0.1:8787/?u=<alamat-ter-encode>
//   PORT=9000 node tools/proxy/server.mjs
import http from "node:http";
import { tangani } from "./worker.js";

const PORT = Number(process.env.PORT || 8787);

// Cache sederhana di memori, bentuknya sama dengan Cache API Cloudflare.
const isiCache = new Map();
const cache = {
  async match(req) {
    const k = req.url || String(req);
    const v = isiCache.get(k);
    if (!v) return undefined;
    return new Response(v.body, { status: v.status, headers: v.headers });
  },
  async put(req, res) {
    const k = req.url || String(req);
    isiCache.set(k, { status: res.status, headers: Object.fromEntries(res.headers), body: await res.arrayBuffer() });
    if (isiCache.size > 300) isiCache.delete(isiCache.keys().next().value);
  },
};

const server = http.createServer(async (req, res) => {
  try {
    const url = `http://${req.headers.host || `127.0.0.1:${PORT}`}${req.url}`;
    const request = new Request(url, { method: req.method, headers: req.headers });
    const jawab = await tangani(request, { SEGMENT_TTL: process.env.SEGMENT_TTL || "300", ALLOW_HOSTS: process.env.ALLOW_HOSTS || "", REFERER: process.env.REFERER || "" }, cache);
    res.writeHead(jawab.status, Object.fromEntries(jawab.headers));
    if (jawab.body) res.end(Buffer.from(await jawab.arrayBuffer()));
    else res.end();
  } catch (e) {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Relay error: " + (e && e.message ? e.message : e));
  }
});
server.listen(PORT, "127.0.0.1", () => console.log(`Relay NUSA TV siap di http://127.0.0.1:${PORT}/?u=<alamat>`));
