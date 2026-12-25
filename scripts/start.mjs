import { serve } from "./serve.mjs";
await serve(
  process.argv.includes("--preview"),
  Number(process.env.QA_PORT || 5173),
);
