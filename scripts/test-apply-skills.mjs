import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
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

const cn = { '@/lib/cn': { cn: (...classes) => classes.filter(Boolean).join(' ') } };
const positions = [
  { id: 'frontend', name: 'Frontend Developer', skills: [
    { id: 'html', name: 'HTML' }, { id: 'css', name: 'CSS' }, { id: 'js', name: 'JavaScript' },
  ] },
  { id: 'design', name: 'Designer', skills: [{ id: 'figma', name: 'Figma' }] },
  { id: 'other', name: 'Other', skills: [] },
  { id: 'unavailable', name: 'Unavailable', skills: null },
];

test('skill comparison follows the selected position without restricting applications', () => {
  let cursor = 0;
  const store = new Map([[0, '']]);
  const { ApplyForm } = load('../src/app/(main)/projects/[id]/apply/apply-form.tsx', {
    react: { ...require('react'),
      useActionState: () => [null, () => {}, false],
      useState: (initial) => {
        const key = cursor++;
        if (!store.has(key)) store.set(key, initial);
        return [store.get(key), (value) => { store.set(key, value); }];
      },
    },
    '@/components/ui/badge': load('../src/components/ui/badge.tsx', cn),
    '@/components/ui/field': load('../src/components/ui/field.tsx', cn),
    '@/components/ui/button': { Button: 'button', ButtonLink: 'a' },
    '@/components/ui/icons': { CheckIcon: 'svg' },
    '@/components/ui/list-select': { ListSelect: 'list-select' },
    '@/lib/use-leave-guard': { useLeaveGuard: () => ({ dialog: null }) },
    './actions': { submitApplication: () => {} },
  });
  const tree = (ids = ['html', 'css']) => { cursor = 0; return ApplyForm({ projectId: 'project', positions, userSkillIds: ids }); };
  const render = (ids) => renderToStaticMarkup(tree(ids));
  const choose = (value) => {
    const positionField = tree().props.children.find((child) => child?.props?.htmlFor === 'apply-position');
    positionField.props.children.props.onValueChange(value);
  };

  assert.doesNotMatch(render(), /recommended skills/i);
  choose('frontend');
  assert.match(render(), /You have 2 of 3 recommended skills/);
  assert.match(render(), /Not in your profile yet.*JavaScript/);
  assert.match(render(), /You can still apply/);
  assert.doesNotMatch(render(), /<button[^>]*disabled/);
  assert.match(render(['html', 'css', 'js']), /You have 3 of 3 recommended skills/);
  assert.match(render(['html', 'css', 'js']), /You have all the recommended skills/);
  assert.match(render([]), /You have 0 of 3 recommended skills/);
  assert.match(render(null), /Could not load your profile skills/);
  assert.doesNotMatch(render(null), /You have|Not in your profile/);
  choose('design');
  assert.match(render(), /You have 0 of 1 recommended skills/);
  assert.doesNotMatch(render(), /HTML|JavaScript/);
  choose('other');
  assert.doesNotMatch(render(), /recommended skills|in your profile/i);
  choose('');
  assert.doesNotMatch(render(), /recommended skills/i);
  choose('unavailable');
  assert.match(render(), /Could not load recommended skills. You can still apply/);
  assert.doesNotMatch(render(), /<button[^>]*disabled/);
});
