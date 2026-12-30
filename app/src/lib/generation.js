// Question generation shared by the browser, the API and the tests. No I/O here.

export const MAX_QUESTIONS = 100;
export const BATCH_SIZE = 20;
export const SEGMENT_CHARS = 24000;
const CONCURRENCY = 5;
const TOP_UP_ROUNDS = 3;

const FOCUS = [
  'definitions and terms',
  'numbers, dates and thresholds',
  'steps and procedures',
  'applying a rule to a short work situation',
  'roles, scope and coverage',
  'formulas and how measures are derived',
  'exceptions, errors and quality checks',
];

export function normalizeText(raw) {
  return String(raw || '')
    .replace(/\u00ad/g, '')
    .replace(/(\p{L})-\n(\p{Ll})/gu, '$1$2')
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function shuffle(list, random = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const key = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();

// Returns a well-formed question, or null if it cannot be used.
export function cleanQuestion(raw) {
  const question = typeof raw?.question === 'string' ? raw.question.trim().replace(/^[([](?:easy|medium|hard)[)\]]\s*[:.-]?\s*/i, '') : '';
  const options = Array.isArray(raw?.options) ? raw.options.map((o) => (typeof o === 'string' ? o.trim() : '')) : [];
  const { correctAnswer } = raw || {};
  if (question.length < 8 || question.length > 1000) return null;
  if (options.length !== 4 || options.some((o) => !o || o.length > 500)) return null;
  if (new Set(options.map(key)).size !== 4) return null;
  if (!Number.isInteger(correctAnswer) || correctAnswer < 0 || correctAnswer > 3) return null;
  return {
    question,
    options,
    correctAnswer,
    difficulty: ['Easy', 'Medium', 'Hard'].includes(raw.difficulty) ? raw.difficulty : 'Medium',
    explanation: typeof raw.explanation === 'string' ? raw.explanation.trim().slice(0, 1500) : '',
  };
}

// Models tend to favour one answer position, so mix it.
export function shuffleOptions(q, random = Math.random) {
  const order = shuffle([0, 1, 2, 3], random);
  return { ...q, options: order.map((i) => q.options[i]), correctAnswer: order.indexOf(q.correctAnswer) };
}

const words = (q) => new Set(key(q.question).match(/[\p{L}\p{M}\p{N}_]+/gu) || []);

export function isDuplicate(candidate, existing) {
  const a = words(candidate);
  const answer = key(candidate.options[candidate.correctAnswer]);
  const choices = (q) => q.options.map(key).sort().join('|');
  return existing.some((other) => {
    const b = words(other);
    let shared = 0;
    for (const w of a) if (b.has(w)) shared++;
    const overlap = shared / (a.size + b.size - shared || 1);
    const sameAnswer = answer === key(other.options[other.correctAnswer]);
    // The same question in other words usually keeps the same four options.
    if (sameAnswer && overlap > 0.2 && choices(candidate) === choices(other)) return true;
    return overlap > 0.9 ? sameAnswer || overlap === 1 : overlap > 0.7 && sameAnswer;
  });
}

// Part of the document for one batch. Long parts are sampled evenly.
export function segmentFor(text, index, total) {
  if (text.length <= SEGMENT_CHARS) return text;
  const start = Math.floor((text.length * index) / total);
  const end = Math.floor((text.length * (index + 1)) / total);
  if (end - start <= SEGMENT_CHARS) {
    return text.slice(start, Math.max(end, Math.min(text.length, start + SEGMENT_CHARS / 2)));
  }
  const windows = 4;
  const size = Math.floor(SEGMENT_CHARS / windows) - 10;
  return Array.from({ length: windows }, (_, i) => {
    const at = start + Math.floor(((end - start - size) * i) / (windows - 1));
    return text.slice(at, at + size);
  }).join('\n[...]\n');
}

// Runs batches until `count` good questions exist or the source stops giving new ones.
// callBatch({ text, count, focus, exclude }) must resolve to an array of raw questions.
export async function runGeneration({ text, count, callBatch, onProgress = () => {}, signal }) {
  const target = Math.min(MAX_QUESTIONS, Math.max(1, count));
  const accepted = [];
  let lastError = null;
  let focusIndex = 0;
  let emptyRounds = 0;

  for (let round = 0; round <= TOP_UP_ROUNDS && accepted.length < target; round++) {
    const before = accepted.length;
    let failed = false;
    const missing = target - before;
    const total = Math.ceil(missing / BATCH_SIZE);
    const jobs = Array.from({ length: total }, (_, i) => ({
      text: segmentFor(text, i, total),
      count: Math.min(BATCH_SIZE, missing - i * BATCH_SIZE),
      focus: FOCUS[focusIndex++ % FOCUS.length],
    }));

    const worker = async () => {
      for (let job = jobs.shift(); job; job = jobs.shift()) {
        signal?.throwIfAborted();
        try {
          const raw = await callBatch({ ...job, exclude: accepted.map((q) => q.question) });
          for (const item of raw) {
            const q = cleanQuestion(item);
            if (q && accepted.length < target && !isDuplicate(q, accepted)) accepted.push(shuffleOptions(q));
          }
          onProgress(accepted.length, accepted.at(-1)?.question);
        } catch (err) {
          if (signal?.aborted) throw err;
          lastError = err;
          failed = true;
          // A bad key or a spent quota will not fix itself on the next batch.
          if (err.fatal) jobs.length = 0;
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, total) }, worker));
    if (lastError?.fatal) break;
    // No gain means the source is used up, unless a request failed. That earns one more try.
    if (accepted.length === before && (!failed || emptyRounds++)) break;
  }

  if (!accepted.length && lastError) throw lastError;
  return { questions: accepted, error: accepted.length < target ? lastError : null };
}

/* ── Generation without AI: blanks in the document's own sentences ── */

const STOP = new Set(('about above across after against along among another around because been before being below between both cannot could does doing down during each either every first from further have having here into itself more most must neither only other over same shall should since some such than that their them then there these they this those through under until upon very were what when where which while will with within without would also using used based including').split(' '));

export function splitSentences(text) {
  const joined = [];
  for (const line of normalizeText(text).split('\n')) {
    const prev = joined[joined.length - 1];
    // PDF lines wrap mid-sentence, so rejoin them unless the line looks complete.
    if (prev && !/[.!?:;|]$/.test(prev) && /^[\p{Ll}(\d]/u.test(line) && !/^\d+[.)]\s/.test(line)) {
      joined[joined.length - 1] = `${prev} ${line}`;
    } else if (line) joined.push(line);
  }
  const seen = new Set();
  const all = joined
    .flatMap((l) => l.split(/(?<=[.!?।])\s+(?=[\p{Lu}\p{Lo}\d"'(])/u))
    .map((s) => s.trim())
    .filter((s) => {
      const n = s.split(/\s+/).length;
      if (n < 7 || n > 60 || seen.has(key(s))) return false;
      seen.add(key(s));
      return true;
    });
  // Headings and page furniture rarely end in punctuation, so drop them when possible.
  const complete = all.filter((s) => /[.!?।]["')]?$/.test(s));
  return complete.length >= 5 ? complete : all;
}

function termsIn(sentence) {
  const found = [];
  const add = (type, match, value = match[0]) => found.push({ type, value, at: match.index });
  for (const m of sentence.matchAll(/(?<![\w.,/-])\d[\d,]*(?:\.\d+)?%?(?![\w/-])/g)) add('number', m);
  for (const m of sentence.matchAll(/\b[A-Z][A-Z&]{1,7}\b/g)) add('acronym', m);
  for (const m of sentence.matchAll(/\b[A-Z][a-z]+(?: (?:of |and )?[A-Z][a-z]+)+\b/g)) add('name', m);
  for (const m of sentence.matchAll(/(?<![\w-])[a-z]{6,}(?![\w-])/g)) if (!STOP.has(m[0])) add('word', m);
  return found;
}

function numberDistractors(value, random) {
  const percent = value.endsWith('%');
  const digits = value.replace(/[,%]/g, '');
  const n = Number(digits);
  const decimals = digits.split('.')[1]?.length || 0;
  const isYear = !percent && !decimals && !value.includes(',') && n >= 1900 && n <= 2100;
  const steps = isYear ? [-5, -3, -2, -1, 1, 2, 3, 5]
    : n <= 10 && !decimals ? [-3, -2, -1, 1, 2, 3, 4]
      : [-0.5, -0.25, -0.1, 0.1, 0.2, 0.5, 1].map((r) => r * n);
  const format = (x) => (value.includes(',') ? x.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) : x.toFixed(decimals)) + (percent ? '%' : '');
  const options = steps.map((s) => n + s).filter((x) => x >= 0 && !(percent && x > 100)).map(format);
  return shuffle([...new Set(options)].filter((x) => x !== value), random);
}

export function generateOffline(text, count, random = Math.random) {
  const sentences = splitSentences(text);
  const pools = { acronym: new Set(), name: new Set(), word: new Set() };
  const perSentence = sentences.map((sentence) => {
    const terms = termsIn(sentence);
    for (const t of terms) pools[t.type]?.add(t.value);
    const rank = { number: 0, acronym: 1, name: 1, word: 2 };
    return shuffle(terms, random).sort((a, b) => rank[a.type] - rank[b.type]);
  });

  const out = [];
  // One blank per sentence each pass, so questions spread over the document first.
  for (let pass = 0; pass < 6 && out.length < count; pass++) {
    for (const i of shuffle(sentences.map((_, n) => n), random)) {
      const term = perSentence[i][pass];
      if (!term || out.length >= count) continue;
      const sentence = sentences[i];
      const lower = sentence.toLowerCase();
      const wrong = (term.type === 'number'
        ? numberDistractors(term.value, random)
        : shuffle([...pools[term.type]], random).filter((v) => v.length > 1)
      ).filter((v) => !lower.includes(v.toLowerCase()) && key(v) !== key(term.value)).slice(0, 3);
      const blanked = `${sentence.slice(0, term.at)}______${sentence.slice(term.at + term.value.length)}`;
      // Skip if the answer is still visible elsewhere in the sentence.
      if (wrong.length < 3 || blanked.toLowerCase().includes(term.value.toLowerCase())) continue;
      const q = cleanQuestion({
        question: `Fill in the blank: ${blanked}`,
        options: [term.value, ...wrong],
        correctAnswer: 0,
        difficulty: term.type === 'number' ? 'Hard' : term.type === 'word' ? 'Easy' : 'Medium',
        explanation: sentence,
      });
      if (q && !out.some((o) => o.question === q.question)) out.push(shuffleOptions(q, random));
    }
  }
  return out;
}
