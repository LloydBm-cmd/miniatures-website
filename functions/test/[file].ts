import { GLB_GZIP_B64 } from "./_glb-data";
import { POSTER_B64 } from "./_poster-data";
import { PLAYER_HTML } from "./_player-data";
import { VARIANT_GLB_GZIP_B64 } from "./_variants-data";
import { VARIANT_POSTER_B64 } from "./_posters-data";

// Serves the OpenSea GLB test assets at stable public URLs:
//   /test/miniature-blue-cap-test.glb  (model/gltf-binary)
//   /test/miniature-blue-cap-poster.png (image/png)
//   /test/<tokenId> and /test/<tokenId>.json (per-token metadata JSON)
// SeaDrop tokenURI: baseURI ending in "/" => tokenURI = baseURI + tokenId
// (no extension), so collection-wide test baseURI is
// "https://miniaturearts.xyz/test/" and token 1 resolves to /test/1.
// Binary files cannot ride the text-only repo push, so the GLB is stored
// gzip+base64 and the poster base64 in sibling data modules and decoded here.

function decodeBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function gunzip(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new DecompressionStream("gzip");
  const decompressed = new Response(
    new Blob([bytes as BlobPart]).stream().pipeThrough(stream),
  );
  return new Uint8Array(await decompressed.arrayBuffer());
}


// Deterministic unique look per token (178 test tokens, no two alike):
// permuted index p in a 7*12*10*8 combo space guarantees every token a
// distinct variant+colorway+background+aura combination.
const TEST_AURAS = ["Green energy","Gold glow","Purple haze","Cyan spark","Sunset flare","Moonlight","Rainbow pulse","Shadow smoke"];
export const TEST_VARIANTS = [
  { slug: "blue-cap", label: "Blue face cap", headwear: "Face cap", accessory: "Gold earring" },
  { slug: "red-bandana", label: "Red bandana", headwear: "Bandana", accessory: "Chain" },
  { slug: "gold-crown", label: "Gold crown", headwear: "Crown", accessory: "Eye patch" },
  { slug: "purple-mohawk", label: "Purple mohawk", headwear: "Mohawk", accessory: "Headphones" },
  { slug: "halo-wings", label: "Halo wings", headwear: "Halo", accessory: "Wings" },
  { slug: "cowboy-hat", label: "Cowboy hat", headwear: "Cowboy hat", accessory: "Lasso" },
  { slug: "top-hat", label: "Top hat", headwear: "Top hat", accessory: "Round glasses" },
];
export const TEST_COLORWAYS = ["Emerald","Crimson","Royal purple","Cyan ice","Sunset orange","Gold rush","Midnight blue","Hot pink","Lime shock","Teal wave","Burgundy","Silver mist"];
export const TEST_BACKGROUNDS = ["Green spot","Purple wall","Sunset spot","Blue building spot","Gold wall","Pink alley wall","Teal spot","Night building spot","Orange wall","Mint spot"];
const FIRST = ["Pip","Nox","Ziggy","Momo","Koda","Rex","Lulu","Bibo","Taz","Nia","Ozo","Femi","Gogo","Halo","Ivy","Juno","Kiki","Loki","Mika","Nero","Ola","Paco","Rumi","Sola","Tito","Uma","Vex","Wren"];
const LAST = ["Skullcap","Moonpipe","Goldgrin","Nightcap","Starband","Ironjaw","Velvet","Cactus","Comet","Dusk","Ember","Fable","Glint","Harbor","Ink","Jester","Karma","Lantern","Meadow","Nomad","Onyx","Pepper","Quill","Rogue","Sable","Tonic","Umbra","Voyager"];
export function testLook(tokenId: number) {
  const p = ((tokenId - 1) * 73) % (7 * 12 * 10 * 8);
  const variant = TEST_VARIANTS[p % 7] as (typeof TEST_VARIANTS)[number];
  const colorway = TEST_COLORWAYS[Math.floor(p / 7) % 12] as string;
  const background = TEST_BACKGROUNDS[Math.floor(p / 84) % 10] as string;
  const aura = TEST_AURAS[Math.floor(p / 840) % 8] as string;
  // Unique name per token: 73 is coprime with 178, so nameIndex is a
  // permutation of 0..177 and the mixed-radix pair is never repeated.
  const nameIndex = ((tokenId - 1) * 73) % 178;
  const name = `${FIRST[nameIndex % 28]} ${LAST[Math.floor(nameIndex / 28) % 28]}`;
  // Deterministic voice per token: exactly half male, half female
  // across the 178 test tokens. Player uses the same formula.
  const voice = ((p >> 3) % 2) === 0 ? "female" : "male";
  return { variant, colorway, background, aura, name, voice };
}


