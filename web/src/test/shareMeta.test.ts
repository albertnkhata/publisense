import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { applyMeta, boardMeta, DEFAULT_TITLE, hubMeta, isCrawler, postMeta, PRERENDER_END, PRERENDER_START, shareTarget, userMeta } from '../../api/_lib/shareMeta';
import { slowDown } from '../api/posts';

const html = readFileSync(resolve(__dirname, '../../index.html'), 'utf8');

describe('link previews', () => {
  it('ships site-wide share tags with the descriptive home title and 1200x630 image', () => {
    expect(html).toContain(`<title>${DEFAULT_TITLE}</title>`);
    expect(html).toContain(`<meta property="og:title" content="${DEFAULT_TITLE}" />`);
    expect(html).toContain(`<meta name="twitter:title" content="${DEFAULT_TITLE}" />`);
    expect(html).toContain('<meta property="og:image" content="https://publisense.app/og.png?v=2" />');
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />');
  });

  it('only rewrites for crawlers', () => {
    expect(isCrawler('Twitterbot/1.0')).toBe(true);
    expect(isCrawler('WhatsApp/2.23.20.0 A')).toBe(true);
    expect(isCrawler('Slackbot-LinkExpanding 1.0')).toBe(true);
    expect(isCrawler('Mozilla/5.0 (Linux; Android 14; Pixel 7 Pro) Chrome/129 Mobile Safari/537.36')).toBe(false);
  });

  it('knows which pages preview a record', () => {
    expect(shareTarget('/b/cursor')).toEqual({ kind: 'board', key: 'cursor' });
    expect(shareTarget('/h/figma/')).toEqual({ kind: 'hub', key: 'figma' });
    expect(shareTarget('/b/cursor/manage')).toBeNull();
    expect(shareTarget('/post/not-a-uuid')).toBeNull();
    expect(shareTarget('/post/3f2b1c9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f')?.kind).toBe('post');
  });

  it('rewrites title, description, url and escapes', () => {
    const out = applyMeta(html, boardMeta({ slug: 'cursor', name: 'Cursor "AI"', tagline: 'The AI code editor' }));
    expect(out).toContain('<title>Cursor &quot;AI&quot; feedback · Publisense</title>');
    expect(out).toContain('<meta property="og:url" content="https://publisense.app/b/cursor" />');
    expect(out).toContain('<link rel="canonical" href="https://publisense.app/b/cursor" />');
    expect(out).toMatch(/og:description" content="The AI code editor\. See what people/);
    expect(out).toMatch(/<meta property="og:image" content="https:\/\/publisense\.app\/api\/og\?kind=board&amp;key=cursor&amp;v=[a-z0-9]+" \/>/);
    expect(out).toMatch(/<meta name="twitter:image" content="https:\/\/publisense\.app\/api\/og\?kind=board/);
    expect(out).toContain('og:image:alt" content="Cursor &quot;AI&quot; on Publisense"');
  });

  it('gives each post its own preview image, versioned by title and status', () => {
    const a = postMeta({ id: 'p1', title: 'Dark mode', status: 'open', board: { name: 'Linear' } });
    const b = postMeta({ id: 'p1', title: 'Dark mode', status: 'planned', board: { name: 'Linear' } });
    expect(a.image?.path).toMatch(/^\/api\/og\?kind=post&key=p1&v=[a-z0-9]+$/);
    expect(a.image?.alt).toBe('Dark mode · Linear');
    expect(a.image?.path).not.toBe(b.image?.path);
    expect(applyMeta(html, a)).toContain('og:image" content="https://publisense.app/api/og?kind=post&amp;key=p1');
  });

  it('previews a person with their name, bio and own image', () => {
    expect(shareTarget('/u/@Albert_N')).toEqual({ kind: 'user', key: 'albert_n' });
    expect(shareTarget('/u/no')).toBeNull();
    const out = applyMeta(html, userMeta({ handle: 'albert_n', name: 'Albert N', bio: 'Builds things.' }));
    expect(out).toContain('<title>Albert N (@albert_n) · Publisense</title>');
    expect(out).toContain('og:description" content="Builds things."');
    expect(out).toContain('og:url" content="https://publisense.app/u/albert_n"');
    expect(out).toContain('og:image" content="https://publisense.app/api/og?kind=user&amp;key=albert_n');
    expect(userMeta({ handle: 'bob_1', name: '', bio: '' }).title).toBe('@bob_1 · Publisense');
  });

  it('keeps the site image for hubs', () => {
    const out = applyMeta(html, hubMeta({ slug: 'figma', name: 'Figma' }));
    expect(out).toContain('og:image" content="https://publisense.app/og.png?v=2"');
  });

  it('clips long post bodies', () => {
    const m = postMeta({ id: 'x', title: 'Dark mode', body: 'a '.repeat(300), board: { name: 'Linear' } });
    expect(m.title).toBe('Dark mode · Linear · Publisense');
    expect(m.description.length).toBeLessThanOrEqual(200);
    expect(m.description.endsWith('…')).toBe(true);
  });
});

describe('rate limit words', () => {
  it('says short break or tomorrow', () => {
    expect(slowDown({ hint: 'short' }, 'posts')).toMatch(/short break/);
    expect(slowDown({ hint: 'day' }, 'upvotes')).toBe('You’ve hit today’s limit for upvotes. Try again tomorrow.');
  });
});

describe('merged post previews (0043)', () => {
  it('a merged post keeps its own page but points canonical and og:url at the surviving post', () => {
    const m = postMeta({
      id: 'dup',
      title: 'Composer drops edits',
      body: 'old body',
      board: { name: 'Cursor' },
      status: 'merged',
      merged_into: 'orig',
      merged: { id: 'orig', title: 'Caret lost after rebase' },
    });
    expect(m.path).toBe('/post/dup');
    expect(m.canonicalPath).toBe('/post/orig');
    expect(m.description).toBe('Merged into “Caret lost after rebase”. Votes and followers moved there.');
    const out = applyMeta(html, m);
    expect(out).toContain('<link rel="canonical" href="https://publisense.app/post/orig" />');
    expect(out).toContain('<meta property="og:url" content="https://publisense.app/post/orig" />');
  });

  it('a live post is its own canonical', () => {
    const m = postMeta({ id: 'p1', title: 'Dark mode', status: 'open', merged_into: null });
    expect(m.canonicalPath).toBeUndefined();
    expect(applyMeta(html, m)).toContain('<link rel="canonical" href="https://publisense.app/post/p1" />');
  });
});

describe('prerendering & crawler body fallback', () => {
  it('replaces a prerendered homepage block with entity-specific semantic HTML', () => {
    const prerendered = html.replace('<div id="root"></div>', `<div id="root">${PRERENDER_START}<main><h1>Find any product.</h1><div>nested</div></main>${PRERENDER_END}</div>`);
    const out = applyMeta(prerendered, boardMeta({ slug: 'cursor', name: 'Cursor', tagline: 'The AI code editor' }));
    expect(out).not.toContain('Find any product.');
    expect(out).toContain('<main><h1>Cursor feedback · Publisense</h1><p>The AI code editor.');
  });

  it('injects semantic HTML into an empty #root for crawlers', () => {
    const out = applyMeta(html, postMeta({ id: 'p1', title: 'Export $100 invoices', body: 'Need CSV export', board: { name: 'Stripe' } }));
    expect(out).toContain('<div id="root"><main><h1>Export $100 invoices · Stripe · Publisense</h1><p>Need CSV export</p></main></div>');
  });
});
