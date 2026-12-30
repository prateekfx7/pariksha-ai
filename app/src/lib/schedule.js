// Dates that matter to this person, taken from real records only. Days are plain YYYY-MM-DD strings.
export const toDay = (value) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = new Date(value);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const utc = (day) => Date.parse(`${day}T00:00:00Z`);
export const addDays = (day, n) => new Date(utc(day) + n * 86400000).toISOString().slice(0, 10);
export const daysBetween = (from, to) => Math.round((utc(to) - utc(from)) / 86400000);

const RETEST_DAYS = 90; // the same limit the analytics page uses for "Up to date"
const REOPEN_DAYS = 30;

const item = (today, { from, on, ...rest }) => ({
  ...rest, on,
  left: daysBetween(today, on),
  passed: Math.min(1, Math.max(0, daysBetween(from, today) / Math.max(1, daysBetween(from, on)))),
});

export function officerSchedule({ quizzes, measured, diagnosticAt }, today) {
  const list = quizzes.filter((q) => q.assigned && !q.done && q.dueOn)
    .map((q) => item(today, { id: q.id, title: q.title, tag: 'Trainer test', href: `/quiz/${q.id}`, from: toDay(q.addedAt), on: q.dueOn }));

  // Skills measured on the same day go stale on the same day, so they share one entry.
  const byDay = new Map();
  for (const [skill, at] of Object.entries(measured)) byDay.set(toDay(at), [...(byDay.get(toDay(at)) || []), skill]);
  for (const [day, skills] of byDay) {
    list.push(item(today, { id: `retest-${day}`, title: skills.length === 1 ? skills[0] : `${skills.length} skills`, tag: 'Test again by', href: '/quiz-generator', from: day, on: addDays(day, RETEST_DAYS) }));
  }
  if (diagnosticAt) {
    const day = toDay(diagnosticAt);
    list.push(item(today, { id: 'diagnostic', title: 'Competency test', tag: 'Opens again', href: '/diagnostic', from: day, on: addDays(day, REOPEN_DAYS) }));
  }
  return list.sort((a, b) => a.left - b.left);
}

export const trainerSchedule = ({ quizzes }, today) => quizzes.filter((q) => q.shareCode && q.dueOn)
  .map((q) => item(today, { id: q.id, title: q.title, tag: 'Due date', href: `/quiz/${q.id}`, from: toDay(q.createdAt), on: q.dueOn }))
  .sort((a, b) => a.left - b.left);

export const leftLabel = (left) => (left > 1 ? `${left} days left` : left === 1 ? 'Tomorrow' : left === 0 ? 'Today' : `${-left} ${left === -1 ? 'day' : 'days'} ago`);

// Monday first. Days outside the month are null.
export function monthGrid(year, month) {
  const lead = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, i) => (i < lead || i >= lead + days ? null
    : `${year}-${String(month + 1).padStart(2, '0')}-${String(i - lead + 1).padStart(2, '0')}`));
}
