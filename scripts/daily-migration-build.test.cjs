const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

// Generate this artifact with `yarn build --manifest` before running these checks.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../build/.vite/manifest.json'), 'utf8'),
);

test('production startup loads no deferred app, Firebase, Ant Design, or game chunks', () => {
  const visited = new Set();
  function visit(key) {
    if (visited.has(key)) return;
    visited.add(key);
    assert(
      key === 'index.html' || /(?:bootstrap-vendor|rolldown-runtime)-/.test(key),
      `Unexpected eager production chunk: ${key}`,
    );
    assert(manifest[key], `Missing production chunk: ${key}`);
    for (const dependency of manifest[key].imports ?? []) visit(dependency);
  }
  visit('index.html');
  assert(visited.size > 1);
  assert.equal(manifest['src/FullApp.tsx'].isDynamicEntry, true);
  assert(manifest['index.html'].dynamicImports.includes('src/FullApp.tsx'));
});
