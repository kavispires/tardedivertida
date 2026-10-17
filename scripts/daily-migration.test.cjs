const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const ROOT = path.resolve(__dirname, '..');
const BASE = 'https://www.kavispires.com/tardedivertida/';

function loadModule(relativePath, overrides = {}, globals = {}) {
  const filename = path.join(ROOT, relativePath);
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;
  const module = { exports: {} };
  const context = {
    module,
    exports: module.exports,
    URL,
    require: (name) => {
      if (Object.hasOwn(overrides, name)) return overrides[name];
      if (['react', 'react/jsx-runtime'].includes(name)) return require(name);
      throw new Error(`Unexpected dependency loaded: ${name}`);
    },
    ...globals,
  };
  vm.runInNewContext(output, context, { filename });
  return module.exports;
}

const helpers = loadModule('src/utils/dailyMigration.ts');
const url = (suffix) => new URL(suffix, BASE);

test('only exact Daily route segments are gated, including deep links', () => {
  for (const route of ['/daily', '/diario', '/daily/', '/diario/vitral', '/daily/games/vitral']) {
    assert.equal(helpers.isDailyUrl(url(`#${route}`)), true, route);
  }
  for (const route of ['/', '/login', '/me', '/daily-other', '/diarios', '/game/daily', '/DAILY']) {
    assert.equal(helpers.isDailyUrl(url(`#${route}`)), false, route);
  }
});

test('legacy opt-in accepts exactly true in either query location', () => {
  for (const suffix of [
    '?legacy=true#/diario',
    '#/daily?legacy=true',
    '?other=1#/diario/vitral?other=2&legacy=true',
    '?legacy=false#/daily?legacy=true',
  ]) {
    assert.equal(helpers.isLegacyUrl(url(suffix)), true, suffix);
  }
  for (const suffix of [
    '#/daily',
    '?legacy=false#/daily',
    '#/diario?legacy=TRUE',
    '#/daily?legacy=',
    '#/daily?legacy',
    '?legacy=1#/daily',
    '?notlegacy=true#/daily',
  ]) {
    assert.equal(helpers.isLegacyUrl(url(suffix)), false, suffix);
  }
});

test('legacy navigation preserves other parameters without mutating input URLs', () => {
  const previous = url('#/daily?legacy=true');
  const next = url('?campaign=launch#/diario/vitral?game=vitral#section');
  const result = helpers.preserveDailyLegacy(previous, next);
  assert.equal(result.searchParams.get('campaign'), 'launch');
  assert.equal(result.hash, '#/diario/vitral?game=vitral&legacy=true#section');
  assert.equal(next.hash, '#/diario/vitral?game=vitral#section');
});

test('legacy does not persist outside Daily, across origins, or over explicit opt-out', () => {
  const previous = url('#/daily?legacy=true');
  for (const next of [
    url('#/me'),
    url('#/diario?legacy=false'),
    url('?legacy=false#/diario'),
    url('#/diario?legacy='),
    url('#/daily'),
    new URL('https://example.com/#/daily/vitral'),
  ]) {
    assert.equal(helpers.preserveDailyLegacy(previous, next), next, next.href);
  }
  assert.equal(
    helpers.preserveDailyLegacy(url('#/daily'), url('#/diario')).hash,
    '#/diario',
  );
});

function fakeWindow(initialUrl) {
  let location = url(initialUrl);
  const listeners = new Map();
  const browser = {
    get location() {
      return location;
    },
    history: {
      state: null,
      pushState(data, _unused, next) {
        this.state = data;
        if (next != null) location = new URL(next, location);
      },
      replaceState(data, _unused, next) {
        this.state = data;
        if (next != null) location = new URL(next, location);
      },
    },
    addEventListener(name, callback) {
      listeners.set(name, callback);
    },
    removeEventListener(name, callback) {
      assert.equal(listeners.get(name), callback);
      listeners.delete(name);
    },
    navigate(next, event = 'hashchange') {
      location = url(next);
      listeners.get(event)?.();
    },
    listeners,
  };
  return browser;
}

function loadBootstrap(browser) {
  let subscribe;
  const notice = () => null;
  const { Bootstrap } = loadModule(
    'src/Bootstrap.tsx',
    {
      react: {
        ...React,
        useSyncExternalStore(listener, snapshot) {
          subscribe = listener;
          return snapshot();
        },
      },
      '@pages/Daily/DailyMigrationNotice': { DailyMigrationNotice: notice },
      './utils/dailyMigration': helpers,
    },
    { window: browser },
  );
  return { Bootstrap, notice, subscribe: () => subscribe };
}

test('gated startup renders only the notice without importing the full application', () => {
  for (const suffix of ['#/daily', '#/diario/vitral', '#/daily?legacy=false']) {
    const browser = fakeWindow(suffix);
    const { Bootstrap, notice } = loadBootstrap(browser);
    assert.equal(Bootstrap().type, notice);
  }
});

