import type { Plugin } from 'vite-plus';

/** Vitest analyzes template imports as file globs; browser ESM requests emitted .js. */
export function dnTestResolution(): Plugin {
  return {
    name: 'dn-test-resolution',
    enforce: 'pre',
    transform(source, id) {
      if (!process.env.VITEST || !/[/\\]dn[/\\]index\.ts$/.test(id)) return;
      return source.replace('`./guide/${id}.js`', '`./guide/${id}.ts`');
    },
  };
}
