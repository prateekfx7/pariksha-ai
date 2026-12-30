import { handler } from '@/lib/server/http';
import { query } from '@/lib/server/db';

// Averages for fewer officers than this could point to one person, so they are not sent.
const MIN_OFFICERS = 5;

export const GET = handler(async () => {
  const { rows } = await query(
    `SELECT p.department, s.skill_name, avg(s.score)::float AS level, count(DISTINCT p.user_id)::int AS officers
     FROM profiles p JOIN officer_skills s ON s.user_id = p.user_id
     WHERE p.account_type = 'officer' AND p.diagnostic_at IS NOT NULL
     GROUP BY p.department, s.skill_name ORDER BY p.department`);
  const all = [...Map.groupBy(rows, (r) => r.department)].map(([department, list]) => ({
    department,
    officers: Math.min(...list.map((r) => r.officers)),
    levels: Object.fromEntries(list.map((r) => [r.skill_name, Math.round(r.level)])),
  }));
  const shown = all.filter((d) => d.officers >= MIN_OFFICERS);
  return { minimum: MIN_OFFICERS, hidden: all.length - shown.length, departments: shown };
});
