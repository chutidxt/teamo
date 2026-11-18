import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import ts from 'typescript';

const require = createRequire(import.meta.url);

test('email forms warn about unsent changes and clear protection after sending', async () => {
  for (const kind of ['signup', 'recovery']) {
    const h = harness('../src/app/(auth)/email-form.tsx', 'EmailForm', {
      './email-actions': {
        resendConfirmation: async () => ({ message: 'Sent' }),
        sendPasswordReset: async () => ({ message: 'Sent' }),
      },
    });
    const props = { kind };
    let tree = h.render(props);
    assert.equal(h.guard.options.dirty, false);
    const input = () => tree.props.children.find((child) => child?.props?.htmlFor === 'email').props.children;
    input().props.onChange({ currentTarget: { value: 'test@kmutt.ac.th' } });
    tree = h.render(props);
    assert.equal(h.guard.options.dirty, true);
    const data = new FormData(); data.set('email', 'test@kmutt.ac.th');
    await h.submit(data);
    tree = h.render(props);
    assert.equal(h.guard.options.dirty, false);
    input().props.onChange({ currentTarget: { value: 'another@kmutt.ac.th' } });
    h.render(props);
    assert.equal(h.guard.options.dirty, true);
  }
});

test('password reset retains protection and values after an error', async () => {
  const h = harness('../src/app/(auth)/reset-password/reset-form.tsx', 'ResetForm', {
    './actions': { resetPassword: async () => ({ error: 'Expired session' }) },
    '@/lib/password': { PASSWORD_MIN: 8, PASSWORD_MAX: 64 },
  });
  let tree = h.render();
  assert.equal(h.guard.options.dirty, false);
  tree.props.children.find((child) => child?.props?.htmlFor === 'password').props.children.props.onChange({ currentTarget: { value: 'test-password' } });
  h.render();
  assert.equal(h.guard.options.dirty, true);
  await h.submit(new FormData());
  tree = h.render();
  assert.equal(h.guard.options.dirty, true);
  assert.equal(tree.props.children.find((child) => child?.props?.htmlFor === 'password').props.children.props.value, 'test-password');
});

function harness(path, name, mocks, form, realGuard = false) {
  const slots = [];
  let cleanups = [];
  let cursor, effects, changed, submit;
  const guard = { options: null, releases: 0, rearms: 0 };
  const useState = (initial) => {
    const index = cursor++;
    if (!(index in slots)) slots[index] = typeof initial === 'function' ? initial() : initial;
    return [slots[index], (next) => {
      const value = typeof next === 'function' ? next(slots[index]) : next;
      changed ||= !Object.is(value, slots[index]);
      slots[index] = value;
    }];
  };
  const deps = {
    react: {
      startTransition: (fn) => fn(), useState,
      useRef: (value) => useState(() => ({ current: value }))[0],
      useId: () => 'test-id',
      useCallback: (fn) => fn,
      useEffect: (fn) => effects.push(fn),
      useActionState: (fn, initial) => {
        const [state, setState] = useState(initial);
        submit = async (data) => setState(await fn(state, data));
        return [state, submit, false];
      },
    },
    '@/lib/use-leave-guard': { useLeaveGuard: (options) => {
      guard.options = options;
      return { dialog: null, releaseGuard: () => guard.releases++, rearmGuard: () => guard.rearms++ };
    } },
    '@/components/ui/button': { Button: 'button', ButtonLink: 'a' },
    '@/components/ui/field': { Field: 'field', FormError: 'error', Input: 'input', Select: 'select', Textarea: 'textarea', describedById: (id) => id },
    '@/components/ui/password-input': { PasswordInput: 'input' },
    '@/components/ui/badge': { Badge: 'span' },
    'next/link': { default: 'a' },
    ...mocks,
  };
  if (realGuard) {
    const source = readFileSync(new URL('../src/lib/use-leave-guard.tsx', import.meta.url), 'utf8');
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    });
    const module = { exports: {} };
    new Function('require', 'module', 'exports', outputText)((id) => ({
      react: deps.react,
      'next/navigation': { useRouter: () => ({ push() {}, replace() {} }) },
      '@/components/ui/confirm-modal': { ConfirmModal: 'confirm-modal' },
    })[id] ?? require(id), module, module.exports);
    deps.react.useCallback = (fn) => fn;
    deps['@/lib/use-leave-guard'] = { useLeaveGuard: module.exports.useLeaveGuard };
  }
  const { outputText } = ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  });
  const module = { exports: {} };
  new Function('require', 'module', 'exports', outputText)((id) => deps[id] ?? require(id), module, module.exports);
  return {
    guard, submit: (data) => submit(data),
    dispose: () => cleanups.forEach((cleanup) => cleanup()),
    render: (props) => {
      let tree;
      for (let pass = 0; pass < 8; pass++) {
        cursor = 0; effects = []; changed = false;
        tree = module.exports[name](props);
        if (form && tree.props.ref) tree.props.ref.current = form;
        cleanups.forEach((cleanup) => cleanup());
        cleanups = effects.map((effect) => effect()).filter((cleanup) => typeof cleanup === 'function');
        if (!changed) return tree;
      }
      throw Error('Form did not settle');
    },
  };
}

