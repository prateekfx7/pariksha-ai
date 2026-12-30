import { cookies } from 'next/headers';
import { accountType } from '@/lib/server/auth';
import { isDbConfigured } from '@/lib/server/db';
import { appUrl, isGoogleConfigured, startGoogle } from '@/lib/server/google';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  if (!isDbConfigured()) return Response.redirect(`${appUrl(request)}/login?error=database`);
  if (!isGoogleConfigured()) return Response.redirect(`${appUrl(request)}/login?error=google_setup`);
  const { url, flow } = startGoogle(request);
  // Lax lets the cookie return with Google's redirect.
  (await cookies()).set('pariksha_oauth', JSON.stringify({ ...flow, type: accountType(new URL(request.url).searchParams.get('as')) }), {
    httpOnly: true, sameSite: 'lax', secure: appUrl(request).startsWith('https:'), path: '/api/auth/google', maxAge: 600,
  });
  return Response.redirect(url);
}
