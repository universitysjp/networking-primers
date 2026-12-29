import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { transformWithOxc, type Plugin } from 'vite-plus';

const RAW_ROOTS = [
  { prefix: '/dn', sourceDir: 'src/lessons/networking/dn', outputDir: 'dn' },
  { prefix: '/utils', sourceDir: 'src/lessons/networking/utils', outputDir: 'utils' },
] as const;

const MIME_TYPES: Readonly<Record<string, string>> = {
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

function isWithinRoot(root: string, target: string): boolean {
  const relativePath = relative(root, target);
  return (
    relativePath === '' ||
    (relativePath !== '..' && !relativePath.startsWith(`..${sep}`) && !isAbsolute(relativePath))
  );
}

/**
 * Serve DN and utility modules as raw browser modules. DN has optional,
 * non-analyzable imports, so it must keep the same file layout in dev and build.
 */
function serveRawModules(projectRoot: string): Plugin {
  const roots = RAW_ROOTS.map(({ prefix, sourceDir }) => {
    const path = resolve(projectRoot, sourceDir);
    // Missing roots are valid in partial checkouts; requests then return 404.
    return { prefix, root: existsSync(path) ? realpathSync(path) : path };
  });

  return {
    name: 'atlas-serve-raw-modules',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const method = req.method ?? 'GET';
        if (method !== 'GET' && method !== 'HEAD') {
          next();
          return;
        }
        const pathname = (req.url ?? '').split('?')[0] ?? '';
        const match = roots.find(
          ({ prefix }) => pathname === prefix || pathname.startsWith(`${prefix}/`),
        );
        if (!match) {
          next();
          return;
        }

        let requestedPath = pathname.slice(match.prefix.length).replace(/^\/+/, '');
        try {
          requestedPath = decodeURIComponent(requestedPath);
        } catch {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end('Bad request');
          return;
        }

        let filePath = resolve(match.root, requestedPath || 'index.js');
        if (filePath.endsWith('.js') && !existsSync(filePath)) {
          const typedPath = `${filePath.slice(0, -3)}.ts`;
          if (existsSync(typedPath)) filePath = typedPath;
        }
        if (!isWithinRoot(match.root, filePath)) {
          res.statusCode = 403;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end('Forbidden');
          return;
        }

        try {
          let target = filePath;
          if (statSync(target).isDirectory()) target = resolve(target, 'index.js');
          target = realpathSync(target);
          if (!isWithinRoot(match.root, target)) {
            res.statusCode = 403;
            res.setHeader('Content-Type', 'text/plain; charset=utf-8');
            res.end('Forbidden');
            return;
          }

          const body = target.endsWith('.ts')
            ? Buffer.from((await transformWithOxc(readFileSync(target, 'utf8'), target)).code)
            : readFileSync(target);
          res.statusCode = 200;
          res.setHeader(
            'Content-Type',
            target.endsWith('.ts')
              ? MIME_TYPES['.js']!
              : (MIME_TYPES[extname(target).toLowerCase()] ?? 'text/plain; charset=utf-8'),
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

async function emitTypedModules(source: string, output: string): Promise<void> {
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    const sourcePath = resolve(source, entry.name);
    const outputPath = resolve(output, entry.name);
    if (entry.isDirectory()) {
      await emitTypedModules(sourcePath, outputPath);
    } else if (entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')) {
      const jsSource = sourcePath.slice(0, -3) + '.js';
      if (existsSync(jsSource)) continue;
      const outputFile = outputPath.slice(0, -3) + '.js';
      mkdirSync(output, { recursive: true });
      const result = await transformWithOxc(readFileSync(sourcePath, 'utf8'), sourcePath);
      writeFileSync(outputFile, result.code);
    }
  }
}

/** Copy runtime modules, compiling TypeScript into matching browser JS paths. */
function copyRawModules(projectRoot: string, outputDir: string): Plugin {
  return {
    name: 'atlas-copy-raw-modules',
    apply: 'build',
    async closeBundle() {
      for (const { sourceDir, outputDir: publicDir } of RAW_ROOTS) {
        const source = resolve(projectRoot, sourceDir);
        if (!existsSync(source)) continue;
        cpSync(source, resolve(outputDir, publicDir), {
          recursive: true,
          filter: (path) => !path.endsWith('.DS_Store') && !path.endsWith('.ts'),
        });
        await emitTypedModules(source, resolve(outputDir, publicDir));
      }
    },
  };
}

export function rawModulePlugins(
  projectRoot: string,
  outputDir = resolve(projectRoot, 'dist'),
): Plugin[] {
  return [serveRawModules(projectRoot), copyRawModules(projectRoot, outputDir)];
}
