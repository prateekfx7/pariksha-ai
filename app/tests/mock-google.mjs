// Stands in for Google during tests. Run: node tests/mock-google.mjs
import { createServer } from 'node:http';
import { createHash, randomUUID } from 'node:crypto';

const codes = new Map();
createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/auth') {
    const p = Object.fromEntries(url.searchParams);
    const code = randomUUID();
    codes.set(code, p);
    const back = new URL(p.redirect_uri);
    back.search = new URLSearchParams({ code, state: p.state });
    res.writeHead(302, { location: back.toString() }).end();
    return;
  }
  let body = '';
  for await (const chunk of req) body += chunk;
  const form = Object.fromEntries(new URLSearchParams(body));
  const p = codes.get(form.code);
  codes.delete(form.code);
  const pkce = createHash('sha256').update(form.code_verifier || '').digest('base64url');
  if (!p || pkce !== p.code_challenge || form.redirect_uri !== p.redirect_uri || !form.client_secret) {
    res.writeHead(400).end('{}');
    return;
  }
  const user = p.mock_user || 'officer';
  const claims = {
    iss: 'https://accounts.google.com', aud: form.client_id, sub: user, email: `${user}@example.test`, name: 'Test Officer',
    email_verified: !user.startsWith('unverified'), nonce: user.startsWith('badnonce') ? 'x' : p.nonce, exp: Math.floor(Date.now() / 1000) + 600,
  };
  const part = (v) => Buffer.from(JSON.stringify(v)).toString('base64url');
  res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ id_token: `${part({ alg: 'none' })}.${part(claims)}.` }));
}).listen(4600, () => console.log('Mock Google on 4600'));
