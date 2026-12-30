'use client';
import { use, useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import CountUp from '@/components/CountUp';
import Exam from '@/components/Exam';
import PdfLinks from '@/components/PdfLinks';
import Review from '@/components/Review';
import TrainerTest from '@/components/TrainerTest';
import { formatDate } from '@/lib/tests';

export default function QuizPage({ params }) {
  const { id } = use(params);
  const { quizzes, attempts, user, submitAttempt } = useApp();
  const [done, setDone] = useState(null);
  const [started, setStarted] = useState(false);
  const quiz = quizzes.find((q) => q.id === id);

  if (!quiz) {
    return (
      <section className="card start">
        <h1>This test is not in your account</h1>
        <p>It may belong to another Pariksha ID.</p>
        <Link href="/quiz" className="btn btn-dark">See your tests</Link>
      </section>
    );
  }
  if (user.accountType === 'trainer') return <TrainerTest quiz={quiz} />;
  if (!done && quiz.done) {
    const past = attempts.find((a) => a.quizId === quiz.id);
    return (
      <section className="card start">
        <h1>{past ? `You scored ${past.scorePercent}%` : 'You have taken this test'}</h1>
        <p>{quiz.title}, from {quiz.trainer}{past ? `, on ${formatDate(past.completedAt)}` : ''}. A trainer&apos;s test can be taken once.</p>
        <PdfLinks id={quiz.id} />
      </section>
    );
  }
  if (!done && quiz.assigned && !started) {
    return (
      <section className="card start">
        <h1>{quiz.title}</h1>
        <p>{quiz.questionCount} questions from {quiz.trainer}. You have {Math.round(quiz.questionCount * 1.5)} minutes and can take it once. Answers appear at the end.</p>
        <p className="muted">{quiz.trainer} will see your name, department, Pariksha ID and score.</p>
        <button type="button" className="btn btn-dark" onClick={() => setStarted(true)}>Start the test</button>
      </section>
    );
  }
  if (!done) {
    return (
      <Exam
        title={quiz.title} questions={quiz.questions} minutes={quiz.questions.length * 1.5} storageKey={`pariksha_test_${user.id}_${quiz.id}`} reveal={!quiz.assigned}
        onFinish={async (answers, seconds) => setDone({ answers, ...(await submitAttempt(quiz, answers, seconds)) })}
      />
    );
  }
  const { attempt, previousLevel, level, answers } = done;
  return (
    <>
      <div className="card result">
        <p className="muted">{quiz.title}</p>
        <h1><CountUp value={`${attempt.scorePercent}%`} /></h1>
        <p>{attempt.score} of {attempt.totalQuestions} correct. {done.practice
          ? `These are questions you got wrong before. Practice does not change your ${quiz.skill} level. A new test does.`
          : `Your ${quiz.skill} level ${level === previousLevel ? `stays at ${level}` : `went ${level > previousLevel ? 'up' : 'down'} from ${previousLevel} to ${level}`}. Longer tests change it more.`}</p>
        <div className="actions"><Link href="/dashboard" className="btn btn-dark">Go to home</Link><Link href="/analytics" className="btn btn-light">See analytics</Link><PdfLinks id={quiz.id} /></div>
      </div>
      <Review questions={quiz.questions} answers={answers} />
    </>
  );
}
