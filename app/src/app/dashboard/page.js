'use client';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import QuestionGenerator from '@/components/QuestionGenerator';
import SkillRails from '@/components/SkillRails';

const date = (value) => new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

export default function DashboardPage() {
  const { currentUser, gapData, quizHistory, generatedQuizzes, recommendations } = useApp();
  const top = gapData.gapList[0];
  const behind = gapData.gapList.filter((g) => g.gap > 0).length;
  const course = recommendations.find((c) => c.skill === top.skill);

  return (
    <div className="dash">
      <section aria-labelledby="dash-make">
        <h1 id="dash-make" className="page-title">Make a test from a document</h1>
        <p className="page-intro">Upload a manual or circular and get up to 100 questions from it.</p>
        <QuestionGenerator />
      </section>

      <div className="dash-split">
        <section className="panel" aria-labelledby="dash-skills">
          <h2 id="dash-skills">
            {behind ? `${behind} of ${gapData.gapList.length} skills are below target` : 'Every skill meets its target'}
          </h2>
          <p className="panel-sub">Levels from 0 to 100. The red mark is the target for a {currentUser.role}.</p>
          <SkillRails items={gapData.gapList} />
          {top.gap > 0 && (
            <div className="dash-next">
              <p><strong>{top.skill}</strong> has the largest gap, {top.gap} points.{course && <> A matching course is <em>{course.title}</em>, {course.duration}.</>}</p>
              <Link href="/recommendations" className="btn-secondary">See courses</Link>
            </div>
          )}
        </section>

        <div className="dash-side">
          <section className="panel" aria-labelledby="dash-results">
            <h2 id="dash-results">Recent results</h2>
            {quizHistory.length ? (
              <table className="mini-table">
                <thead><tr><th scope="col">Test</th><th scope="col">Date</th><th scope="col">Score</th></tr></thead>
                <tbody>
                  {quizHistory.slice(0, 5).map((a) => (
                    <tr key={a.id}><td>{a.quizTitle}</td><td>{date(a.completedAt)}</td><td>{a.score} of {a.totalQuestions}</td></tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="panel-sub">Your scores appear here after your first test.</p>}
          </section>
          <section className="panel" aria-labelledby="dash-tests">
            <h2 id="dash-tests">Ready to take</h2>
            <ul className="test-list">
              {generatedQuizzes.slice(0, 4).map((q) => (
                <li key={q.id}><Link href={`/quiz/${q.id}`}>{q.title}</Link><span>{q.questionCount} questions</span></li>
              ))}
            </ul>
            <Link href="/quiz" className="text-link">All tests</Link>
          </section>
        </div>
      </div>
    </div>
  );
}
