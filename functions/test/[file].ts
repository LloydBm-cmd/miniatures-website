import { GLB_GZIP_B64 } from "./_glb-data";
import { POSTER_B64 } from "./_poster-data";

// Serves the OpenSea GLB test assets at stable public URLs:
//   /test/miniature-blue-cap-test.glb  (model/gltf-binary)
//   /test/miniature-blue-cap-poster.png (image/png)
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
  if (file === "miniature-blue-cap-poster.png") {
    const body = decodeBase64(POSTER_B64);
    return new Response(body as BodyInit, {
      headers: { ...HEADERS, "Content-Type": "image/png" },
    });
  }
  return new Response("Not found", { status: 404, headers: HEADERS });
}
