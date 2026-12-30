'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SegmentedControl } from '@/components/vendor/SegmentedControl';
import { FileText, Trash2, Upload, X } from 'lucide-react';
import GenLoading from '@/components/GenLoading';
import { providers } from '@/lib/aiProviders';
import { useApp } from '@/context/AppContext';
import { skills } from '@/data/skills';
import { api } from '@/lib/api';
import { readDocument } from '@/lib/readDocument';
import { generateOffline, MAX_QUESTIONS, normalizeText, runGeneration } from '@/lib/generation';

const SAMPLES = [
  { label: 'NSS 79th Round manual', file: 'MoSPI_NSSO_79th_Round_Survey_Manual.pdf', skill: 'Survey Design' },
  { label: 'GDP compilation guide', file: 'MoSPI_National_Accounts_GDP_Compendium.pdf', skill: 'Statistical Methods' },
  { label: 'Survey of Industries handbook', file: 'MoSPI_Annual_Survey_of_Industries_Handbook.pdf', skill: 'Data Governance' },
];
const COUNTS = [10, 25, 50, MAX_QUESTIONS];

export default function QuestionGenerator() {
  const { serverAi, saveQuiz, user } = useApp();
  const router = useRouter();
  const [doc, setDoc] = useState(null);
  const [from, setFrom] = useState('file'); // file | link | text
  const [link, setLink] = useState('');
  const [saved, setSaved] = useState(null);
  const [pasted, setPasted] = useState('');
  const [title, setTitle] = useState('');
  const [skill, setSkill] = useState(skills[0]);
  const [count, setCount] = useState(100);
  const [useAi, setUseAi] = useState(true);
  const [status, setStatus] = useState('idle'); // idle | reading | generating | saving
  const [progress, setProgress] = useState({ done: 0 });
  const [result, setResult] = useState(null);
  const [showAnswers, setShowAnswers] = useState(true);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const abortRef = useRef(null);
  const resultRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => { if (result) resultRef.current?.focus(); }, [result]);

  const ai = serverAi && useAi;
  const pasting = from === 'text';
  const busy = status !== 'idle';

  const openFile = async (file, presetSkill) => {
    if (!file || busy) return;
    setError('');
    setResult(null);
    setStatus('reading');
    try {
      const next = await readDocument(file);
      setDoc(next);
      setTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' '));
      if (presetSkill) setSkill(presetSkill);
    } catch (err) {
      setDoc(null);
      setError(err.message);
    } finally {
      setStatus('idle');
    }
  };

  const openLink = async () => {
    if (!link.trim() || busy) return;
    setError('');
    setResult(null);
    setStatus('reading');
    try {
      const paper = await api('/api/source', { body: { url: link } });
      setDoc({ ...paper, words: paper.text.split(/\s+/).length });
      setTitle(paper.name);
    } catch (err) {
      setError(err.message);
    } finally {
      setStatus('idle');
    }
  };

  const openSample = async (sample) => {
    try {
      const res = await fetch(`/samples/${sample.file}`);
      if (!res.ok) throw new Error();
      await openFile(new File([await res.blob()], sample.file, { type: 'application/pdf' }), sample.skill);
    } catch {
      setError('The sample could not be loaded. Try again.');
    }
  };

  const generate = async (e) => {
    e.preventDefault();
    const text = doc ? doc.text : normalizeText(pasted);
    if (text.length < 200) {
      setError(pasting ? 'Paste at least a few paragraphs (200 characters).' : 'Add a document first.');
      return;
    }
    setError('');
    setResult(null);
    setSaved(null);
    setProgress({ done: 0 });
    setStatus('generating');
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      let questions;
      let warning = null;
      if (ai) {
        const run = await runGeneration({
          text, count,
          signal: controller.signal,
          onProgress: (done, latest) => setProgress({ done, latest }),
          callBatch: async (job) => (await api('/api/generate', {
            body: { ...job, skill, title },
            signal: controller.signal,
          })).questions,
        });
        questions = run.questions;
        warning = run.error?.message || null;
      } else {
        questions = generateOffline(text, count);
      }
      if (!questions.length) throw new Error('No questions could be made from this text. Try a document with full sentences.');
      setResult({ questions, warning, requested: count, engine: ai ? serverAi : 'offline' });
    } catch (err) {
      if (!controller.signal.aborted) setError(err.message);
    } finally {
      setStatus('idle');
    }
  };

  // Saves once, then opens the test or its PDF.
  const save = async (then) => {
    setError('');
    setStatus('saving');
    try {
      const quiz = saved || await saveQuiz({
        title: title.trim() || `${skill} test`, skill, sourceName: doc?.name || '', engine: result.engine, questions: result.questions,
      });
      setSaved(quiz);
      if (then === 'pdf') Object.assign(document.createElement('a'), { href: `/api/quizzes/${quiz.id}/pdf?answers=1`, download: '' }).click();
      else router.push(`/quiz/${quiz.id}`);
    } catch (err) {
      setError(err.message);
    }
    setStatus('idle');
  };

  const removeQuestion = (index) => {
    setSaved(null);
    setResult((r) => ({ ...r, removed: (r.removed || 0) + 1, questions: r.questions.filter((_, i) => i !== index) }));
  };

  const made = result ? result.questions.length + (result.removed || 0) : 0;

  return (
    <div className="gen">
      <form className="card gen-form" onSubmit={generate}>
        <div className="gen-source">
          {!doc && (
            <SegmentedControl
              variant="tray" aria-label="Where the material comes from" value={from} onChange={(v) => { setFrom(v); setError(''); }} disabled={busy}
              options={[{ value: 'file', label: 'PDF or file' }, { value: 'link', label: 'Paper link' }, { value: 'text', label: 'Paste text' }]}
            />
          )}
          {doc ? (
            <div className="gen-file">
              <FileText size={22} aria-hidden="true" />
              <div>
                <strong>{doc.name}</strong>
                <span>{doc.pages ? `${doc.pages} ${doc.pages === 1 ? 'page' : 'pages'}, ` : ''}{doc.words.toLocaleString('en-IN')} words</span>
              </div>
              <button type="button" className="icon-btn" disabled={busy} onClick={() => { setDoc(null); setResult(null); }} aria-label="Remove document"><X size={18} /></button>
            </div>
          ) : from === 'link' ? (
            <div className="gen-link">
              <label htmlFor="gen-link">Link to a research paper or article</label>
              <div>
                <input id="gen-link" type="url" inputMode="url" placeholder="https://arxiv.org/abs/…" maxLength={2000} value={link} disabled={busy}
                  onChange={(e) => setLink(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); openLink(); } }} />
                <button type="button" className="btn btn-dark" disabled={busy || !link.trim()} onClick={openLink}>{status === 'reading' ? 'Reading…' : 'Get paper'}</button>
              </div>
              <p className="hint">Works with open papers and public pages. If a journal asks for payment or sign-in, download the PDF and upload it.</p>
            </div>
          ) : pasting ? (
            <div>
              <label htmlFor="gen-paste">Source text</label>
              <textarea id="gen-paste" rows={8} value={pasted} onChange={(e) => setPasted(e.target.value)} />
            </div>
          ) : (
            <>
              <label
                className={`gen-drop ${dragging ? 'is-over' : ''}`}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); openFile(e.dataTransfer.files?.[0]); }}
              >
                <Upload size={26} aria-hidden="true" />
                <strong>{status === 'reading' ? 'Reading your document…' : 'Choose a PDF or drop it here'}</strong>
                <span>PDF, TXT, MD or CSV up to 50 MB. Scanned PDFs do not work yet.</span>
                <input type="file" accept=".pdf,.txt,.md,.csv" disabled={busy} onChange={(e) => { openFile(e.target.files?.[0]); e.target.value = ''; }} />
              </label>
              <p className="gen-alt">
                Try a sample:{' '}
                {SAMPLES.map((s) => (
                  <button key={s.file} type="button" className="link" disabled={busy} onClick={() => openSample(s)}>{s.label}</button>
                ))}
              </p>
            </>
          )}
        </div>

        <div className="gen-options">
          <fieldset disabled={busy}>
            <legend>Number of questions</legend>
            <SegmentedControl
              variant="tray" aria-label="Number of questions" value={String(count)} onChange={(v) => setCount(Number(v))}
              options={COUNTS.map((n) => ({ value: String(n), label: String(n) }))} disabled={busy}
            />
          </fieldset>
          <div className="two">
            <div>
              <label htmlFor="gen-title">Test name</label>
              <input id="gen-title" maxLength={200} value={title} disabled={busy} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div>
              <label htmlFor="gen-skill">Skill it measures</label>
              <select id="gen-skill" value={skill} disabled={busy} onChange={(e) => setSkill(e.target.value)}>
                {skills.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
          {serverAi ? (
            <label className="gen-check">
              <input type="checkbox" checked={useAi} disabled={busy} onChange={(e) => setUseAi(e.target.checked)} />
              <span>Write questions with AI. This sends the document text to {providers[serverAi].sentTo}.</span>
            </label>
          ) : (
            <p className="gen-note">
              No AI key is set, so you will get fill-in-the-blank questions made from the document&apos;s own sentences.
            </p>
          )}
          {status === 'generating' ? (
            <button type="button" className="btn btn-light" onClick={() => abortRef.current?.abort()}>Stop generating</button>
          ) : (
            <button type="submit" className="btn btn-dark" disabled={busy || (!doc && !pasting)}>Generate {count} questions</button>
          )}
        </div>
      </form>

      {error && <p className="notice" role="alert">{error}</p>}

      {status === 'generating' && <GenLoading done={progress.done} latest={progress.latest} count={count} />}

      {result && (
        <section className="card gen-result" aria-labelledby="gen-result-title">
          <header>
            <div>
              <h2 id="gen-result-title" tabIndex={-1} ref={resultRef}>{result.questions.length} questions ready to check</h2>
              {made < result.requested && (
                <p>
                  You asked for {result.requested}. {result.warning
                    ? `Generation stopped early: ${result.warning}`
                    : `This document supports ${made} different questions. A longer document gives more.`}
                </p>
              )}
              <p>{providers[result.engine] ? 'Written by AI. ' : ''}Read each answer before you use this as an official test.</p>
            </div>
            <div className="gen-result-actions">
              <button type="button" className="btn btn-light" aria-pressed={showAnswers} onClick={() => setShowAnswers((v) => !v)}>{showAnswers ? 'Hide answers' : 'Show answers'}</button>
              <button type="button" className="btn btn-light" disabled={busy || !result.questions.length} onClick={() => save('pdf')}>Download PDF</button>
              <button type="button" className="btn btn-dark" disabled={busy || !result.questions.length} onClick={() => save()}>{status === 'saving' ? 'Saving…' : user.accountType === 'trainer' ? 'Save and share' : 'Save and start test'}</button>
            </div>
          </header>
          <ol className="gen-list">
            {result.questions.map((q, i) => (
              <li key={q.question}>
                <div className="gen-q">
                  <p>{q.question}</p>
                  <button type="button" className="icon-btn" onClick={() => removeQuestion(i)} aria-label={`Remove question ${i + 1}`}><Trash2 size={16} /></button>
                </div>
                <ul>
                  {q.options.map((o, n) => (
                    <li key={o} className={showAnswers && n === q.correctAnswer ? 'is-answer' : ''}>
                      <span className="letter">{'ABCD'[n]}</span> {o}
                      {showAnswers && n === q.correctAnswer && <span className="sr-only"> (correct answer)</span>}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
