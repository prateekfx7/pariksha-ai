// Needs a running app with a database and the mock AI server. See README.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { runGeneration } from '../src/lib/generation.js';

const BASE = process.env.TEST_BASE_URL;
const opts = { skip: BASE ? false : 'TEST_BASE_URL is not set' };

const raw = (c, path) => c(path, undefined, { raw: true });
function client() {
  let cookie = '';
  return async (path, body, { method, headers, raw: asIs } = {}) => {
    const res = await fetch(BASE + path, {
      method: method || (body ? 'POST' : 'GET'),
      headers: { ...(body && { 'Content-Type': 'application/json' }), cookie, ...headers },
      body: body && JSON.stringify(body),
    });
    if (asIs) return res;
    const set = res.headers.getSetCookie().find((c) => c.startsWith('pariksha_session='));
    if (set) {
      cookie = set.split(';')[0];
      if (cookie !== 'pariksha_session=') assert.match(set, /HttpOnly/i); // sign-out sends an empty cookie
    }
    return { status: res.status, data: await res.json() };
  };
}
const password = randomBytes(12).toString('hex');
const newUser = () => ({ email: `Test-${randomBytes(6).toString('hex')}@example.test`, password, name: "O'Brien; DROP TABLE users" });
const COURSE = 'do_1136364937253437441916';

