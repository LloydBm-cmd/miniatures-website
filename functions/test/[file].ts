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


// TEST rarity only: deterministic per-token rank/score for the old 178 test
// collection. Not final 3,333 rarity, tiers, scores or percentages.
const TEST_AURAS = ["Green energy","Gold glow","Purple haze","Cyan spark","Sunset flare","Moonlight","Rainbow pulse","Shadow smoke"];
function testTraitScore(tokenId: number): number {
  const hash = (Math.imul(tokenId, 2654435761) >>> 0);
  const auraPoints = 10 + (hash % 191); // 10..200
  // Blue face cap 120 + glowing eyes 80 + gold earring 45 + pipe 60
  // + solid jacket 70 + living animation 90 + aura points.
  return 465 + auraPoints;
}
function testRarity(tokenId: number) {
  const score = testTraitScore(tokenId);
  let rank = 1;
  for (let i = 1; i <= 178; i++) {
    if (i === tokenId) continue;
    const other = testTraitScore(i);
    if (other > score || (other === score && i < tokenId)) rank++;
  }
  const tier = rank <= 9 ? "Legendary (TEST)" : rank <= 27 ? "Epic (TEST)" : rank <= 71 ? "Rare (TEST)" : "Common (TEST)";
  const hash = (Math.imul(tokenId, 2654435761) >>> 0);
  return { score, rank, tier, aura: TEST_AURAS[hash % TEST_AURAS.length] as string };
}


// Deterministic unique look per token (178 test tokens, no two alike):
// permuted index p in a 7*12*10*8 combo space guarantees every token a
// distinct variant+colorway+background+aura combination.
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
  const name = `${FIRST[(p * 11) % 28]} ${LAST[(p * 17 + 5) % 28]}`;
  return { variant, colorway, background, aura, name };
}

const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "public, max-age=86400",
  "X-Content-Type-Options": "nosniff",
};

const TEST_CONTRACT = "0xbfbcb32320e5b713d3d4bc8ab54d82f388be6129";

// Auto-detect current owner onchain (ownerOf) so the player never asks the
// viewer to type a username. OpenSea username lookup needs an API key
// (api.opensea.io returns 401 without one); if OPENSEA_API_KEY is set as a
// Pages secret it is used, otherwise the shortened wallet is returned.
async function ownerLookup(tokenId: number, apiKey?: string) {
  let wallet: string | null = null;
  let username: string | null = null;
  const debug: Record<string, unknown> = { hasApiKey: Boolean(apiKey) };
  if (apiKey) {
    try {
      const nft = await fetch(
        `https://api.opensea.io/api/v2/chain/robinhood/contract/${TEST_CONTRACT}/nfts/${tokenId}`,
        { headers: { "x-api-key": apiKey, accept: "application/json" } },
      );
      debug.openseaNftStatus = nft.status;
      if (nft.ok) {
        const j = (await nft.json()) as any;
        const owners = j?.nft?.owners || j?.owners || [];
        wallet = owners[0]?.address || j?.nft?.owner || null;
        username = owners[0]?.username || null;
      }
    } catch (e) { debug.openseaNftError = String(e); }
  }
  if (!wallet) {
    try {
      const data = "0x6352211e" + tokenId.toString(16).padStart(64, "0");
      const rpc = await fetch("https://rpc.mainnet.chain.robinhood.com", {
        method: "POST",
        headers: { "Content-Type": "application/json", "User-Agent": "Miniatures/1.0" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call", params: [{ to: TEST_CONTRACT, data }, "latest"] }),
      });
      debug.rpcStatus = rpc.status;
      const rpcJson = (await rpc.json().catch(() => null)) as { result?: string; error?: unknown } | null;
      debug.rpcError = rpcJson?.error || null;
      const result = rpcJson?.result;
      if (result && result.length >= 42) wallet = "0x" + result.slice(-40);
    } catch (e) { debug.rpcFetchError = String(e); }
  }
  if (wallet && apiKey && !username) {
    try {
      const acct = await fetch(`https://api.opensea.io/api/v2/accounts/${wallet}`, {
        headers: { "x-api-key": apiKey, accept: "application/json" },
      });
      debug.openseaAccountStatus = acct.status;
      if (acct.ok) {
        const acctJson = (await acct.json()) as { username?: string };
        username = acctJson.username || null;
      }
    } catch (e) { debug.openseaAccountError = String(e); }
  }
  if (!wallet) return { wallet: null, walletShort: null, username: null, debug };
  return { wallet, walletShort: `${wallet.slice(0, 6)}...${wallet.slice(-4)}`, username, debug };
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
  if (file === "owner") {
    const tokenId = Number.parseInt(
      new URL(context.request.url).searchParams.get("token") || "",
      10,
    );
    const owner =
      Number.isInteger(tokenId) && tokenId > 0
        ? await ownerLookup(tokenId, context.env?.OPENSEA_API_KEY).catch(
            () => null,
          )
        : null;
    return Response.json(owner ?? { wallet: null, walletShort: null, username: null }, {
      headers: { ...HEADERS, "Cache-Control": "no-store" },
    });
  }
  const tokenMatch = file?.match(/^(\d+)(\.json)?$/);
  if (tokenMatch) {
    const tokenId = Number.parseInt(tokenMatch[1] as string, 10);
    const rarity = testRarity(tokenId);
    const look = testLook(tokenId);
    return Response.json(
      {
        name: `Miniatures #${tokenId} \u00b7 ${look.name}`,
        description:
          `Miniatures 3D interactive reveal test on the old collection. ${look.name}, ${look.variant.label} Miniature, ${look.colorway} solid outfit, ${look.background} background, ${look.aura} aura. No two alike. TEST rarity rank #${rarity.rank} of 178, trait score ${rarity.score}. Test asset only, not final 3,333 collection art, rarity or traits.`,
        image: `https://miniaturearts.xyz/test/poster-${look.variant.slug}.jpg`,
        animation_url: `https://miniaturearts.xyz/test/player.html?token=${tokenId}`,
        external_url: "https://miniaturearts.xyz",
        attributes: [
          { trait_type: "TEST Rarity Rank", value: rarity.rank, display_type: "number", max_value: 178 },
          { trait_type: "TEST Trait Score", value: rarity.score, display_type: "number" },
          { trait_type: "TEST Rarity Tier", value: rarity.tier },
          { trait_type: "Variant", value: look.variant.label },
          { trait_type: "Headwear", value: look.variant.headwear },
          { trait_type: "Accessory", value: look.variant.accessory },
          { trait_type: "Outfit", value: `${look.colorway} solid jacket` },
          { trait_type: "Colorway", value: look.colorway },
          { trait_type: "Background", value: look.background },
          { trait_type: "TEST Aura", value: look.aura },
          { trait_type: "Eyewear", value: look.variant.slug === "top-hat" ? "Round glasses" : "None" },
          { trait_type: "Bandana", value: look.variant.slug === "red-bandana" ? "Red" : "None" },
          { trait_type: "Format", value: "Interactive HTML 3D test" },
        ],
      },
      {
        headers: {
          ...HEADERS,
          "Cache-Control": "public, max-age=300",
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
