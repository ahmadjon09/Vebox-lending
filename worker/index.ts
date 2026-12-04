import { handleSend, type SendEnv } from "./send";

interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

export interface Env extends SendEnv {
  ASSETS: AssetsFetcher;
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/send") {
      return handleSend(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};

export default worker;
