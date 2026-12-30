import { handler, HttpError, testId } from '@/lib/server/http';
import { query } from '@/lib/server/db';
import { findQuiz } from '@/lib/server/state';
import { buildTestPdf } from '@/lib/server/testPdf';

// ?answers=1 adds the answer key and explanations.
export const GET = handler(async (request, userId, { params }) => {
  const quiz = await findQuiz({ query }, userId, testId((await params).id));
  if (!quiz) throw new HttpError(404, 'Test not found.');
  if (quiz.assigned && !quiz.done) throw new HttpError(403, "Take this trainer's test first. The PDF opens after it.");
  const answers = new URL(request.url).searchParams.get('answers') === '1';
  const pdf = await buildTestPdf({ title: quiz.title, skill: quiz.skill, sourceName: quiz.source_name, questions: quiz.questions }, { answers });
  const name = quiz.title.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'test';
  return new Response(pdf, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${name}${answers ? '-with-answers' : ''}.pdf"`,
      'Cache-Control': 'private, no-store',
    },
  });
});
