import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { execFile } from "node:child_process";

const url = "http://127.0.0.1:5188";
const types = {
  html: "text/html; charset=utf-8",
  css: "text/css",
  js: "text/javascript",
  woff2: "font/woff2",
  json: "application/json; charset=utf-8",
  svg: "image/svg+xml",
  ico: "image/x-icon",
  png: "image/png",
};
function openDemo() {
  console.log(url + "  (Ctrl+C to stop)");
  if (process.platform === "win32" && process.argv.includes("--open"))
    execFile("explorer.exe", [url]);
}
const app = createServer(async (req, res) => {
  if (
    req.headers.host !== new URL(url).host ||
    !["GET", "HEAD"].includes(req.method)
  )
    return res.writeHead(403).end();
  const path = req.url.split("?")[0];
  const file =
    path === "/api/faq"
      ? "faq.json"
      : /^\/(?:assets\/)?[\w.-]+\.[a-z0-9]+$/.test(path)
        ? path.slice(1)
        : "index.html";
  try {
    const bytes = await readFile(new URL("../dist/" + file, import.meta.url));
    res
      .writeHead(200, {
        "Content-Type":
          types[file.split(".").pop()] || "application/octet-stream",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Student-QA": "demo",
      })
      .end(bytes);
  } catch {
    res.writeHead(404).end("Build missing. Run npm run build.");
  }
});
app.once("error", async (error) => {
  if (error.code === "EADDRINUSE") {
    const r = await fetch(url, { signal: AbortSignal.timeout(1500) }).catch(
      () => null,
    );
    if (r?.headers.get("X-Student-QA") === "demo") return openDemo();
  }
  console.error(error.message);
  process.exitCode = 1;
});
app.listen(5188, "127.0.0.1", openDemo);
