import { handler, HttpError, readJson } from '@/lib/server/http';
import { query } from '@/lib/server/db';
import { courses } from '@/data/mockData';

export const POST = handler(async (request, userId) => {
  const { courseId } = await readJson(request);
  if (!courses.some((c) => c.id === courseId)) throw new HttpError(404, 'Course not found.');
  await query('INSERT INTO enrolled_courses (user_id, course_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [userId, courseId]);
  return { ok: true };
});
