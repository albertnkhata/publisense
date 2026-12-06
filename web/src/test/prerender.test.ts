// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { renderRoute } from '../prerender';

describe('build-time prerendering', () => {
  it('renders crawlable HTML for / in Node', async () => {
    const html = await renderRoute('/');
    expect(html).toContain('Find any product.');
    expect(html).toContain('Shape what');
    expect(html).toContain('ships');
    expect(html).toContain('Public feedback boards for the products you use.');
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

  it('renders crawlable HTML for /teams in Node', async () => {
    const html = await renderRoute('/teams');
    expect(html).toContain('Turn public feedback into');
    expect(html).toContain('shipped');
    expect(html).toContain('Domain-verified teams');
    expect(html).toContain('Prove ownership in under a minute');
    expect(html).toContain('Claim your product');
  });
});