test('full account flow', opts, async (t) => {
  const a = client();
  const b = client();
  const user = newUser();
  let quizId;

  await t.test('sign up, duplicate, and wrong password', async () => {
    const r = await a('/api/auth/signup', user);
    assert.equal(r.status, 200);
    assert.equal(r.data.user.name, user.name);
    assert.ok(!JSON.stringify(r.data).includes('scrypt'));
    assert.equal((await b('/api/auth/signup', { ...user, email: user.email.toUpperCase() })).status, 409);
    assert.equal((await b('/api/auth/login', { ...user, password: 'wrong-password' })).status, 401);
    assert.equal((await b('/api/auth/login', { email: 'nobody@example.test', password })).status, 401);
    assert.equal((await b('/api/auth/signup', newUser())).status, 200);
  });

  await t.test('generate 100 questions through the API and save them', async () => {
    const { questions } = await runGeneration({
      text: 'Officers verify each household schedule before submission. '.repeat(2000), count: 100,
      callBatch: async (job) => {
        const r = await a('/api/generate', { ...job, skill: 'Survey Design', title: 'T' });
        assert.equal(r.status, 200, JSON.stringify(r.data));
        return r.data.questions;
      },
    });
    assert.equal(questions.length, 100);
    const r = await a('/api/quizzes', { title: 'Hundred', skill: 'Survey Design', engine: 'gemini', questions });
    assert.equal(r.status, 200);
    assert.equal(r.data.questionCount, 100);
    quizId = r.data.id;
    assert.equal((await a('/api/quizzes', { title: 'x', skill: 'Survey Design', questions: [...questions, questions[0]] })).status, 400);
  });

  await t.test('daily limit stops the shared key', async () => {
    const r = await a('/api/generate', { text: 'x'.repeat(300), count: 10, skill: 'Survey Design' });
    assert.equal(r.status, 429);
  });

  await t.test('marks on the server and keeps the result', async () => {
    const quiz = (await a('/api/me')).data.quizzes.find((q) => q.id === quizId);
    const answers = quiz.questions.map((q, i) => (i < 80 ? q.correctAnswer : null));
    const r = await a('/api/attempts', { quizId, answers, score: 100 });
    assert.equal(r.data.attempt.scorePercent, 80);
    assert.equal(r.data.level, 73);
    const me = (await a('/api/me')).data;
    assert.equal(me.skills['Survey Design'], 73);
    assert.equal(me.user.xp, 800);
    assert.equal(me.attempts.length, 1);
    assert.equal(Object.values(me.attempts[0].breakdown).reduce((n, [, total]) => n + total, 0), 100);
  });

  await t.test("another officer cannot see or take this officer's test", async () => {
    assert.equal((await b('/api/attempts', { quizId, answers: [] })).status, 404);
    assert.equal((await b('/api/me')).data.quizzes.length, 0);
  });

  await t.test('two attempts at once both count', async () => {
    const questions = [{ question: 'Which unit is surveyed first here?', options: ['A1', 'B1', 'C1', 'D1'], correctAnswer: 1, difficulty: 'Easy', explanation: 'x' }];
    const { data } = await b('/api/quizzes', { title: 'One', skill: 'Survey Design', questions });
    const answers = data.questions.map((q) => q.correctAnswer);
    await Promise.all([1, 2].map(() => b('/api/attempts', { quizId: data.id, answers })));
    assert.equal((await b('/api/me')).data.user.xp, 20);
  });

  await t.test('competency test hides answers, sets six levels and opens courses', async () => {
    assert.match((await b('/api/me')).data.user.parikshaId, /^PAR-[0-9A-F]{8}$/);
    assert.equal((await b('/api/enrollments', { courseId: COURSE })).status, 403);
    const test = (await b('/api/diagnostic')).data;
    assert.equal(test.questions.length, 30);
    assert.ok(!/correctAnswer|explanation/.test(JSON.stringify(test)));
    const r = await b('/api/diagnostic', { answers: test.questions.map(() => 1), seconds: 600 });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(Object.keys(r.data.state.skills).length, 6);
    assert.ok(r.data.state.user.diagnosticAt);
    const right = r.data.questions.filter((q) => q.correctAnswer === 1).length;
    assert.equal(r.data.state.user.xp, 20 + right * 10);
    assert.equal((await b('/api/diagnostic', { answers: [] })).status, 409);
    assert.equal((await b('/api/enrollments', { courseId: COURSE })).status, 200);
    await b('/api/enrollments', { courseId: COURSE });
    assert.deepEqual((await b('/api/me')).data.enrolled, [COURSE]);
    assert.equal((await b('/api/enrollments', { courseId: 'do_999' })).status, 404);
    await b('/api/enrollments', { courseId: COURSE, saved: false });
    assert.deepEqual((await b('/api/me')).data.enrolled, []);
  });

  await t.test('edit profile, reset, sign out', async () => {
    assert.equal((await a('/api/me', { name: 'N', role: 'Director', department: 'D' }, { method: 'PATCH' })).status, 200);
    assert.equal((await a('/api/me', { name: 'N', role: 'constructor', department: 'D' }, { method: 'PATCH' })).status, 400);
    await a('/api/me', undefined, { method: 'DELETE' });
    const me = (await a('/api/me')).data;
    assert.equal(me.user.xp + me.attempts.length + me.enrolled.length, 0);
    assert.equal(me.user.role, 'Director');
    await a('/api/auth/logout', undefined, { method: 'POST' });
    assert.equal((await a('/api/me')).data.user, null);
    assert.equal((await a('/api/quizzes', { title: 'x' })).status, 401);
  });
});

test('signed-out callers cannot spend the shared key', opts, async () => {
  const r = await client()('/api/generate', { text: 'x'.repeat(300), count: 5, skill: 'Survey Design' });
  assert.equal(r.status, 401);
});