// TEST rarity only, fully computed for all 178 test tokens from the
// actual displayed traits (variant, colorway, background, aura,
// eyewear, bandana, voice). Rank 1 is rarest. Scores are unique and
// strictly decrease with rank. Not final 3,333 rarity or tiers.
const VARIANT_POINTS: Record<string, number> = {
  "gold-crown": 180, "halo-wings": 170, "top-hat": 150,
  "cowboy-hat": 140, "purple-mohawk": 130, "red-bandana": 120,
  "blue-cap": 110,
};
const COLORWAY_POINTS = [95, 80, 105, 70, 85, 115, 75, 100, 90, 65, 110, 60];
const BACKGROUND_POINTS = [55, 70, 80, 65, 85, 75, 60, 90, 50, 45];
const AURA_POINTS = [90, 120, 100, 80, 95, 110, 140, 130];
function testTraitPoints(tokenId: number): number {
  const look = testLook(tokenId);
  const p = ((tokenId - 1) * 73) % (7 * 12 * 10 * 8);
  let points =
    (VARIANT_POINTS[look.variant.slug] ?? 100) +
    (COLORWAY_POINTS[Math.floor(p / 7) % 12] as number) +
    (BACKGROUND_POINTS[Math.floor(p / 84) % 10] as number) +
    (AURA_POINTS[Math.floor(p / 840) % 8] as number) +
    25; // living voice, male or female
  if (look.variant.slug === "top-hat") points += 35; // round glasses
  if (look.variant.slug === "red-bandana") points += 20; // bandana
  return points;
}
const TEST_RARITY_TABLE = (() => {
  const rows = Array.from({ length: 178 }, (_, i) => ({
    tokenId: i + 1,
    points: testTraitPoints(i + 1),
  })).sort((a, b) => b.points - a.points || a.tokenId - b.tokenId);
  const table = new Map<number, { score: number; rank: number; tier: string; percentile: number }>();
  rows.forEach((row, idx) => {
    const rank = idx + 1;
    table.set(row.tokenId, {
      // Unique integer score, monotonic with rank.
      score: row.points * 200 + (178 - rank),
      rank,
      tier:
        rank <= 9 ? "Legendary (TEST)"
        : rank <= 27 ? "Epic (TEST)"
        : rank <= 71 ? "Rare (TEST)"
        : "Common (TEST)",
      percentile: Math.round((rank / 178) * 1000) / 10,
    });
  });
  return table;
})();
function testRarity(tokenId: number) {
  return TEST_RARITY_TABLE.get(tokenId) as {
    score: number; rank: number; tier: string; percentile: number;
  };
}

const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "public, max-age=86400",
  "X-Content-Type-Options": "nosniff",
};

const TEST_CONTRACT = "0xbfbcb32320e5b713d3d4bc8ab54d82f388be6129";

