import { handleSend, type SendEnv } from "../../worker/send";

export async function onRequest(context: {
  request: Request;
  env: SendEnv;
}): Promise<Response> {
  return handleSend(context.request, context.env);
}
