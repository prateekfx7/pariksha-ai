'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, Upload, Play, CheckCircle2, FileText } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { skills } from '@/data/mockData';

const SAMPLE_TOPICS = [
  {
    label: 'NSSO Sampling & CAPI Protocols',
    skill: 'Survey Design',
    text: 'Stratified multi-stage sampling in NSSO socio-economic surveys divides rural and urban frames into First Stage Units (FSUs). CAPI geo-fencing validates enumerator coordinates against LGD village boundaries.',
  },
  {
    label: 'GIS Spatial Joins & LGD Mapping',
    skill: 'GIS & Spatial Analysis',
    text: 'Spatial data infrastructure in official statistics aligns Census 2011 polygons with Local Government Directory (LGD) codes using topological snapping and CRS EPSG:4326/32644.',
  },
  {
    label: 'GDP Base Year & GVA Deflation',
    skill: 'Statistical Methods',
    text: 'National Accounts Statistics compute Gross Value Added (GVA) at basic prices using double deflation for manufacturing and CPI/WPI deflators for services.',
  },
];

function buildLocalQuestions(topic, skill, count) {
  const cleanTopic = topic.trim().slice(0, 80) || skill;
  const templates = [
    {
      q: `In the context of "${cleanTopic}", what is the primary objective of standardizing data collection protocols?`,
      options: [
        'Reducing non-sampling bias and ensuring frame consistency',
        'Eliminating the need for sample weights',
        'Replacing metadata documentation entirely',
        'Increasing manual transcription steps',
      ],
      correct: 0,
      difficulty: 'Easy',
      explanation: 'Standardized protocols minimize non-sampling error and keep data comparable across rounds.',
    },
    {
      q: `Which validation check is most critical when auditing datasets related to ${skill}?`,
      options: [
        'Ignoring outlier values during aggregation',
        'Cross-checking identifiers, range bounds, and missingness patterns',
        'Sorting records alphabetically before weighting',
        'Removing all categorical variables',
      ],
      correct: 1,
      difficulty: 'Medium',
      explanation: 'Identifier integrity, range checks, and missingness audits prevent downstream estimation bias.',
    },
    {
      q: `How should an officer handle incomplete records discovered during a ${cleanTopic} review?`,
      options: [
        'Substitute arbitrary nearby units without documentation',
        'Delete the entire stratum from the final release',
        'Apply documented imputation or weight-adjustment rules and log the audit trail',
        'Duplicate the previous quarter’s values',
      ],
      correct: 2,
      difficulty: 'Hard',
      explanation: 'Methodological integrity requires documented imputation or re-weighting rather than ad-hoc substitution.',
    },
    {
      q: `Which output best demonstrates readiness in ${skill} for official statistical reporting?`,
      options: [
        'Unannotated raw spreadsheets',
        'Reproducible pipeline with documented metadata and variance estimates',
        'Single-point averages without confidence intervals',
        'Manual screenshots of charts',
      ],
      correct: 1,
      difficulty: 'Medium',
      explanation: 'Official statistics require reproducibility, metadata, and precision estimates.',
    },
    {
      q: `When scaling ${cleanTopic} workflows across state and central units, what ensures interoperability?`,
      options: [
        'Proprietary local file naming',
        'Adherence to common classification standards (NIC/NCO/LGD) and schemas',
        'Disabling version control',
        'Using separate unlinked codebooks per district',
      ],
      correct: 1,
      difficulty: 'Easy',
      explanation: 'Common national classifications and schemas allow seamless aggregation across units.',
    },
  ];
  return templates.slice(0, count);
}

