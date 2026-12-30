import { handler, HttpError, readJson } from '@/lib/server/http';
import { query } from '@/lib/server/db';
import { courses } from '@/data/courses';

export const POST = handler(async (request, userId) => {
  const { courseId, saved = true } = await readJson(request);
  if (!courses.some((c) => c.id === courseId)) throw new HttpError(404, 'Course not found.');
  const { rows: [profile] } = await query('SELECT diagnostic_at FROM profiles WHERE user_id = $1', [userId]);
  if (!profile.diagnostic_at) throw new HttpError(403, 'Take the competency test first. Courses open after it.');
  await query(saved
    ? 'INSERT INTO enrolled_courses (user_id, course_id) VALUES ($1, $2) ON CONFLICT DO NOTHING'
    : 'DELETE FROM enrolled_courses WHERE user_id = $1 AND course_id = $2', [userId, courseId]);
  return { ok: true };
});
