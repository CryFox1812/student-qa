import { serve } from "./serve.mjs";
export default async function setup(config) {
  return serve(true, Number(new URL(config.projects[0].use.baseURL).port));
}
