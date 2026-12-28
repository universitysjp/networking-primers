import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { rawModulePlugins } from '../build/raw-modules';

type Request = { method?: string; url?: string };
type Response = {
  statusCode: number;
  headers: Record<string, string>;
  body?: Buffer | string;
  setHeader(name: string, value: string): void;
  end(body?: Buffer | string): void;
};
type Middleware = (req: Request, res: Response, next: () => void) => void;

const tempRoots: string[] = [];

function tempRoot(): string {
  const path = mkdtempSync(join(tmpdir(), 'raw-modules-'));
  tempRoots.push(path);
  return path;
}

function serveHandler(projectRoot: string): Middleware {
  const [plugin] = rawModulePlugins(projectRoot);
  let handler: Middleware | undefined;
  const server = { middlewares: { use: (middleware: Middleware) => (handler = middleware) } };
  (plugin.configureServer as unknown as (server: typeof server) => void)(server);
  if (!handler) throw new Error('raw module middleware was not registered');
  return handler;
}

function request(handler: Middleware, url: string, method = 'GET') {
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
  handler({ method, url }, response, () => (passedThrough = true));
  return { response, passedThrough };
}

afterEach(() => {
  for (const path of tempRoots.splice(0)) rmSync(path, { recursive: true, force: true });
});

describe('raw module build plugins', () => {
  it('serves raw files, blocks symlink escapes, and treats missing roots as 404', () => {
    const root = tempRoot();
    mkdirSync(join(root, 'dn'));
    writeFileSync(join(root, 'dn', 'index.js'), 'export const lessons = [];');
    const outside = join(root, 'private.js');
    writeFileSync(outside, 'private');
    symlinkSync(outside, join(root, 'dn', 'outside.js'));

    const handler = serveHandler(root);
    const result = request(handler, '/dn/index.js?raw=1');
    expect(result.response.statusCode).toBe(200);
    expect(result.response.body?.toString()).toBe('export const lessons = [];');
    expect(result.response.headers['Content-Type']).toBe('text/javascript; charset=utf-8');
    expect(request(handler, '/dn/outside.js').response.statusCode).toBe(403);
    expect(request(handler, '/shared/icons.js').response.statusCode).toBe(404);
  });

  it('copies present raw roots and skips absent roots and .DS_Store files', () => {
    const root = tempRoot();
    const output = join(root, 'output');
    mkdirSync(join(root, 'shared'));
    writeFileSync(join(root, 'shared', 'icons.js'), 'export const icon = () => null;');
    writeFileSync(join(root, 'shared', '.DS_Store'), 'ignore');
    const [, plugin] = rawModulePlugins(root, output);

    (plugin.closeBundle as unknown as () => void)();

    expect(readFileSync(join(output, 'shared', 'icons.js'), 'utf8')).toBe(
      'export const icon = () => null;',
    );
    expect(() => readFileSync(join(output, 'shared', '.DS_Store'))).toThrow();
    expect(() => readFileSync(join(output, 'dn', 'index.js'))).toThrow();
  });
});
