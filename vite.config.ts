import { cpSync, existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { extname, relative as pathRelative, resolve, sep } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import solid from '@solidjs/vite-plugin';
import { defineConfig, type Plugin } from 'vite-plus';

const DN_MIME: Record<string, string> = {
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

const RAW_ROOTS: Array<{ prefix: string; dir: string }> = [
  { prefix: '/dn', dir: 'dn' },
  { prefix: '/shared', dir: 'shared' },
];

/**
 * DN is authored as raw browser ES modules (dn/index.js uses non-analyzable
 * dynamic imports to skip optional lesson modules) and imports the shared icon
 * primitive via ../shared/icons.js. Copying both folders verbatim and serving
 * them raw in dev keeps dev identical to production: Vite never fails while an
 * optional DN module is missing, and every relative import resolves in dist.
 */
function serveRawModules(): Plugin {
  const roots = RAW_ROOTS.map((entry) => ({
    prefix: entry.prefix,
    root: realpathSync(resolve(import.meta.dirname, entry.dir)),
  }));
  return {
    name: 'atlas-serve-raw-modules',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const method = req.method ?? 'GET';
        if (method !== 'GET' && method !== 'HEAD') {
          next();
          return;
        }
        const rawUrl = req.url ?? '';
        const pathname = rawUrl.split('?')[0] ?? '';
        const match = roots.find(
          (entry) => pathname === entry.prefix || pathname.startsWith(`${entry.prefix}/`),
        );
        if (!match) {
          next();
          return;
        }
        let relative = pathname.slice(match.prefix.length).replace(/^\/+/, '');
        try {
          relative = decodeURIComponent(relative);
        } catch {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end('Bad request');
          return;
        }
        let filePath = resolve(match.root, relative || 'index.js');
        const rootPrefix = match.root.endsWith(sep) ? match.root : `${match.root}${sep}`;
        if (filePath !== match.root && !filePath.startsWith(rootPrefix)) {
          res.statusCode = 403;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end('Forbidden');
          return;
        }
        let target = filePath;
        try {
          if (statSync(target).isDirectory()) target = resolve(target, 'index.js');
          target = realpathSync(target);
          const targetRelative = pathRelative(match.root, target);
          if (
            targetRelative === '..' ||
            targetRelative.startsWith(`..${sep}`) ||
            resolve(match.root, targetRelative) !== target
          ) {
            res.statusCode = 403;
            res.setHeader('Content-Type', 'text/plain; charset=utf-8');
            res.end('Forbidden');
            return;
          }
          const body = readFileSync(target);
          res.statusCode = 200;
          res.setHeader(
            'Content-Type',
            DN_MIME[extname(target).toLowerCase()] ?? 'text/plain; charset=utf-8',
          );
          res.setHeader('Cache-Control', 'no-store');
          res.setHeader('Content-Length', String(body.length));
          if (method === 'HEAD') res.end();
          else res.end(body);
        } catch {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end('Not found');
        }
      });
    },
  };
}

/**
 * Copy raw runtime modules (dn/ and shared/) beside the bundled app. Missing
 * folders are a no-op so partial checkouts still build.
 */
function copyRawModules(): Plugin {
  return {
    name: 'atlas-copy-raw-modules',
    apply: 'build',
    closeBundle() {
      for (const entry of RAW_ROOTS) {
        const source = resolve(import.meta.dirname, entry.dir);
        if (!existsSync(source)) continue;
        cpSync(source, resolve(import.meta.dirname, 'dist', entry.dir), {
          recursive: true,
          filter: (path) => !path.endsWith('.DS_Store'),
        });
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [serveRawModules(), solid(), tailwindcss(), copyRawModules()],
  optimizeDeps: { exclude: ['@ui-sdk/core'] },
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
  build: {
    target: 'es2022',
    sourcemap: false,
  },
  lint: {
    ignorePatterns: ['dist/**', '.firecrawl/**', 'dn/**'],
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
  fmt: {
    singleQuote: true,
    semi: true,
    printWidth: 100,
    ignorePatterns: ['dist/**', '.firecrawl/**', 'dn/**', 'bun.lock'],
  },
  test: {
    environment: 'happy-dom',
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
  },
});
