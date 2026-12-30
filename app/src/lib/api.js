export async function api(path, { method, body, headers, signal } = {}) {
  let res;
  try {
    res = await fetch(path, {
      method: method || (body ? 'POST' : 'GET'),
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...headers },
      body: body && JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new Error('Could not reach the server. Check your connection and try again.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const error = new Error(data?.error || `The server returned an error (${res.status}).`);
    error.status = res.status;
    // These will fail the same way on every retry.
    error.fatal = [400, 401, 403, 429, 503].includes(res.status);
    throw error;
  }
  return data;
}
