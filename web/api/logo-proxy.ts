/**
 * Same-origin proxy for admin Logo URL uploads: fetches a square icon from an
 * allow-listed HTTPS avatar host so client-side uploadBoardLogo() avoids CORS
 * and service-worker fetch blocks. Strictly allow-listed (no open SSRF).
 */
interface Req { query?: Record<string, string | string[] | undefined> }
interface Res {
  status(code: number): Res;
  setHeader(k: string, v: string): void;
  send(body: Buffer | string): void;
}

const ALLOWED_HOSTS = new Set(['avatars.githubusercontent.com', 'raw.githubusercontent.com', 'is1-ssl.mzstatic.com']);
const MAX_BYTES = 1048576;

export default async function handler(req: Req, res: Res): Promise<void> {
  const raw = req.query?.url;
  const target = ((Array.isArray(raw) ? raw[0] : raw) ?? '').trim();
  let parsed: URL;
  try {
    parsed = new URL(target);
  } catch {
    res.status(400).send('Invalid URL');
    return;
  }
  if (parsed.protocol !== 'https:' || !ALLOWED_HOSTS.has(parsed.hostname)) {
    res.status(403).send('Host not allowed');
    return;
  }
  try {
    const upstream = await fetch(parsed.toString(), { signal: AbortSignal.timeout(6000) });
    if (!upstream.ok) {
      res.status(502).send(`Upstream HTTP ${upstream.status}`);
      return;
    }
    const ctype = ((upstream.headers.get('content-type') ?? '').split(';')[0] ?? '').trim().toLowerCase();
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(ctype)) {
      res.status(415).send(`Unsupported image type: ${ctype}`);
      return;
    }
    const buf = Buffer.from(await upstream.arrayBuffer());
    if (buf.byteLength === 0 || buf.byteLength > MAX_BYTES) {
      res.status(413).send('Image size out of bounds');
      return;
    }
    res.setHeader('Content-Type', ctype);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.status(200).send(buf);
  } catch {
    res.status(502).send('Upstream fetch failed');
  }
}
