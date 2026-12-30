import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  cleanQuestion, generateOffline, isDuplicate, runGeneration, segmentFor, SEGMENT_CHARS, shuffleOptions, splitSentences,
} from '../src/lib/generation.js';
import { gradeAnswers, nextSkillLevel } from '../src/lib/scoring.js';

const make = (n) => ({
  question: `Which rule number ${n} covers topic${n} in chapter${n} for unit${n}?`,
  options: [`A${n}`, `B${n}`, `C${n}`, `D${n}`], correctAnswer: 2, difficulty: 'Easy', explanation: 'x',
});
let serial = 0;
const fresh = async ({ count }) => Array.from({ length: count }, () => make(serial++));

test('delivers exactly 100 distinct questions', async () => {
  const sizes = [];
  const { questions, error } = await runGeneration({
    text: 'word '.repeat(60000), count: 100, callBatch: (j) => { sizes.push(j.count); return fresh(j); },
  });
  assert.equal(questions.length, 100);
  assert.equal(error, null);
  assert.equal(new Set(questions.map((q) => q.question)).size, 100);
  assert.deepEqual(sizes, Array(10).fill(10));
});

test('never goes over 100', async () => {
  const { questions } = await runGeneration({ text: 'x', count: 500, callBatch: async () => (await fresh({ count: 25 })) });
  assert.equal(questions.length, 100);
});

test('replaces duplicates and malformed questions', async () => {
  let calls = 0;
  const { questions } = await runGeneration({
    text: 'x', count: 30,
    callBatch: async (j) => (calls++ < 3 ? [make(-1), { question: 'bad' }, ...(await fresh({ count: 5 }))] : fresh(j)),
  });
  assert.equal(questions.length, 30);
});

test('stops when the source is exhausted instead of padding', async () => {
  let calls = 0;
  const { questions } = await runGeneration({ text: 'x', count: 100, callBatch: async () => { calls++; return [make(-5), make(-6)]; } });
  assert.equal(questions.length, 2);
  assert.ok(calls <= 20);
});

test('keeps partial results when one batch fails, and stops on a fatal error', async () => {
  let n = 0;
  const partial = await runGeneration({ text: 'x', count: 20, callBatch: async (j) => { if (n++ === 0) throw new Error('blip'); return fresh(j); } });
  assert.equal(partial.questions.length, 20);
  let calls = 0;
  await assert.rejects(runGeneration({
    text: 'x', count: 100, callBatch: async () => { calls++; throw Object.assign(new Error('bad key'), { fatal: true }); },
  }), /bad key/);
  assert.ok(calls <= 3);
});

test('segments cover the start and end of a long document and respect the size limit', () => {
  const text = `START${'a'.repeat(900000)}END`;
  const parts = Array.from({ length: 10 }, (_, i) => segmentFor(text, i, 10));
  assert.ok(parts[0].startsWith('START'));
  assert.ok(parts[9].endsWith('END'));
  assert.ok(parts.every((p) => p.length <= SEGMENT_CHARS));
});

test('rejects unusable questions', () => {
  const ok = make(1);
  assert.ok(cleanQuestion(ok));
  for (const bad of [null, { ...ok, options: ['a', 'A', 'b', 'c'] }, { ...ok, options: ['a', 'b', 'c'] }, { ...ok, correctAnswer: 4 }, { ...ok, correctAnswer: '1' }, { ...ok, options: ['a', '', 'b', 'c'] }]) {
    assert.equal(cleanQuestion(bad), null);
  }
});

test('shuffling keeps the right answer right', () => {
  for (let i = 0; i < 50; i++) {
    const q = shuffleOptions(make(7));
    assert.equal(q.options[q.correctAnswer], 'C7');
  }
});

test('duplicate check allows the same wording with a different number', () => {
  const a = { question: 'What is the threshold for the census sector in 2011?', options: ['1', '2', '3', '4'], correctAnswer: 0 };
  assert.ok(isDuplicate(a, [a]));
  assert.ok(!isDuplicate({ ...a, question: 'What is the threshold for the census sector in 2021?', correctAnswer: 1 }, [a]));
});

test('offline mode builds 100 valid questions from a long document', () => {
  const regions = ['Assam', 'Bihar', 'Goa', 'Kerala', 'Punjab'];
  const text = Array.from({ length: 80 }, (_, i) =>
    `Circular ${i + 11} requires the ${regions[i % 5]} office to verify ${120 + i * 7} households before submitting schedule records to NSSO supervisors.`).join('\n');
  const questions = generateOffline(text, 100);
  assert.equal(questions.length, 100);
  assert.ok(questions.every(cleanQuestion));
});

for (const name of ['MoSPI_NSSO_79th_Round_Survey_Manual', 'MoSPI_National_Accounts_GDP_Compendium', 'MoSPI_Annual_Survey_of_Industries_Handbook']) {
  test(`offline questions from ${name} match the source`, async () => {
    const { extractText } = await import('unpdf');
    const { text } = await extractText(new Uint8Array(await readFile(new URL(`../public/samples/${name}.pdf`, import.meta.url))), { mergePages: true });
    const sentences = splitSentences(text);
    const questions = generateOffline(text, 100);
    if (process.env.SHOW) console.log(name, questions.length, questions.slice(0, 5));
    assert.ok(questions.length >= 10, `only ${questions.length}`);
    for (const q of questions) {
      const filled = q.question.replace('Fill in the blank: ', '').replace('______', q.options[q.correctAnswer]);
      assert.ok(sentences.includes(filled), filled);
    }
  });
}

test('skill level follows the evidence', () => {
  assert.equal(nextSkillLevel(0, 80, 100), 73);
  assert.equal(nextSkillLevel(0, 60, 5), 20);
  assert.ok(nextSkillLevel(80, 0, 10) < 80);
  assert.equal(nextSkillLevel(100, 100, 100), 100);
});

test('unanswered questions count as wrong', () => {
  assert.equal(gradeAnswers([make(1), make(2)], [2, null]), 1);
});