test('Google sign-in', { skip: BASE && process.env.TEST_GOOGLE ? false : 'TEST_GOOGLE is not set' }, async (t) => {
  const jar = new Map();
  const visit = async (url) => {
    const res = await fetch(url, { redirect: 'manual', headers: { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; ') } });
    for (const c of res.headers.getSetCookie()) {
      const [k, ...v] = c.split(';')[0].split('=');
      jar.set(k, v.join('='));
    }
    return res.headers.get('location');
  };
  const signIn = async (as, tamper = (u) => u, type = 'officer') => {
    const consent = new URL(await visit(`${BASE}/api/auth/google?as=${type}`));
    assert.equal(consent.searchParams.get('code_challenge_method'), 'S256');
    consent.searchParams.set('mock_user', as);
    return visit(tamper(await visit(consent)));
  };
  const me = async () => (await (await fetch(`${BASE}/api/me`, { headers: { cookie: `pariksha_session=${jar.get('pariksha_session') || ''}` } })).json()).user;
  const id = randomBytes(5).toString('hex');

  await t.test('creates one account and finds it again', async () => {
    assert.match(await signIn(id), /\/dashboard$/);
    const first = await me();
    assert.equal(first.email, `${id}@example.test`);
    jar.clear();
    await signIn(id);
    assert.equal((await me()).id, first.id);
  });
  await t.test('keeps officer and trainer accounts apart', async () => {
    jar.clear();
    assert.match(await signIn(id, undefined, 'trainer'), /error=use_officer/);
    assert.equal(await me(), null);
    assert.match(await signIn(`trainer-${id}`, undefined, 'trainer'), /\/dashboard$/);
    assert.equal((await me()).accountType, 'trainer');
  });
  await t.test('rejects a changed state, a wrong nonce and an unverified email', async () => {
    jar.clear();
    assert.match(await signIn(id, (u) => u.replace(/state=[^&]+/, 'state=other')), /error=google_expired/);
    assert.match(await signIn(`badnonce-${id}`), /error=google_failed/);
    assert.match(await signIn(`unverified-${id}`), /error=google_failed/);
    assert.equal(await me(), null);
  });
  await t.test('takes over an unverified password account with the same email', async () => {
    const old = client();
    const email = `take-${id}@example.test`;
    await old('/api/auth/signup', { email, password, name: 'Old' });
    jar.clear();
    await signIn(`take-${id}`);
    assert.equal((await me()).email, email);
    assert.equal((await old('/api/me')).data.user, null);
    assert.equal((await old('/api/auth/login', { email, password })).status, 401);
  });
});

test('AI errors are explained', opts, async () => {
  const a = client();
  await a('/api/auth/signup', newUser());
  const ask = (title) => a('/api/generate', { text: 'x'.repeat(300), count: 5, skill: 'Survey Design', title });
  const good = await ask('fine');
  assert.equal(good.status, 200, JSON.stringify(good.data));
  assert.equal(good.data.questions.length, 5);
  const bad = await ask('mock-bad-key');
  assert.equal(bad.status, 503);
  assert.match(bad.data.error, /rejected this site's API key/);
  const daily = await ask('mock-daily');
  assert.equal(daily.status, 429);
  assert.match(daily.data.error, /free AI limit/);
  assert.equal((await ask('mock-late')).status, 503);
});

test('trainer shares a test and an officer takes it once', opts, async (t) => {
  const [trainer, officer, other] = [client(), client(), client()];
  const boss = { ...newUser(), name: 'Tara Trainer', accountType: 'trainer' };
  const worker = { ...newUser(), name: 'Omar Officer' };
  assert.equal((await trainer('/api/auth/signup', boss)).data.user.accountType, 'trainer');
  assert.equal((await officer('/api/auth/signup', worker)).data.user.accountType, 'officer');
  await other('/api/auth/signup', newUser());
  const questions = ['Easy', 'Medium', 'Hard'].map((difficulty, i) => ({ question: `Secret question number ${i + 1}?`, options: ['one', 'two', 'three', 'four'], correctAnswer: i, difficulty, explanation: 'SECRET-EXPLANATION' }));
  const { data: quiz } = await trainer('/api/quizzes', { title: 'Field work', skill: 'Survey Design', questions });
  let code;

  await t.test('each sign-in accepts only its own accounts', async () => {
    assert.equal((await client()('/api/auth/login', { ...boss, accountType: 'officer' })).status, 403);
    assert.equal((await client()('/api/auth/login', { ...worker, accountType: 'trainer' })).status, 403);
    assert.equal((await client()('/api/auth/login', boss)).status, 200);
    assert.equal((await client()('/api/auth/login', { ...boss, accountType: 'officer', password: 'wrong-password' })).status, 401);
  });
  await t.test('only the owner can share, and only trainers', async () => {
    const own = (await officer('/api/quizzes', { title: 'Mine', skill: 'Survey Design', questions })).data;
    assert.equal((await officer(`/api/quizzes/${own.id}/share`, {})).status, 403);
    const second = client();
    await second('/api/auth/signup', { ...newUser(), accountType: 'trainer' });
    assert.equal((await second(`/api/quizzes/${quiz.id}/share`, {})).status, 404);
    assert.equal((await trainer(`/api/quizzes/${quiz.id}/share`, { dueOn: '2027-02-31' })).status, 400);
    const r = await trainer(`/api/quizzes/${quiz.id}/share`, { dueOn: '2027-03-01' });
    code = r.data.shareCode;
    assert.match(code, /^[A-Z2-9]{8}$/);
    assert.equal((await trainer(`/api/quizzes/${quiz.id}/share`, {})).data.shareCode, code);
    await trainer(`/api/quizzes/${quiz.id}/share`, { dueOn: '2027-03-01' });
  });
  await t.test('the officer gets the test without answers', async () => {
    assert.equal((await officer('/api/join', { code: 'WRONGONE' })).status, 404);
    assert.equal((await trainer('/api/join', { code })).status, 403);
    const joined = await officer('/api/join', { code: ` ${code.toLowerCase()} ` });
    assert.equal(joined.status, 200);
    const state = await officer('/api/me');
    for (const r of [joined, state]) {
      const given = JSON.stringify(r.data.quizzes?.find((q) => q.id === quiz.id) || r.data);
      assert.ok(!given.includes('correctAnswer') && !given.includes('SECRET-EXPLANATION'));
      assert.ok(!given.includes(code));
      assert.ok(given.includes('2027-03-01') && given.includes('Tara Trainer'));
    }
    assert.equal((await raw(officer, `/api/quizzes/${quiz.id}/pdf?answers=1`)).status, 403);
    assert.equal((await raw(other, `/api/quizzes/${quiz.id}/pdf`)).status, 404);
  });
  await t.test('it can be taken once, then answers open', async () => {
    assert.equal((await other('/api/attempts', { quizId: quiz.id, answers: [0, 1, 2] })).status, 404);
    const r = await officer('/api/attempts', { quizId: quiz.id, answers: [0, 1, 0], seconds: 90 });
    assert.equal(r.data.attempt.scorePercent, 67);
    assert.equal(r.data.quiz.questions[2].correctAnswer, 2);
    assert.equal((await officer('/api/attempts', { quizId: quiz.id, answers: [0, 1, 2] })).status, 409);
    assert.equal((await raw(officer, `/api/quizzes/${quiz.id}/pdf?answers=1`)).status, 200);
  });
  await t.test('the trainer sees the result, and clearing does not remove it', async () => {
    await officer('/api/me', undefined, { method: 'DELETE' });
    assert.equal((await officer('/api/attempts', { quizId: quiz.id, answers: [0, 1, 2] })).status, 409);
    const { data } = await trainer('/api/results');
    assert.equal(data[quiz.id].average, 67);
    assert.equal(data[quiz.id].officers[0].name, 'Omar Officer');
    assert.deepEqual(data[quiz.id].hardest.map((h) => h.index), [2]);
    assert.ok(!JSON.stringify(data).includes('@example.test'));
    assert.equal((await officer('/api/results')).status, 403);
  });
  await t.test('the assistant sends scores but no name, email or ID', async () => {
    const { user } = (await officer('/api/me')).data;
    const r = await officer('/api/assistant', { messages: [{ role: 'user', content: 'What next?' }] });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.match(r.data.reply, /Role readiness/);
    for (const secret of ['Omar', user.email, user.parikshaId]) assert.ok(!r.data.reply.includes(secret));
    assert.equal((await officer('/api/assistant', { messages: [{ role: 'assistant', content: 'hi' }] })).status, 400);
    assert.equal((await client()('/api/assistant', { messages: [{ role: 'user', content: 'x' }] })).status, 401);
  });
});

test('paper links cannot reach private addresses', opts, async () => {
  const a = client();
  assert.equal((await a('/api/source', { url: 'https://example.com' })).status, 401);
  await a('/api/auth/signup', newUser());
  for (const url of [BASE, 'http://127.0.0.1/', 'http://169.254.169.254/latest/meta-data', 'http://localhost/', 'http://[::1]/', 'http://2130706433/', 'file:///etc/passwd', 'not a link']) {
    assert.equal((await a('/api/source', { url })).status, 422, url);
  }
});

test('practice, reminders, departments and certificate', opts, async (t) => {
  const [trainer, officer] = [client(), client()];
  await trainer('/api/auth/signup', { ...newUser(), name: 'Tara Trainer', accountType: 'trainer' });
  await officer('/api/auth/signup', { ...newUser(), name: 'Omar Officer' });
  const questions = ['one', 'two', 'three'].map((n, i) => ({ question: `Which value is number ${n} here?`, options: ['p', 'q', 'r', 's'].map((o) => o + n), correctAnswer: i, difficulty: 'Easy', explanation: 'Because.' }));
  const { data: quiz } = await trainer('/api/quizzes', { title: 'Reminder test', skill: 'Survey Design', questions });
  const { data: { shareCode } } = await trainer(`/api/quizzes/${quiz.id}/share`, {});
  await officer('/api/join', { code: shareCode });

  await t.test('a reminder reaches only officers who have not finished, once a day', async () => {
    assert.equal((await officer(`/api/quizzes/${quiz.id}/remind`, { message: 'x' })).status, 403);
    assert.equal((await trainer(`/api/quizzes/${quiz.id}/remind`, { message: '' })).status, 400);
    assert.equal((await trainer(`/api/quizzes/${quiz.id}/remind`, { message: 'Please finish.' })).data.reminded, 1);
    assert.equal((await trainer(`/api/quizzes/${quiz.id}/remind`, { message: 'Again' })).status, 409);
    assert.equal((await officer('/api/me')).data.quizzes.find((q) => q.id === quiz.id).reminder, 'Please finish.');
  });
  await t.test('practice repeats mistakes and does not change the level or XP', async () => {
    assert.equal((await officer('/api/practice', { skill: 'Survey Design' })).status, 409);
    const first = await officer('/api/attempts', { quizId: quiz.id, answers: [0, 3, 3] });
    assert.deepEqual(first.data.mistakes, { 'Survey Design': 2 });
    assert.equal((await officer('/api/me')).data.quizzes.find((q) => q.id === quiz.id).reminder, null);
    await officer('/api/practice', { skill: 'Survey Design' });
    const { data: practice } = await officer('/api/practice', { skill: 'Survey Design' });
    assert.equal(practice.questions.length, 2);
    const before = (await officer('/api/me')).data;
    assert.equal(before.quizzes.filter((q) => q.engine === 'practice').length, 1);
    const done = await officer('/api/attempts', { quizId: practice.id, answers: practice.questions.map((q) => q.correctAnswer) });
    assert.deepEqual(done.data.mistakes, {});
    const after = (await officer('/api/me')).data;
    assert.deepEqual([after.skills, after.xp, after.measured], [before.skills, before.xp, before.measured]);
    assert.equal((await trainer('/api/practice', { skill: 'Survey Design' })).status, 403);
  });
  await t.test('small departments stay hidden and signed-out callers get nothing', async () => {
    const { data } = await officer('/api/departments');
    assert.ok(data.departments.every((d) => d.officers >= data.minimum));
    assert.equal((await client()('/api/departments')).status, 401);
  });
  await t.test('the certificate opens only when every target is met', async () => {
    assert.equal((await raw(officer, '/api/certificate')).status, 403);
    assert.equal((await raw(trainer, '/api/certificate')).status, 403);
  });
});
