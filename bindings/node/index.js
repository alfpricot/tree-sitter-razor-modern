import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));

const binding =
  typeof process.versions.bun === 'string'
    ? // Support `bun build --compile` by being statically analyzable enough to find the .node file at build-time
      await import(
        `${root}/prebuilds/${process.platform}-${process.arch}/tree-sitter-razor-modern.node`
      )
    : (await import('node-gyp-build')).default(root);

try {
  const nodeTypes = await import(`${root}/src/node-types.json`, { with: { type: 'json' } });
  binding.nodeTypeInfo = nodeTypes.default;
} catch {
  // the published package always ships node-types.json; a copy without it leaves nodeTypeInfo unset.
}

const queries = [
  ['HIGHLIGHTS_QUERY', `${root}/queries/highlights.scm`],
  ['INJECTIONS_QUERY', `${root}/queries/injections.scm`],
];

for (const [prop, path] of queries) {
  Object.defineProperty(binding, prop, {
    configurable: true,
    enumerable: true,
    get() {
      delete binding[prop];
      try {
        binding[prop] = readFileSync(path, 'utf8');
      } catch {
        // The query file is optional; the property stays undefined if it's missing.
      }
      return binding[prop];
    },
  });
}

export default binding;
