import { getCloudflareContext } from "@opennextjs/cloudflare";

export interface CfLike {
  city?: string;
  country?: string;
  timezone?: string;
  colo?: string;
}

export function getSafeCloudflareContext(): {
  env: Record<string, unknown>;
  cf: CfLike | undefined;
} {
  try {
    const ctx = getCloudflareContext();
    return {
      env: (ctx.env ?? {}) as Record<string, unknown>,
      cf: ctx.cf as CfLike | undefined,
    };
  } catch {
    return { env: {}, cf: undefined };
  }
}