// Viewer/owner identity: OpenSea username (needs OPENSEA_API_KEY secret)
// plus ENS reverse name, so the player can greet whoever is viewing by
// name and tell the owner apart from a visitor. Never invents a name:
// username/ens stay null when the wallet has none set.
async function ensLookup(wallet: string): Promise<string | null> {
  try {
    const r = await fetch(`https://api.ensideas.com/ens/resolve/${wallet}`, {
      headers: { accept: "application/json", "User-Agent": "Miniatures/1.0" },
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { name?: string | null };
    const name = (j.name || "").trim().toLowerCase();
    return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(name) ? name : null;
  } catch { return null; }
}

async function identityLookup(walletRaw: string, apiKey?: string, knownUsername?: string | null) {
  const wallet = walletRaw.toLowerCase();
  let username: string | null = knownUsername || null;
  const jobs: Promise<unknown>[] = [];
  if (apiKey && !username) {
    jobs.push((async () => {
      try {
        const acct = await fetch(`https://api.opensea.io/api/v2/accounts/${wallet}`, {
          headers: { "x-api-key": apiKey, accept: "application/json" },
        });
        if (acct.ok) {
          const acctJson = (await acct.json()) as { username?: string };
          username = acctJson.username || null;
        }
      } catch { /* username stays null */ }
    })());
  }
  let ens: string | null = null;
  jobs.push((async () => { ens = await ensLookup(wallet); })());
  await Promise.all(jobs);
  const walletShort = `${wallet.slice(0, 6)}...${wallet.slice(-4)}`;
  return { wallet, walletShort, username, ens, displayName: username || ens || walletShort };
}

async function ownerLookup(tokenId: number, apiKey?: string) {
  let wallet: string | null = null;
  let username: string | null = null;
  if (apiKey) {
    try {
      const nft = await fetch(
        `https://api.opensea.io/api/v2/chain/robinhood/contract/${TEST_CONTRACT}/nfts/${tokenId}`,
        { headers: { "x-api-key": apiKey, accept: "application/json" } },
      );
      if (nft.ok) {
        const j = (await nft.json()) as any;
        const owners = j?.nft?.owners || j?.owners || [];
        wallet = owners[0]?.address || j?.nft?.owner || null;
        username = owners[0]?.username || null;
      }
    } catch { /* fall through to RPC */ }
  }
  if (!wallet) {
    try {
      const data = "0x6352211e" + tokenId.toString(16).padStart(64, "0");
      const rpc = await fetch("https://rpc.mainnet.chain.robinhood.com", {
        method: "POST",
        headers: { "Content-Type": "application/json", "User-Agent": "Miniatures/1.0" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call", params: [{ to: TEST_CONTRACT, data }, "latest"] }),
      });
      const rpcJson = (await rpc.json().catch(() => null)) as { result?: string } | null;
      const result = rpcJson?.result;
      if (result && result.length >= 42) wallet = "0x" + result.slice(-40);
    } catch { /* wallet stays null */ }
  }
  if (!wallet) return { wallet: null, walletShort: null, username: null, ens: null, displayName: null };
  return identityLookup(wallet, apiKey, username);
}

export async function onRequestGet(context: {
  params: { file?: string | string[] };
  request: Request;
  env?: { OPENSEA_API_KEY?: string };
}): Promise<Response> {
  const file = Array.isArray(context.params.file)
    ? context.params.file.join("/")
    : context.params.file;
  if (file === "miniature-blue-cap-test.glb") {
    const body = await gunzip(decodeBase64(GLB_GZIP_B64));
    return new Response(body as BodyInit, {
      headers: { ...HEADERS, "Content-Type": "model/gltf-binary" },
    });
  }
  if (file === "metadata.json") {
    return Response.json(
      {
        name: "Miniatures GLB Test - Blue Face Cap",
        description:
          "Internal OpenSea rendering test for the Miniatures 3D interactive reveal vision. Blue face cap Miniature, no visor, no bandana, solid clothes. Test asset only, not final 3,333 collection art.",
        image: "https://miniaturearts.xyz/test/miniature-blue-cap-poster.png",
        animation_url:
          "https://miniaturearts.xyz/test/miniature-blue-cap-test.glb",
        external_url: "https://miniaturearts.xyz",
        attributes: [
          { trait_type: "Headwear", value: "Blue face cap" },
          { trait_type: "Eyewear", value: "None" },
          { trait_type: "Bandana", value: "None" },
          { trait_type: "Format", value: "GLB 3D test" },
        ],
      },
      { headers: HEADERS },
    );
  }

  if (file === "voice") {
    // Server voice for the player: Android WebView / OpenSea iframe
    // speechSynthesis is unreliable, so the player plays this MP3.
    // Text is length-capped and character-filtered; upstream is a
    // public text-to-speech endpoint. Test collection only.
    const voiceParams = new URL(context.request.url).searchParams;
    const raw = (voiceParams.get("text") || "")
      .replace(/[^\p{L}\p{N} ,.!?'’-]/gu, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 200);
    if (!raw) return new Response("Missing text", { status: 400, headers: HEADERS });
    // voice=male|female wins; otherwise derive deterministically from
    // token so each Miniature keeps its own voice. Male uses the
    // deeper en-GB server voice plus client pitch shaping; female
    // uses en-US plus lighter pitch shaping in the player.
    const voiceToken = Number.parseInt(voiceParams.get("token") || "", 10);
    const requestedVoice = (voiceParams.get("voice") || "").toLowerCase();
    const voiceGender =
      requestedVoice === "male" || requestedVoice === "female"
        ? requestedVoice
        : Number.isInteger(voiceToken) && voiceToken > 0
          ? testLook(voiceToken).voice
          : "female";
    const voiceLocale = voiceGender === "male" ? "en-GB" : "en-US";
    try {
      const upstream = await fetch(
        `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${voiceLocale}&q=${encodeURIComponent(raw)}`,
        { headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36" } },
      );
      if (!upstream.ok || !upstream.body) throw new Error(`tts ${upstream.status}`);
      return new Response(upstream.body, {
        headers: {
          ...HEADERS,
          "Content-Type": "audio/mpeg",
          "Cache-Control": "public, max-age=86400",
          "X-Miniature-Voice": voiceGender,
        },
      });
    } catch {
      return new Response("Voice unavailable", { status: 502, headers: HEADERS });
    }
  }
  if (file === "player.html") {
    return new Response(PLAYER_HTML, {
      headers: { ...HEADERS, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
  const variantMatch = file?.match(/^variant-([a-z-]+)\.glb$/);
  if (variantMatch && VARIANT_GLB_GZIP_B64[variantMatch[1] as string]) {
    const body = await gunzip(decodeBase64(VARIANT_GLB_GZIP_B64[variantMatch[1] as string] as string));
    return new Response(body as BodyInit, {
      headers: { ...HEADERS, "Content-Type": "model/gltf-binary" },
    });
  }
  const posterMatch = file?.match(/^poster-([a-z-]+)\.jpg$/);
  if (posterMatch && VARIANT_POSTER_B64[posterMatch[1] as string]) {
    const body = decodeBase64(VARIANT_POSTER_B64[posterMatch[1] as string] as string);
    return new Response(body as BodyInit, {
      headers: { ...HEADERS, "Content-Type": "image/jpeg" },
    });
  }
  if (file === "owner" || file === "viewer") {
    const params = new URL(context.request.url).searchParams;
    const tokenId = Number.parseInt(params.get("token") || "", 10);
    const viewerWallet = (params.get("wallet") || "").trim();
    const validViewer = /^0x[0-9a-fA-F]{40}$/.test(viewerWallet);
    const [owner, viewer] = await Promise.all([
      Number.isInteger(tokenId) && tokenId > 0
        ? ownerLookup(tokenId, context.env?.OPENSEA_API_KEY).catch(() => null)
        : Promise.resolve(null),
      validViewer
        ? identityLookup(viewerWallet, context.env?.OPENSEA_API_KEY).catch(() => null)
        : Promise.resolve(null),
    ]);
    const safeOwner = owner ?? { wallet: null, walletShort: null, username: null, ens: null, displayName: null };
    const isOwner =
      viewer && safeOwner.wallet
        ? viewer.wallet.toLowerCase() === safeOwner.wallet.toLowerCase()
        : null;
    // Backward compatible: top-level fields still describe the owner.
    return Response.json(
      { ...safeOwner, owner: safeOwner, viewer, isOwner },
      { headers: { ...HEADERS, "Cache-Control": "no-store" } },
    );
  }
  const tokenMatch = file?.match(/^(\d+)(\.json)?$/);
  if (tokenMatch) {
    const tokenId = Number.parseInt(tokenMatch[1] as string, 10);
    if (tokenId < 1 || tokenId > 178) {
      return new Response("Not found", { status: 404, headers: HEADERS });
    }
    const rarity = testRarity(tokenId);
    const look = testLook(tokenId);
    return Response.json(
      {
        name: `Miniatures #${tokenId} \u00b7 ${look.name}`,
        description:
          `Miniatures 3D interactive reveal test on the old collection. ${look.name}, ${look.variant.label} Miniature, ${look.colorway} solid outfit, ${look.background} background, ${look.aura} aura. No two alike. TEST rarity rank #${rarity.rank} of 178, ${rarity.tier}, trait score ${rarity.score}. Test asset only, not final 3,333 collection art, rarity or traits.`,
        image: `https://miniaturearts.xyz/test/poster-${look.variant.slug}.jpg`,
        animation_url: `https://miniaturearts.xyz/test/player.html?token=${tokenId}&v=rarity2`,
        external_url: "https://miniaturearts.xyz",
        attributes: [
          { trait_type: "TEST Rarity Rank", value: rarity.rank, display_type: "number", max_value: 178 },
          { trait_type: "TEST Trait Score", value: rarity.score, display_type: "number" },
          { trait_type: "TEST Rarity Tier", value: rarity.tier },
          { trait_type: "TEST Rarity Percentile", value: rarity.percentile, display_type: "number", max_value: 100 },
          { trait_type: "Character", value: look.name },
          { trait_type: "Variant", value: look.variant.label },
          { trait_type: "Headwear", value: look.variant.headwear },
          { trait_type: "Accessory", value: look.variant.accessory },
          { trait_type: "Outfit", value: `${look.colorway} solid jacket` },
          { trait_type: "Colorway", value: look.colorway },
          { trait_type: "Background", value: look.background },
          { trait_type: "TEST Aura", value: look.aura },
          { trait_type: "Voice", value: look.voice === "male" ? "Male" : "Female" },
          { trait_type: "Eyewear", value: look.variant.slug === "top-hat" ? "Round glasses" : "None" },
          { trait_type: "Bandana", value: look.variant.slug === "red-bandana" ? "Red" : "None" },
          { trait_type: "Format", value: "Interactive HTML 3D test" },
        ],
      },
      {
        headers: {
          ...HEADERS,
          "Cache-Control": "public, max-age=60",
        },
      },
    );
  }
  if (file === "miniature-blue-cap-poster.png") {
    const body = decodeBase64(POSTER_B64);
    return new Response(body as BodyInit, {
      headers: { ...HEADERS, "Content-Type": "image/png" },
    });
  }
  return new Response("Not found", { status: 404, headers: HEADERS });
}
