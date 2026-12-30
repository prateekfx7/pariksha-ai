import { createHash, randomBytes } from 'node:crypto';
import { HttpError } from './http';

// The two URLs can be pointed at a test server. Leave them unset in real use.
const AUTH_URL = () => process.env.GOOGLE_AUTH_URL || 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = () => process.env.GOOGLE_TOKEN_URL || 'https://oauth2.googleapis.com/token';
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];

export const isGoogleConfigured = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
export const appUrl = (request) => (process.env.APP_URL || new URL(request.url).origin).replace(/\/$/, '');
const redirectUri = (request) => `${appUrl(request)}/api/auth/google/callback`;
const token = () => randomBytes(32).toString('base64url');

export function startGoogle(request) {
  const flow = { state: token(), nonce: token(), verifier: token() };
  const url = new URL(AUTH_URL());
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri(request),
    response_type: 'code',
    scope: 'openid email profile',
    state: flow.state,
    nonce: flow.nonce,
    code_challenge: createHash('sha256').update(flow.verifier).digest('base64url'),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });
  return { url: url.toString(), flow };
}

export async function finishGoogle(request, code, flow) {
  const res = await fetch(TOKEN_URL(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri(request),
      grant_type: 'authorization_code',
      code_verifier: flow.verifier,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new HttpError(502, `Google refused the sign-in code (${res.status}).`);
  const { id_token: idToken } = await res.json();
  return readIdToken(idToken, flow.nonce);
}

// The token comes straight from Google over HTTPS, so OpenID Connect Core 3.1.3.7 lets TLS stand in
// for the signature check. Every claim is still checked.
export function readIdToken(idToken, nonce, now = Date.now()) {
  let claims;
  try { claims = JSON.parse(Buffer.from(idToken.split('.')[1], 'base64url').toString('utf8')); } catch { /* rejected below */ }
  const valid = claims
    && ISSUERS.includes(claims.iss)
    && claims.aud === process.env.GOOGLE_CLIENT_ID
    && claims.exp * 1000 > now
    && claims.nonce === nonce
    && claims.sub && claims.email && claims.email_verified === true;
  if (!valid) throw new HttpError(401, 'Google returned a sign-in that could not be verified.');
  return { sub: String(claims.sub), email: claims.email.toLowerCase(), name: (claims.name || claims.email.split('@')[0]).slice(0, 120) };
}
