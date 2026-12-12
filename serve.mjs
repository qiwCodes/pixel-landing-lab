import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";

const host = "127.0.0.1";
const port = Number(process.argv[2] ?? 4173);
if (!Number.isSafeInteger(port) || port < 1024 || port > 65535) {
  console.error("Choose a port between 1024 and 65535.");
  process.exit(1);
}
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};
const serve = async (req, res) => {
  const reply = (code, message = "") => {
    res.writeHead(code, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(req.method === "HEAD" ? undefined : message);
  };
  if (req.method !== "GET" && req.method !== "HEAD") return reply(405, "GET or HEAD only.");
  let name;
  try {
    const path = new URL(req.url, `http://${host}:${port}`).pathname;
    name = path === "/" ? "index.html" : decodeURIComponent(path.slice(1));
  } catch {
    return reply(400, "Bad request.");
  }
  // The demo serves only ordinary, flat, typed project assets. No directory listing.
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(name)) return reply(404, "Not found.");
  if (/^(package\.json|package-lock\.json|serve\.mjs|train\.mjs)$|\.test\.mjs$/.test(name)) {
    return reply(404, "Not found.");
  }
  const type = mime[extname(name).toLowerCase()];
  if (!type) return reply(404, "Not found.");
  try {
    const data = await readFile(new URL(`./${name}`, import.meta.url));
    res.writeHead(200, {
      "Content-Type": type,
      "Content-Length": data.byteLength,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(req.method === "HEAD" ? undefined : data);
  } catch {
    return reply(404, "Not found.");
  }
};
const server = createServer((req, res) => { void serve(req, res); });
server.on("error", (error) => { console.error(error.message); process.exitCode = 1; });
server.listen(port, host, () => console.log(`Open http://${host}:${port}`));
