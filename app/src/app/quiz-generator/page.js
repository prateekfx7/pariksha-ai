import QuestionGenerator from '@/components/QuestionGenerator';

export default function QuizGeneratorPage() {
  return (
    <>
      <h1 className="hello">Make a test</h1>
      <p className="lead">Get up to 100 questions in one go from a PDF or a research paper link. Check them, then save the test or download it as a PDF.</p>
      <QuestionGenerator />
    </>
  );
}