test('login warns only with entered details and stays guarded after repeated failures', async () => {
  const h = harness('../src/app/(auth)/login/login-form.tsx', 'LoginForm', {
    './actions': { logIn: async () => ({ error: 'Incorrect email or password.' }) },
  });
  let tree = h.render();
  assert.equal(h.guard.options.dirty, false);
  tree.props.children.find((child) => child?.props?.htmlFor === 'email').props.children.props.onChange({ target: { value: 'test@kmutt.ac.th' } });
  tree = h.render();
  assert.equal(h.guard.options.dirty, true);
  for (let i = 1; i <= 2; i++) {
    await h.submit(new FormData());
    h.render();
    assert.equal(h.guard.options.dirty, true);
    assert.equal(h.guard.releases, 0, 'failed submissions must not disarm protection');
  }
  tree.props.children.find((child) => child?.props?.htmlFor === 'email').props.children.props.onChange({ target: { value: '' } });
  h.render();
  assert.equal(h.guard.options.dirty, false);
});

for (const kind of ['login', 'application', 'profile']) {
  test(`${kind} keeps real navigation protection while saving and after failure`, async () => {
    const globals = Object.fromEntries(['window', 'document', 'Element', 'FormData'].map((key) => [key, globalThis[key]]));
    const listeners = new Map();
    const surface = (prefix) => ({
      addEventListener: (name, fn) => listeners.set(`${prefix}:${name}`, fn),
      removeEventListener: (name) => listeners.delete(`${prefix}:${name}`),
    });
    const form = { entries: [['first_name', 'Original']] };
    let complete;
    let h;
    globalThis.window = { ...surface('window'),
      location: { href: 'http://localhost/form', origin: 'http://localhost', pathname: '/form', search: '' },
      history: { pushState() {} },
    };
    globalThis.document = surface('document');
    globalThis.Element = class {
      closest() { return { href: 'http://localhost/elsewhere', target: '', hasAttribute: () => false }; }
    };
    globalThis.FormData = class extends globals.FormData {
      constructor(target) { super(); for (const [key, value] of target?.entries ?? []) this.append(key, value); }
    };
    const wait = () => new Promise((resolve) => { complete = resolve; });
    const specs = {
      login: ['../src/app/(auth)/login/login-form.tsx', 'LoginForm', { './actions': { logIn: wait } }, undefined],
      application: ['../src/app/(main)/projects/[id]/apply/apply-form.tsx', 'ApplyForm',
        { './actions': { submitApplication: wait } }, { projectId: 'project', positions: [], userSkillIds: [] }],
      profile: ['../src/app/(main)/account/edit/edit-profile-form.tsx', 'EditProfileForm', {
        './actions': { updateProfile: wait },
        '@/lib/contact-info': { parseContactInfo: () => [], contactInfoError: () => undefined },
        '@/components/ui/contact-info-input': { ContactInfoInput: 'contacts' },
        '@/components/ui/image-upload': { ImageUpload: 'image-upload' },
      }, { profile: {}, departments: [] }],
    };
    try {
      const [path, name, mocks, props] = specs[kind];
      h = harness(path, name, mocks, kind === 'profile' ? form : undefined, true);
      let tree = h.render(props);
      if (kind === 'profile') form.entries[0][1] = 'Edited';
      else {
        const id = kind === 'login' ? 'email' : 'apply-message';
        const input = tree.props.children.find((child) => child?.props?.htmlFor === id).props.children;
        input.props.onChange({ target: { value: 'draft' }, currentTarget: { value: 'draft' } });
      }
      h.render(props);
      const protectedNavigation = () => {
        for (const [eventName, details] of [
          ['window:beforeunload', {}],
          ['window:keydown', { key: 'F5' }],
          ['document:click', { button: 0, target: new globalThis.Element() }],
        ]) {
          let prevented = false;
          listeners.get(eventName)?.({ ...details, preventDefault() { prevented = true; }, stopImmediatePropagation() {} });
          assert.equal(prevented, true, `${eventName} must remain protected`);
          tree = h.render(props);
          const modal = tree.props.children.find((child) => child?.type === 'confirm-modal');
          if (modal) { modal.props.onCancel(); h.render(props); }
        }
        listeners.get('window:popstate')();
        tree = h.render(props);
        const modal = tree.props.children.find((child) => child?.type === 'confirm-modal');
        assert.ok(modal, 'Back opens confirmation');
        modal.props.onCancel();
        h.render(props);
      };
      protectedNavigation();
      const saving = h.submit(new FormData());
      protectedNavigation();
      complete(kind === 'application' ? 'Could not save.' : { error: 'Could not save.' });
      await saving;
      h.render(props);
      protectedNavigation();
      if (kind === 'profile') {
        const savingAgain = h.submit(new FormData());
        complete({ saved: true });
        await savingAgain;
        h.render(props);
        assert.equal(listeners.has('window:beforeunload'), false, 'saved profile no longer warns');
      }
    } finally {
      h?.dispose();
      for (const [key, value] of Object.entries(globals)) {
        if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
      }
    }
  });
}

