import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import ts from 'typescript';

const require = createRequire(import.meta.url);

test('only confirming the modal cancels an application, with pending and error handling', async () => {
  let confirming = false;
  let pending = false;
  let error = null;
  let calls = 0;
  let complete;
  const { outputText } = ts.transpileModule(readFileSync(new URL(
    '../src/app/(main)/applications/cancel-application.tsx', import.meta.url,
  ), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } });
  const mocks = {
    react: {
      useState: () => [confirming, (value) => { confirming = value; }],
      useCallback: (fn) => fn,
      startTransition: (fn) => fn(),
      useActionState: (fn) => [error, async () => {
        pending = true;
        error = await fn(error);
        pending = false;
      }, pending],
    },
    '@/components/ui/button': { Button: 'button' },
    '@/components/ui/confirm-modal': { ConfirmModal: 'confirm-modal' },
    '@/components/ui/field': { FormError: 'form-error' },
    '@/components/ui/toast': { useToast: () => ({ show() {} }) },
    '@/lib/notice': { MESSAGES: { applicationWithdrawn: {} } },
    './actions': { cancelApplication: async (id) => {
      assert.equal(id, 'application');
      calls++;
      return new Promise((resolve) => { complete = resolve; });
    } },
  };
  const module = { exports: {} };
  new Function('require', 'module', 'exports', outputText)(
    (id) => mocks[id] ?? require(id), module, module.exports,
  );
  const render = () => module.exports.CancelApplication({ applicationId: 'application' }).props.children;
  render()[0].props.onClick();
  assert.equal(calls, 0);
  render()[2].props.onCancel();
  assert.equal(confirming, false);
  assert.equal(calls, 0, 'dismissing never submits cancellation');
  render()[0].props.onClick();
  render()[2].props.onConfirm();
  assert.equal(calls, 1);
  assert.equal(render()[2].props.busy, true);
  render()[2].props.onCancel();
  render()[2].props.onConfirm();
  assert.equal(confirming, true, 'pending cancellation cannot be dismissed');
  assert.equal(calls, 1, 'pending cancellation cannot be resubmitted');
  complete('Could not cancel your application. Please try again.');
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(confirming, false);
  assert.match(render()[1].props.message, /Could not cancel/);
  assert.equal(render()[0].props.disabled, false, 'failed cancellation can be retried');
  render()[0].props.onClick();
  render()[2].props.onConfirm();
  complete(null);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(confirming, false);
  assert.equal(render()[1].props.message, undefined);
});
