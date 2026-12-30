import { handler, HttpError, requireType } from '@/lib/server/http';
import { loadState } from '@/lib/server/state';
import { buildCertificate } from '@/lib/server/certificatePdf';
import { calculateGaps } from '@/data/skills';

export const GET = handler(async (_request, userId) => {
  await requireType(userId, 'officer');
  const { user, skills, measured } = await loadState(userId);
  const { list } = calculateGaps(skills, user.role);
  if (list.some((g) => g.gap)) throw new HttpError(403, 'The certificate opens when you meet all six targets for your role.');
  const pdf = await buildCertificate({ name: user.name, role: user.role, parikshaId: user.parikshaId, levels: list, date: new Date(Math.max(...Object.values(measured).map((d) => new Date(d)))) });
  return new Response(pdf, { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="pariksha-certificate.pdf"', 'Cache-Control': 'private, no-store' } });
});
