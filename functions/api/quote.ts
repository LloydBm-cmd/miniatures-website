import { onRequestPost as questPost } from "./quest";
import type { PagesContext } from "./_lib";
// Legacy endpoint kept: same proof rules, wallet required, pending review.
export async function onRequestPost(ctx: PagesContext): Promise<Response> {
  const body = await ctx.request.clone().json().catch(() => ({})) as Record<string, unknown>;
  const request = new Request(ctx.request.url, { method: "POST",
    headers: { "content-type": "application/json", origin: new URL(ctx.request.url).origin },
    body: JSON.stringify({ ...body, missionId: "quote-tweet", proofUrl: body.proofUrl ?? body.url }) });
  return questPost({ request, env: ctx.env });
}
