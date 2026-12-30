// Dedicated /test/voice route. A static segment beats the dynamic
// functions/test/[file].ts route and the SPA fallback, so voice
// requests always return audio, never the site HTML. GET streams the
// MP3; HEAD returns the same audio headers with no body (a HEAD on
// the dynamic route previously fell through to the SPA index.html).
// Server voice exists because Android WebView / OpenSea iframe
// speechSynthesis is unreliable. Test collection only.

const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "public, max-age=86400",
  "X-Content-Type-Options": "nosniff",
  "Content-Type": "audio/mpeg",
};

// Same deterministic voice-per-token formula as [file].ts testLook():
// exactly half male, half female across the 178 test tokens.
function voiceForToken(tokenId: number): "male" | "female" {
  const p = ((tokenId - 1) * 73) % (7 * 12 * 10 * 8);
  return ((p >> 3) % 2) === 0 ? "female" : "male";
}

async function voiceResponse(request: Request, headOnly: boolean): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const raw = (params.get("text") || "")
    .replace(/[^\p{L}\p{N} ,.!?'’-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
  if (!raw) {
    return new Response(headOnly ? null : "Missing text", {
      status: 400,
      headers: { ...HEADERS, "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  const token = Number.parseInt(params.get("token") || "", 10);
  const requested = (params.get("voice") || "").toLowerCase();
  const voiceGender =
    requested === "male" || requested === "female"
      ? requested
      : Number.isInteger(token) && token > 0
        ? voiceForToken(token)
        : "female";
  const locale = voiceGender === "male" ? "en-GB" : "en-US";
  try {
    const upstream = await fetch(
      `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${locale}&q=${encodeURIComponent(raw)}`,
      { headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36" } },
    );
    if (!upstream.ok || !upstream.body) throw new Error(`tts ${upstream.status}`);
    const headers: Record<string, string> = {
      ...HEADERS,
      "X-Miniature-Voice": voiceGender,
    };
    const length = upstream.headers.get("content-length");
    if (length) headers["Content-Length"] = length;
    if (headOnly) {
      await upstream.body.cancel().catch(() => {});
      return new Response(null, { headers });
    }
    return new Response(upstream.body, { headers });
  } catch {
    return new Response(headOnly ? null : "Voice unavailable", {
      status: 502,
      headers: { ...HEADERS, "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

export async function onRequestGet(context: { request: Request }): Promise<Response> {
  return voiceResponse(context.request, false);
}

export async function onRequestHead(context: { request: Request }): Promise<Response> {
  return voiceResponse(context.request, true);
}
