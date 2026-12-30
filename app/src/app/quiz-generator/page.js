import QuestionGenerator from '@/components/QuestionGenerator';

export default function QuizGeneratorPage() {
  return (
    <>
      <h1 className="page-title">Make a test from a document</h1>
      <p className="page-intro">Upload a manual or circular and get up to 100 questions from it.</p>
      <QuestionGenerator />
    </>
  );
}
