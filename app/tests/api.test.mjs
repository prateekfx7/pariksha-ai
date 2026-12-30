// Needs a running app with a database and the mock Gemini server. See README.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { runGeneration } from '../src/lib/generation.js';

const BASE = process.env.TEST_BASE_URL;
const opts = { skip: BASE ? false : 'TEST_BASE_URL is not set' };

function client() {
  let cookie = '';
  return async (path, body, { method, headers } = {}) => {
    const res = await fetch(BASE + path, {
      method: method || (body ? 'POST' : 'GET'),
      headers: { ...(body && { 'Content-Type': 'application/json' }), cookie, ...headers },
      body: body && JSON.stringify(body),
    });
    const set = res.headers.getSetCookie().find((c) => c.startsWith('pariksha_session='));
    if (set) {
      cookie = set.split(';')[0];
      if (cookie !== 'pariksha_session=') assert.match(set, /HttpOnly/i); // sign-out sends an empty cookie
    }
    return { status: res.status, data: await res.json() };
  };
}
const password = randomBytes(12).toString('hex');
const newUser = () => ({ email: `Test-${randomBytes(6).toString('hex')}@example.test`, password, name: "O'Brien; DROP TABLE users", department: 'Census Operations' });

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

  await t.test('a bad personal key gives a clear message', async () => {
    const r = await a('/api/generate', { text: 'x'.repeat(300), count: 5, skill: 'Survey Design' }, { headers: { 'x-gemini-key': 'bad' } });
    assert.equal(r.status, 400);
    assert.match(r.data.error, /API key/);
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
    assert.equal((await a('/api/attempts', { quizId: 'quiz-1', answers: [1, 1, 1, 1, 2] })).data.attempt.scorePercent, 100);
  });

  await t.test("another officer cannot see or take this officer's test", async () => {
    assert.equal((await b('/api/attempts', { quizId, answers: [] })).status, 404);
    assert.equal((await b('/api/me')).data.quizzes.length, 0);
  });

  await t.test('two attempts at once both count', async () => {
    await Promise.all([1, 2].map(() => b('/api/attempts', { quizId: 'quiz-1', answers: [1, 1, 1, 1, 2] })));
    assert.equal((await b('/api/me')).data.user.xp, 100);
  });

  await t.test('enrol, edit profile, reset, sign out', async () => {
    await a('/api/enrollments', { courseId: 2 });
    await a('/api/enrollments', { courseId: 2 });
    assert.deepEqual((await a('/api/me')).data.enrolled, [2]);
    assert.equal((await a('/api/enrollments', { courseId: 999 })).status, 404);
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
