import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import ts from 'typescript';

const require = createRequire(import.meta.url);

test('mobile navigation dismisses outside, on Escape and on links, but keeps inside presses open', () => {
  const listeners = new Map();
  let cleanup;
  let focused = false;
  const inside = {};
  const details = {
    open: true,
    contains: (target) => target === inside,
    querySelector: () => ({ focus: () => { focused = true; } }),
  };
  const previousDocument = globalThis.document;
  globalThis.document = {
    addEventListener: (name, listener) => listeners.set(name, listener),
    removeEventListener: (name, listener) => {
      assert.equal(listeners.get(name), listener);
      listeners.delete(name);
    },
  };
  try {
    const source = readFileSync(new URL('../src/components/layout/mobile-menu.tsx', import.meta.url), 'utf8');
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    });
    const module = { exports: {} };
    new Function('require', 'module', 'exports', outputText)(
      (id) => id === 'react' ? {
        useRef: () => ({ current: details }),
        useEffect: (effect) => { cleanup = effect(); },
      } : require(id), module, module.exports,
    );
    const tree = module.exports.MobileMenu({ children: 'Navigation links' });
    assert.ok(listeners.has('pointerdown'));
    listeners.get('pointerdown')({ target: inside });
    assert.equal(details.open, true);
    listeners.get('pointerdown')({ target: {} });
    assert.equal(details.open, false, 'mouse and touch pointer presses outside dismiss');
    assert.equal(focused, false, 'outside presses do not steal focus');
    details.open = true;
    tree.props.onKeyDown({ key: 'Enter' });
    assert.equal(details.open, true);
    tree.props.onKeyDown({ key: 'Escape' });
    assert.equal(details.open, false);
    assert.equal(focused, true, 'Escape returns focus to the hamburger');
    details.open = true;
    tree.props.onClick({ target: { closest: () => null } });
    assert.equal(details.open, true, 'summary keeps its native toggle behavior');
    tree.props.onClick({ target: { closest: () => ({}) } });
    assert.equal(details.open, false, 'navigation links including account close the menu');
    cleanup();
    assert.equal(listeners.size, 0);
  } finally {
    globalThis.document = previousDocument;
  }
});
