import { GLB_GZIP_B64 } from "./_glb-data";
import { POSTER_B64 } from "./_poster-data";
import { PLAYER_HTML } from "./_player-data";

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

const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "public, max-age=86400",
  "X-Content-Type-Options": "nosniff",
};

export async function onRequestGet(context: {
  params: { file?: string | string[] };
  request: Request;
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
      headers: { ...HEADERS, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" },
    });
  }
  const tokenMatch = file?.match(/^(\d+)(\.json)?$/);
  if (tokenMatch) {
    const tokenId = Number.parseInt(tokenMatch[1] as string, 10);
    const rarity = testRarity(tokenId);
    return Response.json(
      {
        name: `Miniatures #${tokenId}`,
        description:
          `Miniatures 3D interactive reveal test on the old collection. Blue face cap Miniature, no visor, no bandana, solid clothes. TEST rarity rank #${rarity.rank} of 178, trait score ${rarity.score}. Test asset only, not final 3,333 collection art, rarity or traits.`,
        image: "https://miniaturearts.xyz/test/miniature-blue-cap-poster.png",
        animation_url: `https://miniaturearts.xyz/test/player.html?token=${tokenId}`,
        external_url: "https://miniaturearts.xyz",
        attributes: [
          { trait_type: "TEST Rarity Rank", value: rarity.rank, display_type: "number", max_value: 178 },
          { trait_type: "TEST Trait Score", value: rarity.score, display_type: "number" },
          { trait_type: "TEST Rarity Tier", value: rarity.tier },
          { trait_type: "Headwear", value: "Blue face cap" },
          { trait_type: "Eyes", value: "Glowing" },
          { trait_type: "Earring", value: "Gold" },
          { trait_type: "Mouth", value: "Pipe" },
          { trait_type: "Outfit", value: "Solid jacket" },
          { trait_type: "TEST Aura", value: rarity.aura },
          { trait_type: "Background", value: "Green spot" },
          { trait_type: "Eyewear", value: "None" },
          { trait_type: "Bandana", value: "None" },
          { trait_type: "Format", value: "Interactive HTML 3D test" },
        ],
      },
      {
        headers: {
          ...HEADERS,
          // Short cache so metadata refreshes after baseURI changes land fast.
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
