import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createServer as vite, preview } from "vite";

// Изолированный учебный API. Через прокси доступен по тому же origin, что и UI.
export async function serve(production, port) {
  const api = createServer(async (req, res) => {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    if (req.method !== "GET" || req.url !== "/api/faq") {
      res.writeHead(404).end("{}");
      return;
    }
    try {
      res.end(await readFile(new URL("../public/faq.json", import.meta.url)));
    } catch {
      res.writeHead(503).end("{}");
    }
  });
  await new Promise((resolve, reject) =>
    api.once("error", reject).listen(0, "127.0.0.1", resolve),
  );

  const config = {
    host: "127.0.0.1",
    port,
    strictPort: true,
    open: process.argv.includes("--open"),
    proxy: { "/api": "http://127.0.0.1:" + api.address().port },
  };
  try {
    const app = production
      ? await preview({ preview: config })
      : await vite({ server: config });
    if (!production) await app.listen();
    app.printUrls();
    app.httpServer.once("close", () => api.close());
    return async () => {
      app.httpServer.closeAllConnections();
      await app.close();
    };
  } catch (error) {
    api.close();
    throw error;
  }
}
