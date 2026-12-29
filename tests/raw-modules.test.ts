import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { rawModulePlugins } from '../tools/build/raw-modules';

type Request = { method?: string; url?: string };
type Response = {
  statusCode: number;
  headers: Record<string, string>;
  body?: Buffer | string;
  setHeader(name: string, value: string): void;
  end(body?: Buffer | string): void;
};
type Middleware = (req: Request, res: Response, next: () => void) => Promise<void>;

const tempRoots: string[] = [];

function tempRoot(): string {
  const path = mkdtempSync(join(tmpdir(), 'raw-modules-'));
  tempRoots.push(path);
  return path;
}

function serveHandler(projectRoot: string): Middleware {
  const [plugin] = rawModulePlugins(projectRoot);
  if (!plugin) throw new Error('raw module plugin was not created');
  let handler: Middleware | undefined;
  const server = { middlewares: { use: (middleware: Middleware) => (handler = middleware) } };
  (plugin.configureServer as unknown as (value: typeof server) => void)(server);
  if (!handler) throw new Error('raw module middleware was not registered');
  return handler;
}

async function request(handler: Middleware, url: string, method = 'GET') {
  const response: Response = {
    statusCode: 0,
    headers: {},
    setHeader(name, value) {
      this.headers[name] = value;
    },
    end(body) {
      this.body = body;
    },
  };
  let passedThrough = false;
  await handler({ method, url }, response, () => (passedThrough = true));
  return { response, passedThrough };
}

afterEach(() => {
  for (const path of tempRoots.splice(0)) rmSync(path, { recursive: true, force: true });
});

describe('raw module build plugins', () => {
  it('serves raw and typed modules, blocks symlink escapes, and treats missing roots as 404', async () => {
    const root = tempRoot();
    mkdirSync(join(root, 'src', 'lessons', 'networking', 'dn'), { recursive: true });
    writeFileSync(
      join(root, 'src', 'lessons', 'networking', 'dn', 'index.js'),
      'export const lessons = [];',
    );
    writeFileSync(
      join(root, 'src', 'lessons', 'networking', 'dn', 'typed.ts'),
      'export const answer: number = 42;',
    );
    const outside = join(root, 'private.js');
    writeFileSync(outside, 'private');
    symlinkSync(outside, join(root, 'src', 'lessons', 'networking', 'dn', 'outside.js'));

    const handler = serveHandler(root);
    const result = await request(handler, '/dn/index.js?raw=1');
    expect(result.response.statusCode).toBe(200);
    expect(result.response.body?.toString()).toBe('export const lessons = [];');
    expect(result.response.headers['Content-Type']).toBe('text/javascript; charset=utf-8');
    const typed = await request(handler, '/dn/typed.js');
    expect(typed.response.statusCode).toBe(200);
    expect(typed.response.body?.toString()).toContain('answer = 42');
    expect(typed.response.headers['Content-Type']).toBe('text/javascript; charset=utf-8');
    expect((await request(handler, '/dn/outside.js')).response.statusCode).toBe(403);
    expect((await request(handler, '/utils/diagram-icons.js')).response.statusCode).toBe(404);
  });

  it('serves the actual DN entry, lesson, guide and shared utility after relocation', async () => {
    const handler = serveHandler(resolve(import.meta.dirname, '..'));
    for (const path of [
      '/dn/index.js',
      '/dn/lan.js',
      '/dn/guide/lan.js',
      '/utils/diagram-icons.js',
      '/utils/motion.js',
    ]) {
      const { response } = await request(handler, path);
      expect(response.statusCode, path).toBe(200);
      expect(response.headers['Content-Type'], path).toBe('text/javascript; charset=utf-8');
      expect(response.body?.toString().length, path).toBeGreaterThan(0);
    }
  });

  it('copies raw files and compiles TypeScript to browser JS paths', async () => {
    const root = tempRoot();
    const output = join(root, 'output');
    const dn = join(root, 'src', 'lessons', 'networking', 'dn');
    mkdirSync(join(root, 'src', 'lessons', 'networking', 'utils'), { recursive: true });
    mkdirSync(join(dn, 'guide'), { recursive: true });
    writeFileSync(join(dn, 'index.ts'), 'export const lessons: unknown[] = [];');
    writeFileSync(join(dn, 'guide', 'sample.ts'), 'export const guide = { overview: {} };');
    writeFileSync(
      join(root, 'src', 'lessons', 'networking', 'utils', 'diagram-icons.js'),
      'export const icon = () => null;',
    );
    writeFileSync(join(root, 'src', 'lessons', 'networking', 'utils', '.DS_Store'), 'ignore');
    writeFileSync(
      join(root, 'src', 'lessons', 'networking', 'utils', 'typed.ts'),
      'export const answer: number = 42;',
    );
    const [, plugin] = rawModulePlugins(root, output);

    if (!plugin) throw new Error('copy plugin was not created');
    await (plugin.closeBundle as unknown as () => Promise<void>)();

    expect(readFileSync(join(output, 'utils', 'diagram-icons.js'), 'utf8')).toBe(
      'export const icon = () => null;',
    );
    expect(readFileSync(join(output, 'utils', 'typed.js'), 'utf8')).toContain('answer = 42');
    expect(() => readFileSync(join(output, 'utils', 'typed.ts'))).toThrow();
    expect(() => readFileSync(join(output, 'utils', '.DS_Store'))).toThrow();
    expect(readFileSync(join(output, 'dn', 'index.js'), 'utf8')).toContain('lessons = []');
    expect(readFileSync(join(output, 'dn', 'guide', 'sample.js'), 'utf8')).toContain('guide =');
    expect(() => readFileSync(join(output, 'dn', 'index.ts'))).toThrow();
  });
});
