import { handler, HttpError, readJson } from '@/lib/server/http';
import { chat, sharedAi } from '@/lib/server/ai';
import { reserveQuota } from '@/lib/server/quota';
import { loadState } from '@/lib/server/state';
import { groupTests } from '@/lib/tests';
import { calculateGaps } from '@/data/skills';
import { courses } from '@/data/courses';

export const maxDuration = 90;

// Facts for the model. No name, email or Pariksha ID leaves the server.
function facts({ user, skills, quizzes, attempts, enrolled }) {
  if (user.accountType === 'trainer') {
    return `The user is a trainer. Their tests: ${quizzes.slice(0, 15).map((q) => `"${q.title}" (${q.skill}, ${q.questionCount} questions, ${q.shareCode ? 'shared' : 'not shared'})`).join('; ') || 'none yet'}.
What the app does for trainers: make up to 100 questions from a PDF or a paper link, download the test as a PDF, share it with a code, see each officer's score and the questions most got wrong.`;
  }
  const { list, readiness } = calculateGaps(skills, user.role);
  return `The user is a ${user.role}. Role readiness: ${readiness}%.
Skill levels out of 100: ${list.map((g) => `${g.skill} ${g.current} (target ${g.target})`).join('; ')}.
Latest tests: ${groupTests(attempts).slice(0, 5).map((t) => `${t.quizTitle} ${t.percent}%`).join('; ') || 'none'}.
Trainer tests still to take: ${quizzes.filter((q) => q.assigned && !q.done).map((q) => `${q.title}${q.dueOn ? `, due ${q.dueOn}` : ''}`).join('; ') || 'none'}.
iGOT Karmayogi courses for their gaps: ${list.filter((g) => g.gap).flatMap((g) => courses.filter((c) => c.skill === g.skill).slice(0, 3).map((c) => `${c.title} [${g.skill}]${enrolled.includes(c.id) ? ' (saved)' : ''}`)).join('; ') || 'none'}.
What the app does for officers: a competency test, practice tests from a PDF or a paper link, courses, analytics.`;
}

export const POST = handler(async (request, userId) => {
  const { messages } = await readJson(request, 50_000);
  const history = (Array.isArray(messages) ? messages : []).slice(-7).map((m) => ({
    role: m?.role === 'assistant' ? 'assistant' : 'user',
    content: String(m?.content || '').trim().slice(0, 1500),
  })).filter((m) => m.content);
  if (history.at(-1)?.role !== 'user') throw new HttpError(400, 'Type a question first.');
  const ai = sharedAi();
  if (!ai) throw new HttpError(503, 'The assistant needs an AI key, which this site does not have yet.');
  await reserveQuota(userId, 'chat', 1);

  const system = `You are the assistant inside Pariksha AI, a training app for officers in India's official statistics system.
Answer in at most 120 words of plain text. Use short sentences, no markdown, no headings. Put list items on separate lines starting with "- ".
Use only the facts below for anything about this user, their scores or courses. If a fact is missing, say so. Never invent a course, score, date or link.
You may explain statistics topics from general knowledge. Reply in the language of the question.

${facts(await loadState(userId))}`;
  return { reply: await chat(ai, [{ role: 'system', content: system }, ...history]) };
});
