import { handler } from '@/lib/server/http';
import { destroySession } from '@/lib/server/auth';

export const POST = handler(async () => {
  await destroySession();
  return { ok: true };
}, { auth: false });