test('the entry point static import graph contains only service-free bootstrap modules', () => {
  const allowed = new Set([
    'src/index.tsx',
    'src/Bootstrap.tsx',
    'src/utils/dailyMigration.ts',
    'src/pages/Daily/DailyMigrationNotice.tsx',
    'src/reportWebVitals.ts',
  ]);
  const visited = new Set();
  function visit(relativePath) {
    if (visited.has(relativePath)) return;
    visited.add(relativePath);
    assert(allowed.has(relativePath), `Unexpected eager application module: ${relativePath}`);
    const filename = path.join(ROOT, relativePath);
    const source = ts.createSourceFile(filename, fs.readFileSync(filename, 'utf8'), ts.ScriptTarget.Latest);
    for (const statement of source.statements) {
      if (!ts.isImportDeclaration(statement) || statement.importClause?.isTypeOnly) continue;
      const name = statement.moduleSpecifier.text;
      if (['react', 'react-dom/client'].includes(name) || /\.(?:scss|svg)(?:\?url)?$/.test(name)) continue;
      const base = name.startsWith('@')
        ? path.join(ROOT, 'src', name.slice(1))
        : path.resolve(path.dirname(filename), name);
      const resolved = ['.ts', '.tsx'].map((extension) => base + extension).find(fs.existsSync);
      assert(resolved, `Unexpected eager dependency: ${name}`);
      visit(path.relative(ROOT, resolved));
    }
  }
  visit('src/index.tsx');
  assert.equal(visited.size, allowed.size);
});

test('normal routes and explicit legacy startup select the original application', () => {
  for (const suffix of ['#/', '#/me', '?legacy=true#/daily', '#/diario?legacy=true']) {
    const { Bootstrap } = loadBootstrap(fakeWindow(suffix));
    assert.equal(Bootstrap().type, React.Suspense);
  }
});

test('history updates preserve legacy, notify React, and allow explicit removal', () => {
  const browser = fakeWindow('#/daily?legacy=true');
  const originalPushState = browser.history.pushState;
  const originalReplaceState = browser.history.replaceState;
  const loaded = loadBootstrap(browser);
  loaded.Bootstrap();
  let notifications = 0;
  const unsubscribe = loaded.subscribe()(() => notifications++);

  browser.history.pushState({ key: 'test' }, '', '#/diario/vitral?game=vitral');
  assert.equal(browser.location.hash, '#/diario/vitral?game=vitral&legacy=true');
  assert.equal(browser.history.state.key, 'test');
  assert.equal(loaded.Bootstrap().type, React.Suspense);

  browser.history.replaceState(null, '', '#/diario/vitral?game=vitral');
  assert.equal(loaded.Bootstrap().type, loaded.notice);
  browser.history.pushState(null, '', '#/me');
  assert.equal(loaded.Bootstrap().type, React.Suspense);
  assert.equal(notifications, 3);

  unsubscribe();
  assert.equal(browser.history.pushState, originalPushState);
  assert.equal(browser.history.replaceState, originalReplaceState);
  assert.equal(browser.listeners.size, 0);
});

test('hash navigation preserves legacy but back/forward respects the stored URL', () => {
  const browser = fakeWindow('#/daily?legacy=true');
  const loaded = loadBootstrap(browser);
  loaded.Bootstrap();
  const unsubscribe = loaded.subscribe()(() => {});

  browser.navigate('#/diario/vitral');
  assert.equal(browser.location.hash, '#/diario/vitral?legacy=true');
  browser.navigate('#/daily', 'popstate');
  browser.navigate('#/daily', 'hashchange');
  assert.equal(loaded.Bootstrap().type, loaded.notice);
  browser.navigate('#/diario?legacy=true', 'popstate');
  assert.equal(loaded.Bootstrap().type, React.Suspense);
  unsubscribe();
});

test('notice uses the required copy, logo, accessible link and isolated document metadata', () => {
  const document = { title: 'Original title', documentElement: { lang: 'en' } };
  let effect;
  const { DailyMigrationNotice } = loadModule(
    'src/pages/Daily/DailyMigrationNotice.tsx',
    {
      react: { ...React, useEffect: (callback) => { effect = callback; } },
      '@assets/images/tarde-divertida-logo.svg?url': '/logo.svg',
      './DailyMigrationNotice.module.scss': {},
    },
    { document },
  );
  const html = renderToStaticMarkup(DailyMigrationNotice());
  assert.match(html, /alt="Tarde Divertida"/);
  assert.match(
    html,
    /O TD Diário está de casa nova, atualize seus favoritos e clique no link abaixo para jogar!<\/p>/,
  );
  assert.match(html, /href="https:\/\/diario.kavispires.com">diario.kavispires.com<\/a>/);
  const cleanup = effect();
  assert.equal(document.title, 'TD Diário está de casa nova');
  assert.equal(document.documentElement.lang, 'pt-BR');
  cleanup();
  assert.equal(document.title, 'Original title');
  assert.equal(document.documentElement.lang, 'en');
});
