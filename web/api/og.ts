/**
 * GET /api/og?kind=post|board&key=<id|slug> — the preview image a shared link
 * shows (api/share.ts points og:image here). Draws the product's logo, name and
 * the post's title (api/_lib/ogCard.ts). Anything it can't find or draw falls
 * back to the site-wide /og.png, so a preview never shows a broken image.
 */
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { OG_HEIGHT, OG_WIDTH, ogCard } from './_lib/ogCard.js';
import { cardData } from './_lib/ogData.js';
import { SITE } from './_lib/shareMeta.js';

/** Falls back to the site image; the reason rides in a header so a failed draw is visible from outside. */
const fallback = (reason: string) =>
  new Response(null, { status: 302, headers: { location: `${SITE}/og.png`, 'x-og-fallback': reason.replace(/[^\x20-\x7e]/g, '').slice(0, 200), 'cache-control': 'public, max-age=300, s-maxage=300' } });

let fonts: Promise<Array<{ name: string; data: ArrayBuffer; weight: 500 | 700; style: 'normal' }>> | null = null;
function loadFonts() {
  fonts ??= Promise.all(
    ([500, 700] as const).map(async (weight) => {
      const file = `jakarta-${weight}.ttf`;
      // The deployed function's working directory varies; try the project root, then next to this file.
      const buf = await readFile(join(process.cwd(), 'api', '_fonts', file)).catch(() =>
        readFile(fileURLToPath(new URL(`./_fonts/${file}`, import.meta.url))),
      );
      return { name: 'Jakarta', data: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer, weight, style: 'normal' as const };
    }),
  ).catch((e: unknown) => {
    fonts = null;
    throw e;
  });
  return fonts;
}

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const data = await cardData(url.searchParams.get('kind') ?? '', url.searchParams.get('key') ?? '');
    if (!data) return fallback('not-found');
    // @vercel/og@1.0.3's dist/index.node.js + yoga.wasm Emscripten glue expect CJS
    // globals (`require`, `__dirname`, `__filename`) when loaded under ESM ("type": "module").
    const req = createRequire(import.meta.url);
    const ogEntry = req.resolve('@vercel/og');
    const g = globalThis as Record<string, unknown>;
    g.require ??= req;
    g.__filename ??= ogEntry;
    g.__dirname ??= dirname(ogEntry);
    const { ImageResponse } = await import('@vercel/og');
    const image = new ImageResponse(ogCard(data) as unknown as ConstructorParameters<typeof ImageResponse>[0], {
      width: OG_WIDTH,
      height: OG_HEIGHT,
      fonts: await loadFonts(),
      headers: { 'cache-control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' },
    });
    // Render now, so a drawing failure falls back instead of sending a broken image.
    const body = await image.arrayBuffer();
    return new Response(body, { status: 200, headers: image.headers });
  } catch (e) {
    return fallback(e instanceof Error ? `${e.name}: ${e.message}` : 'error');
  }
}

/** Some link unfurlers check the image with HEAD before fetching it. */
export async function HEAD(request: Request): Promise<Response> {
  const res = await GET(request);
  return new Response(null, { status: res.status, headers: res.headers });
}
