import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import ts from 'typescript';

const require = createRequire(import.meta.url);
function load(path, mocks = {}) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  });
  const module = { exports: {} };
  new Function('require', 'module', 'exports', outputText)(
    (id) => Object.hasOwn(mocks, id) ? mocks[id] : require(id), module, module.exports,
  );
  return module.exports;
}

test('password editing and form submission use the real native password input', () => {
  let edited;
  const { PasswordInput } = load('../src/components/ui/password-input.tsx', {
    react: { ...require('react'), useState: () => [false, () => {}],
      useRef: () => ({ current: null }), useEffect: () => {}, useLayoutEffect: () => {} },
    '@/lib/cn': { cn: (...classes) => classes.join(' ') },
    './field': { controlClass: '' },
  });
  const tree = PasswordInput({ name: 'password', value: 'abcd', onValueChange: (v) => { edited = v; } });
  const children = Array.isArray(tree.props.children) ? tree.props.children : [tree.props.children];
  const input = children.find((child) => child?.type === 'input');
  assert.equal(input.props.type, 'password');
  assert.equal(input.props.name, 'password');
  assert.equal(input.props.value, 'abcd');
  input.props.onChange({ currentTarget: { value: 'acd' } });
  assert.equal(edited, 'acd', 'Deleting b must preserve c and d');
});

test('legacy contact details survive an unrelated profile edit unchanged', () => {
  const { parseContactInfo, serializeContactInfo, validateContactInfoText } = load('../src/lib/contact-info.ts');
  for (const original of ['teamo_user', 'https://example.com/contact', 'Discord: teamo_user', 'x'.repeat(255)]) {
    const saved = serializeContactInfo(parseContactInfo(original));
    assert.equal(saved, original);
    assert.equal(validateContactInfoText(saved), undefined);
  }
  assert.ok(validateContactInfoText('Discord: '));
  assert.ok(validateContactInfoText('x'.repeat(256)));
});
