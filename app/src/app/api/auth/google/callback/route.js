import { cookies } from 'next/headers';
import { accountType, createSession } from '@/lib/server/auth';
import { transaction } from '@/lib/server/db';
import { appUrl, finishGoogle } from '@/lib/server/google';

export const dynamic = 'force-dynamic';

// Returns { id, type }. The type is fixed when the account is created.
async function findOrCreateUser({ sub, email, name }, type) {
  return transaction(async (db) => {
    // One sign-in at a time per email, so two tabs cannot create the account twice.
    await db.query('SELECT pg_advisory_xact_lock(hashtext($1))', [email]);
    const known = await db.query('SELECT u.id, p.account_type AS type FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.google_sub = $1', [sub]);
    if (known.rows[0]) return known.rows[0];

    // Emails typed at sign-up were never verified. Google has verified this one, so its owner takes
    // the account and any earlier password and sessions stop working.
    const linked = await db.query(
      'UPDATE users SET google_sub = $2, password_hash = NULL WHERE lower(email) = $1 AND google_sub IS NULL RETURNING id', [email, sub]);
    if (linked.rows[0]) {
      await db.query('DELETE FROM sessions WHERE user_id = $1', [linked.rows[0].id]);
      const { rows } = await db.query('SELECT user_id AS id, account_type AS type FROM profiles WHERE user_id = $1', [linked.rows[0].id]);
      return rows[0];
    }
    const { rows } = await db.query('INSERT INTO users (email, google_sub) VALUES ($1, $2) RETURNING id', [email, sub]);
    await db.query('INSERT INTO profiles (user_id, name, account_type) VALUES ($1, $2, $3)', [rows[0].id, name, type]);
    return { id: rows[0].id, type };
  });
}

export async function GET(request) {
  const back = (code) => Response.redirect(`${appUrl(request)}/login?error=${code}`);
  const params = new URL(request.url).searchParams;
  const jar = await cookies();
  let flow = null;
  try { flow = JSON.parse(jar.get('pariksha_oauth')?.value); } catch { /* handled below */ }
  jar.set('pariksha_oauth', '', { path: '/api/auth/google', maxAge: 0 });

  if (params.get('error')) return back('google_cancelled');
  if (!flow?.state || params.get('state') !== flow.state || !params.get('code')) return back('google_expired');
  try {
    const person = await finishGoogle(request, params.get('code'), flow);
    const type = accountType(flow.type);
    const user = await findOrCreateUser(person, type);
    if (user.type !== type) return back(`use_${user.type}`);
    await createSession(user.id);
  } catch (err) {
    console.error('Google sign-in failed:', err.message);
    return back('google_failed');
  }
  return Response.redirect(`${appUrl(request)}/dashboard`);
}
