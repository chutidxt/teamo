// ตรวจ Server Action updateProfile ของหน้า My Account โดยไม่ต่อฐานข้อมูลจริง
// (โหลดไฟล์ .ts แบบเดียวกับ test-auth-inputs.mjs แล้วแทน Supabase/รูป/next ด้วยของจำลอง)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import ts from 'typescript';

const require = createRequire(import.meta.url);
function load(path, mocks = {}) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const module = { exports: {} };
  new Function('require', 'module', 'exports', outputText)(
    (id) => Object.hasOwn(mocks, id) ? mocks[id] : require(id), module, module.exports,
  );
  return module.exports;
}

const app = load('../src/types/app.ts');
const shared = {
  '@/types/app': app,
  '@/lib/validation': load('../src/lib/validation.ts'),
  '@/lib/contact-info': load('../src/lib/contact-info.ts'),
  '@/lib/profile-validation': load('../src/lib/profile-validation.ts'),
  '@/lib/skill-form-data': load('../src/lib/skill-form-data.ts', { '@/types/app': app }),
};

const DEPARTMENT = '40000000-0000-4000-8000-000000000001';
const REACT = '50000000-0000-4000-8000-000000000001';
const FIGMA = '50000000-0000-4000-8000-000000000002';
const profile = { user_id: 'user-1', student_id: '65070501023', profile_image_url: null };

/** เรียก updateProfile กับฐานข้อมูลจำลอง แล้วคืนผลลัพธ์พร้อมสิ่งที่ถูกเขียน */
async function submit(fields, { currentSkills = [{ skill_id: REACT, skill_level: 'Advanced' }], rpcError = null } = {}) {
  const writes = { users: [], rpc: [] };
  const supabase = {
    from(table) {
      if (table === 'user_skills') return { select: () => ({ eq: async () => ({ data: currentSkills, error: null }) }) };
      return {
        update(values) {
          writes.users.push(values);
          return { eq: () => ({ select: async () => ({ data: [{ user_id: profile.user_id }], error: null }) }) };
        },
      };
    },
    async rpc(name, args) {
      writes.rpc.push({ name, args });
      return { error: rpcError };
    },
  };
  const { updateProfile } = load('../src/app/(main)/account/actions.ts', {
    ...shared,
    'next/cache': { revalidatePath() {} },
    'next/navigation': { redirect() {} },
    '@/lib/auth': { requireProfile: async () => profile },
    '@/lib/notice': { withNotice: (href) => href },
    '@/lib/supabase/server': { createClient: async () => supabase },
    '@/lib/storage/image-field': {
      prepareImage: async (_form, _name, current) => ({ url: current ?? null, uploadedUrl: null }),
      undoPreparedImage: async () => {},
      finishImage: async () => {},
    },
  });
  const formData = new FormData();
  const all = { first_name: 'Nat', last_name: 'Srisawat', department_id: DEPARTMENT, bio: '', contact_info: '', [`skill:${REACT}`]: 'Advanced', ...fields };
  for (const [key, value] of Object.entries(all)) if (value !== undefined) formData.set(key, value);
  return { result: await updateProfile({}, formData), writes };
}

test('a profile must keep at least one skill', async () => {
  for (const fields of [{ [`skill:${REACT}`]: undefined }, { [`skill:${REACT}`]: 'Expert' }]) {
    const { result, writes } = await submit(fields);
    assert.deepEqual(result, { error: 'Choose at least one skill.' });
    assert.deepEqual(writes, { users: [], rpc: [] });
  }
  const { result, writes } = await submit({ [`skill:${REACT}`]: undefined, 'skill:not-a-uuid': 'Beginner' });
  assert.deepEqual(result, { error: 'Select skills from the list.' });
  assert.deepEqual(writes, { users: [], rpc: [] });
});

test('required fields are checked before anything is written', async () => {
  for (const [fields, error] of [
    [{ first_name: '  ' }, 'Enter your first name, last name and department.'],
    [{ last_name: '' }, 'Enter your first name, last name and department.'],
    [{ department_id: '' }, 'Enter your first name, last name and department.'],
    [{ first_name: 'Nat7' }, 'Your first name can only contain letters.'],
    [{ department_id: 'engineering' }, 'Select a department from the list.'],
    [{ contact_info: 'Discord:' }, 'Enter your username or link.'],
  ]) {
    const { result, writes } = await submit(fields);
    assert.deepEqual(result, { error });
    assert.deepEqual(writes, { users: [], rpc: [] });
  }
});

test('saving writes the profile, and writes skills only when they changed', async () => {
  const same = await submit({ first_name: ' Nat  Tha ', bio: ' hello ', student_id: '99999999999' });
  assert.deepEqual(same.result, { saved: true });
  assert.deepEqual(same.writes.users, [
    { first_name: 'Nat Tha', last_name: 'Srisawat', department_id: DEPARTMENT, bio: 'hello', contact_info: null, profile_image_url: null },
  ]);
  assert.deepEqual(same.writes.rpc, []);

  const changed = await submit({ [`skill:${REACT}`]: 'Intermediate', [`skill:${FIGMA}`]: 'Beginner' });
  assert.deepEqual(changed.result, { saved: true });
  assert.deepEqual(changed.writes.rpc, [{
    name: 'set_my_skills',
    args: { p_skills: [{ skill_id: REACT, skill_level: 'Intermediate' }, { skill_id: FIGMA, skill_level: 'Beginner' }] },
  }]);
});

test('a skills failure after the profile was saved says so', async () => {
  const { result, writes } = await submit({ [`skill:${FIGMA}`]: 'Beginner' }, { rpcError: { message: 'boom' } });
  assert.equal(writes.users.length, 1);
  assert.deepEqual(result, { error: 'Your profile was saved, but your skills could not be updated. Please try again.' });
});