test('application guards both position and introduction, including after failed submits', async () => {
  const h = harness('../src/app/(main)/projects/[id]/apply/apply-form.tsx', 'ApplyForm', {
    './actions': { submitApplication: async () => 'Please try again.' },
  });
  const props = { projectId: 'project', positions: [], userSkillIds: [] };
  let tree = h.render(props);
  assert.equal(h.guard.options.dirty, false);
  const field = (id) => tree.props.children.find((child) => child?.props?.htmlFor === id).props.children;
  field('apply-message').props.onChange({ currentTarget: { value: 'My introduction' } });
  tree = h.render(props);
  assert.equal(h.guard.options.dirty, true);
  field('apply-message').props.onChange({ currentTarget: { value: '' } });
  field('apply-position').props.onChange({ currentTarget: { value: 'position' } });
  h.render(props);
  assert.equal(h.guard.options.dirty, true);
  await h.submit(new FormData());
  h.render(props);
  assert.equal(h.guard.options.dirty, true);
  assert.equal(h.guard.releases, 0);
});

test('profile detects reverted fields and image changes, keeps failed edits and rebases after save', async () => {
  const OriginalFormData = globalThis.FormData;
  const form = { entries: [['first_name', 'Original'], ['profile_image_file', new File([], '')]] };
  globalThis.FormData = class extends OriginalFormData {
    constructor(target) { super(); for (const [key, value] of target?.entries ?? []) this.append(key, value); }
  };
  try {
    let result = { error: 'Could not save.' };
    const h = harness('../src/app/(main)/account/edit/edit-profile-form.tsx', 'EditProfileForm', {
      './actions': { updateProfile: async () => result },
      '@/lib/contact-info': { parseContactInfo: () => [], contactInfoError: () => undefined },
      '@/components/ui/contact-info-input': { ContactInfoInput: 'contacts' },
      '@/components/ui/image-upload': { ImageUpload: 'image-upload' },
    }, form);
    const props = { profile: { first_name: 'Original', last_name: 'User' }, departments: [] };
    h.render(props);
    h.render(props);
    assert.equal(h.guard.options.dirty, false, 'empty File timestamps must not create phantom edits');
    form.entries[0][1] = 'Edited';
    h.render(props);
    assert.equal(h.guard.options.dirty, true);
    form.entries[0][1] = 'Original';
    h.render(props);
    assert.equal(h.guard.options.dirty, false);
    form.entries[1][1] = new File(['image'], 'photo.png');
    h.render(props);
    assert.equal(h.guard.options.dirty, true);
    await h.submit(new FormData());
    h.render(props);
    assert.equal(h.guard.options.dirty, true);
    result = { saved: true };
    await h.submit(new FormData());
    h.render(props);
    assert.equal(h.guard.options.dirty, false);
    form.entries[0][1] = 'Another edit';
    h.render(props);
    assert.equal(h.guard.options.dirty, true);
  } finally { globalThis.FormData = OriginalFormData; }
});

test('applicant feedback survives filtering and only pending drafts keep the page guarded', () => {
  const h = harness('../src/app/(main)/projects/[id]/manage/applicant-board.tsx', 'ApplicantBoard', {
    '@/components/ui/state': { EmptyState: 'empty-state' },
    '@/lib/cn': { cn: (...classes) => classes.join(' ') },
    '@/lib/application-display': { applicationStatusLabels: { PENDING: 'Pending', REJECTED: 'Rejected' } },
    './applicant-row': { ApplicantRow: 'applicant-row', ReviewedRow: 'reviewed-row' },
    './applicant-profile-panel': { ApplicantProfilePanel: 'profile-panel' },
  });
  const application = { id: 'applicant', status: 'PENDING', positionId: 'position' };
  const props = { projectId: 'project', positions: [{ id: 'position', name: 'Position', required: 2, accepted: 0, skills: [] }], applications: [application], canDecide: true };
  let tree = h.render(props);
  const find = (node, predicate) => {
    if (!node) return undefined;
    if (Array.isArray(node)) return node.map((child) => find(child, predicate)).find(Boolean);
    return predicate(node) ? node : find(node.props?.children, predicate);
  };
  const row = () => find(tree, (node) => node.type === 'applicant-row');
  const filter = (status) => find(tree, (node) => node.type === 'button' && node.key === status);
  assert.equal(h.guard.options.dirty, false);
  row().props.onReasonChange('Please build more experience.');
  tree = h.render(props);
  assert.equal(h.guard.options.dirty, true);
  filter('REJECTED').props.onClick();
  tree = h.render(props);
  assert.equal(h.guard.options.dirty, true);
  filter('ALL').props.onClick();
  tree = h.render(props);
  assert.equal(row().props.reason, 'Please build more experience.');
  row().props.onOpen(application.id, { isConnected: false });
  tree = h.render(props);
  assert.equal(find(tree, (node) => node.type === 'profile-panel').props.reason, 'Please build more experience.');
  h.render({ ...props, applications: [{ ...application, status: 'REJECTED' }] });
  assert.equal(h.guard.options.dirty, false);
});
