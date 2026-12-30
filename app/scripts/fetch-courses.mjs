// Refreshes src/data/courses.json from the lists iGOT Karmayogi shows without a login.
// Run: npm run courses:refresh
import { writeFile } from 'node:fs/promises';

const BASE = 'https://igotkarmayogi.gov.in';
const load = async (path, options) => {
  const res = await fetch(BASE + path, { ...options, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`${path} answered ${res.status}`);
  return res.json();
};
const [featured, listed] = await Promise.all([
  load('/api/course/v2/explore'),
  load('/apis/public/v8/public/content/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ request: { query: '', filters: { primaryCategory: ['Course'], status: ['Live'] }, limit: 500 } }),
  }),
]);

const found = new Map();
const walk = (node) => {
  if (!node || typeof node !== 'object') return;
  if (node.identifier?.startsWith?.('do_') && node.name && node.primaryCategory === 'Course') found.set(node.identifier, node);
  Object.values(node).forEach(walk);
};
walk(featured);
walk(listed);

const first = (v) => (Array.isArray(v) ? v[0] : v) || null;
const list = [...found.values()].map((c) => ({
  id: c.identifier,
  title: c.name.replace(/\s+/g, ' ').trim(),
  provider: c.source || first(c.organisation) || 'iGOT Karmayogi',
  minutes: Math.round(Number(c.duration) / 60) || null,
  level: c.difficultyLevel || null,
}));
if (list.length < 20) throw new Error(`Only ${list.length} courses found, so the file was left unchanged.`);
await writeFile(new URL('../src/data/courses.json', import.meta.url),
  `${JSON.stringify({ fetchedOn: new Date().toISOString().slice(0, 10), courses: list }, null, 1)}\n`);
console.log(`Saved ${list.length} courses.`);
