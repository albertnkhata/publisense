import { createHash } from 'node:crypto';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// App client. Contract in docs/foundation.md.
// 1. Vercel serves dist/404.html, with a real 404 status, for any URL that no
//    file or rewrite in vercel.json matches. It is the app itself, which then
//    renders its NotFound page.
// 2. Stamp dist/sw.js and dist/index.html with a content-only build hash so
//    only real frontend changes produce a byte-different worker, and fresh
//    network-first page loads can tell they already match a waiting worker.
const postBuildAssets = (): Plugin => ({
  name: 'publisense-post-build',
  apply: 'build',
  closeBundle() {
    const out = fileURLToPath(new URL('./dist/', import.meta.url));
    const htmlPath = `${out}index.html`;
    const swPath = `${out}sw.js`;
    const html = readFileSync(htmlPath, 'utf8');
    const swSrc = readFileSync(swPath, 'utf8');
    const stamp = createHash('sha256').update(html).update(swSrc).digest('hex').slice(0, 8);
    const version = `v1-${stamp}`;
    const stampedHtml = html.replace('</head>', `    <meta name="app-version" content="${version}" />\n  </head>`);
    writeFileSync(htmlPath, stampedHtml);
    copyFileSync(htmlPath, `${out}app.html`);
    copyFileSync(htmlPath, `${out}404.html`);
    writeFileSync(swPath, swSrc.replace("const VERSION = 'v1';", `const VERSION = '${version}';`));
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), postBuildAssets()],
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/react-router/') ||
            id.includes('node_modules/scheduler/') ||
            id.includes('node_modules/@tanstack/')
          ) {
            return 'react-vendor';
          }
          if (id.includes('node_modules/')) return 'vendor';
          if (id.includes('/src/pages/Admin')) return 'admin';
          if (id.includes('/src/manage/')) return 'manage';
        },
      },
    },
  },
});