export default function QuizGeneratorPage() {
  const { addGeneratedQuiz, apiKey } = useApp();
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [skill, setSkill] = useState(skills[0]);
  const [sourceText, setSourceText] = useState('');
  const [questionCount, setQuestionCount] = useState(5);
  const [generating, setGenerating] = useState(false);
  const [previewQuiz, setPreviewQuiz] = useState(null);
  const [error, setError] = useState('');

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!title) setTitle(file.name.replace(/\.[^.]+$/, ''));

    if (file.type === 'text/plain' || file.name.endsWith('.md') || file.name.endsWith('.csv')) {
      const text = await file.text();
      setSourceText(text.slice(0, 6000));
    } else {
      setSourceText(`Uploaded document: ${file.name} (${Math.round(file.size / 1024)} KB). Generate competency assessment questions for ${skill}.`);
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError('');
    if (!sourceText.trim() && !title.trim()) {
      setError('Enter a topic, paste reference text, or upload a file.');
      return;
    }

    setGenerating(true);
    try {
      let questions = null;

      if (apiKey && apiKey.trim().startsWith('AIza')) {
        const prompt = `Generate ${questionCount} multiple-choice questions for Indian Official Statistics officers on skill "${skill}".
Source/Topic: ${title || skill}
Content: ${sourceText.slice(0, 4000)}
Return ONLY valid JSON array with objects: { "q": string, "options": [string, string, string, string], "correct": number (0-3), "difficulty": "Easy"|"Medium"|"Hard", "explanation": string }.`;

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey.trim())}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
          }
        );

        if (res.ok) {
          const data = await res.json();
          const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const match = raw.match(/\[[\s\S]*\]/);
          if (match) {
            const parsed = JSON.parse(match[0]);
            if (Array.isArray(parsed) && parsed.length > 0) {
              questions = parsed;
            }
          }
        }
      }

      if (!questions) {
        questions = buildLocalQuestions(title || sourceText, skill, questionCount);
      }

      const quiz = {
        id: `quiz-${Date.now()}`,
        title: title.trim() || `${skill} Assessment`,
        skill,
        difficulty: 'Mixed',
        duration: `${questions.length * 2} min`,
        questions,
        createdAt: new Date().toISOString(),
      };
      setPreviewQuiz(quiz);
    } catch {
      setError('Failed to generate questions. Falling back to local template.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveAndStart = () => {
    if (!previewQuiz) return;
    addGeneratedQuiz(previewQuiz);
    router.push(`/quiz/${previewQuiz.id}`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 920 }}>
      <div>
        <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 4px' }}>AI Quiz Generator</h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0 }}>
          Turn any manual, circular, or topic into difficulty-tagged MCQs.
          {!apiKey && ' (Using local generator — add a Gemini API key in Settings for live LLM generation.)'}
        </p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {SAMPLE_TOPICS.map((sample) => (
          <button
            key={sample.label}
            type="button"
            className="btn-secondary"
            style={{ fontSize: 12, padding: '6px 12px' }}
            onClick={() => {
              setTitle(sample.label);
              setSkill(sample.skill);
              setSourceText(sample.text);
            }}
          >
            <FileText size={13} /> {sample.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleGenerate} className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          <div>
            <label className="form-label">Quiz Title / Topic</label>
            <input
              className="form-input"
              type="text"
              placeholder="e.g., NSSO 79th Round Field Manual"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="form-label">Target Skill</label>
            <select className="form-input" value={skill} onChange={(e) => setSkill(e.target.value)}>
              {skills.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="form-label">Questions</label>
            <select className="form-input" value={questionCount} onChange={(e) => setQuestionCount(Number(e.target.value))}>
              <option value={3}>3 Questions</option>
              <option value={5}>5 Questions</option>
            </select>
          </div>
        </div>

        <div>
          <label className="form-label">Source Content or Reference Notes</label>
          <textarea
            className="form-input"
            rows={5}
            placeholder="Paste syllabus notes, survey manual excerpts, or key concepts..."
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <label className="btn-secondary" style={{ cursor: 'pointer' }}>
            <Upload size={15} /> Upload File (.txt, .md, .pdf)
            <input type="file" accept=".txt,.md,.csv,.pdf" onChange={handleFileUpload} style={{ display: 'none' }} />
          </label>

          <button type="submit" className="btn-primary" disabled={generating}>
            <Sparkles size={16} />
            {generating ? 'Generating...' : 'Generate Quiz'}
          </button>
        </div>

        {error && <div style={{ color: '#ef4444', fontSize: 13 }}>{error}</div>}
      </form>

      {previewQuiz && (
        <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>{previewQuiz.title}</h2>
              <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                {previewQuiz.skill} • {previewQuiz.questions.length} MCQs
              </span>
            </div>
            <button type="button" className="btn-primary" onClick={handleSaveAndStart}>
              <Play size={15} /> Save & Start Quiz
            </button>
          </div>

          {previewQuiz.questions.map((item, idx) => (
            <div key={idx} style={{ padding: 16, borderRadius: 10, background: 'var(--bg-secondary)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                <strong style={{ fontSize: 14 }}>Q{idx + 1}. {item.q}</strong>
                <span className="badge">{item.difficulty}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 8 }}>
                {item.options.map((opt, oi) => (
                  <div
                    key={oi}
                    style={{
                      fontSize: 13,
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: oi === item.correct ? '1px solid #22c55e' : '1px solid var(--border-color)',
                      color: oi === item.correct ? '#22c55e' : 'var(--text-secondary)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    {oi === item.correct && <CheckCircle2 size={14} />}
                    <span>{opt}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
