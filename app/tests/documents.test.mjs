import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { gzipSync } from 'node:zlib';
import { extractText } from 'unpdf';
import { fetchPublic, isPublicAddress } from '../src/lib/server/fetchPublic.js';
import { htmlToText, readSource } from '../src/lib/server/readSource.js';
import { buildTestPdf } from '../src/lib/server/testPdf.js';
import { summariseTest } from '../src/lib/results.js';
import { addDays, monthGrid, officerSchedule } from '../src/lib/schedule.js';

const allow = () => true;
const body = 'Stratified sampling divides the population into groups. '.repeat(40);
const make = (n) => Array.from({ length: n }, (_, i) => ({
  question: `Question ${i + 1}: what does rule ${i + 1} say about the sampling frame?`,
  options: ['First', i % 3 ? 'Second' : 'A much longer option that explains the rule in full so it cannot fit in half of the page width', 'Third', 'Fourth'],
  correctAnswer: i % 4, difficulty: ['Easy', 'Medium', 'Hard'][i % 3], explanation: `Because of clause ${i + 1}.`,
}));

test('only public addresses pass', () => {
  for (const a of ['127.0.0.1', '10.1.2.3', '172.20.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '224.0.0.1', '255.255.255.255', '::1', '::', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1', '64:ff9b::7f00:1', '2002:7f00:1::', 'x']) assert.equal(isPublicAddress(a), false, a);
  for (const a of ['8.8.8.8', '151.101.1.42', '2606:4700::1111']) assert.equal(isPublicAddress(a), true, a);
});

test('reads papers from links', async (t) => {
  const pdf = await buildTestPdf({ title: 'Paper', skill: 'S', questions: make(12) });
  const server = http.createServer((req, res) => {
    const page = (html, headers = {}) => { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', ...headers }); res.end(html); };
    if (req.url === '/pdf') { res.writeHead(200, { 'Content-Type': 'application/octet-stream' }); return res.end(pdf); }
    if (req.url === '/journal') return page('<meta name="citation_title" content="Rates &amp; ratios"><meta name="citation_pdf_url" content="/pdf">short');
    if (req.url === '/article') return page(gzipSync(`<title>Sampling</title><nav>MENU</nav><p>${body}</p><script>bad()</script>`), { 'Content-Encoding': 'gzip' });
    if (req.url === '/go') { res.writeHead(302, { Location: '/article' }); return res.end(); }
    if (req.url === '/loop') { res.writeHead(302, { Location: '/loop' }); return res.end(); }
    if (req.url === '/big') return page('x'.repeat(5000));
    if (req.url === '/paywall') { res.writeHead(403); return res.end(); }
    return page('tiny');
  }).listen(0, '127.0.0.1');
  await new Promise((r) => { server.once('listening', r); });
  t.after(() => server.close());
  const at = (p) => `http://127.0.0.1:${server.address().port}${p}`;

  await assert.rejects(fetchPublic(at('/article')), /public internet/);
  await assert.rejects(fetchPublic('http://localhost/'), /public internet/);
  assert.equal((await readSource(at('/pdf'), { allow })).pages > 0, true);
  const journal = await readSource(at('/journal'), { allow });
  assert.equal(journal.name, 'Rates & ratios');
  assert.match(journal.text, /sampling frame/);
  const article = await readSource(at('/go'), { allow });
  assert.equal(article.name, 'Sampling');
  assert.ok(!/MENU|bad\(\)/.test(article.text));
  await assert.rejects(readSource(at('/loop'), { allow }), /too many times/);
  await assert.rejects(readSource(at('/paywall'), { allow }), /Download the PDF/);
  await assert.rejects(readSource(at('/tiny'), { allow }), /too little text/);
  await assert.rejects(fetchPublic(at('/big'), { allow, maxBytes: 1000 }), /over/);
});

test('page text keeps words and drops markup, quickly', () => {
  assert.equal(htmlToText('<p>If a &lt; b &amp; <b>c</b></p><!-- x --><style>p{}</style><p>n < 5 &#8805; 2</p>'), 'If a < b & c\n\nn < 5 ≥ 2');
  const started = Date.now();
  htmlToText('<nav>'.repeat(400_000));
  assert.ok(Date.now() - started < 2000);
});

test('PDF has every question once, with answers only when asked', async () => {
  const questions = make(100);
  questions[0].question = 'Is variance σ² ≥ 0 and is ∑x finite?';
  questions[1].question = 'प्रतिदर्श सर्वेक्षण क्या है?';
  const read = async (answers) => (await extractText(new Uint8Array(await buildTestPdf({ title: 'Hundred', skill: 'Survey Design', sourceName: 'manual.pdf', questions }, { answers })), { mergePages: true }));
  const [paper, key] = await Promise.all([read(false), read(true)]);
  const flat = paper.text.replace(/\s+/g, ' ');
  for (let i = 3; i <= 100; i++) assert.equal(flat.split(`Question ${i}:`).length, 2, `question ${i}`);
  assert.ok(flat.includes('σ² ≥ 0') && flat.includes('Section A: Easy questions') && flat.includes('Section C: Hard questions'));
  assert.ok(!/Answer key|Because of clause/.test(flat));
  assert.ok(key.text.includes('Answer key') && key.text.includes('Because of clause 100.'));
  assert.ok(flat.includes(`Page ${paper.totalPages} of ${paper.totalPages}`));
});

test('results and schedule use real records only', () => {
  const questions = make(2);
  const row = { name: 'A', correct: 1, total: 2, answers: [0, 0] };
  const r = summariseTest(questions, [row, { name: 'B', correct: null, total: null, answers: null }]);
  assert.deepEqual([r.finished, r.average, r.officers[1].percent, r.hardest.map((h) => h.index)], [1, 50, null, [1]]);
  assert.equal(summariseTest(questions, [{ name: 'B', total: null }]).average, null);

  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(monthGrid(2027, 1).filter(Boolean).length, 28);
  assert.equal(monthGrid(2027, 0).indexOf('2027-01-01'), 4); // a Friday
  const list = officerSchedule({
    quizzes: [{ id: 'q', title: 'T', assigned: true, done: false, dueOn: '2027-01-05', addedAt: '2026-12-26' }, { id: 'd', assigned: true, done: true, dueOn: '2027-01-02' }],
    measured: { A: '2026-12-31', B: '2026-12-31' }, diagnosticAt: '2026-12-31',
  }, '2026-12-31');
  assert.deepEqual(list.map((i) => [i.id, i.left]), [['q', 5], ['diagnostic', 30], ['retest-2026-12-31', 90]]);
  assert.equal(list[0].passed, 0.5);
});

test('the certificate is one readable page with its disclaimer', async () => {
  const { buildCertificate } = await import('../src/lib/server/certificatePdf.js');
  const levels = ['Survey Design', 'GIS & Spatial Analysis', 'Data Science & Analytics', 'AI & Machine Learning', 'Statistical Methods', 'Data Governance'].map((skill) => ({ skill, current: 82, target: 70, gap: 0 }));
  const pdf = await buildCertificate({ name: 'आशा Sharma', role: 'Statistical Officer', parikshaId: 'PAR-TEST1234', levels, date: new Date('2026-12-31') });
  const { extractText, getDocumentProxy } = await import('unpdf');
  const { totalPages, text } = await extractText(await getDocumentProxy(new Uint8Array(pdf)), { mergePages: true });
  assert.equal(totalPages, 1);
  assert.match(text.replace(/\s+/g, ' '), /not a certificate from the Government of India/);
  if (process.env.CERT_OUT) (await import('node:fs')).writeFileSync(process.env.CERT_OUT, pdf);
});
