// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { renderRoute } from '../prerender';

describe('build-time prerendering', () => {
  it('renders crawlable HTML for / in Node', async () => {
    const html = await renderRoute('/');
    expect(html).toContain('What’s broken, wanted, and');
    expect(html).toContain('shipping');
    expect(html).toContain('Open feedback boards for the tools you rely on.');
    expect(html).toContain('Building one of these products?');
    expect(html).toContain('href="/about"');
  });

  it('renders crawlable HTML for /about in Node', async () => {
    const html = await renderRoute('/about');
    expect(html).toContain('About Publisense');
    expect(html).toContain('Share &amp; rank feedback');
    expect(html).toContain('Teams prove ownership');
    expect(html).toContain('Follow real progress');
  });
});
