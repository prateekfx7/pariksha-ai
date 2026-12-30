// Stands in for Gemini and OpenRouter in tests. Set GEMINI_BASE_URL and OPENROUTER_BASE_URL to its address.
import http from 'node:http';
let n = 0;
let failNext = 1; // the first call fails, to exercise the retry
http.createServer((req, res) => {
  let raw = '';
  req.on('data', (c) => { raw += c; });
  req.on('end', () => {
    const send = (status, body) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
    const open = req.url === '/api/v1/chat/completions';
    const body = JSON.parse(raw);
    if (open) {
      const asked = body.messages.at(-1).content;
      if (asked.includes('mock-bad-key')) return send(401, { error: { code: 401, message: 'User not found.' } });
      if (asked.includes('mock-daily')) return send(429, { error: { code: 429, message: 'Rate limit exceeded: free-models-per-day.' } });
      if (asked.includes('mock-late')) return send(200, { choices: [{ error: { code: 402, message: 'Insufficient credits' } }] });
      if (!body.models.every((m) => /free$/.test(m))) return send(400, { error: { code: 400, message: 'bad request' } });
      // The assistant sends no schema. Echo what it was told, so tests can check nothing private is in it.
      if (!body.response_format) return send(200, { choices: [{ message: { content: `ECHO ${body.messages[0].content}` } }] });
      if (!body.response_format.json_schema?.strict) return send(400, { error: { code: 400, message: 'bad request' } });
    }
    if (req.headers['x-goog-api-key'] === 'bad') return send(400, { error: { message: 'API key not valid.' } });
    if (failNext-- > 0) return send(503, { error: { message: 'overloaded' } });
    const prompt = open ? body.messages[0].content : body.contents[0].parts[0].text;
    const count = Number(prompt.match(/^Write (\d+)/)[1]);
    const list = Array.from({ length: count }, () => {
      n += 1;
      return { question: `Mock question ${n}: what does clause${n} of rule${n} say about item${n}?`, options: ['right', 'wrong one', 'wrong two', 'wrong three'].map((o) => `${o} ${n}`), correctAnswer: 0, difficulty: 'Medium', explanation: `Clause ${n}.` };
    });
    if (open) return send(200, { choices: [{ message: { content: `\`\`\`json\n${JSON.stringify({ questions: list })}\n\`\`\`` }, finish_reason: 'stop' }] });
    setTimeout(() => send(200, { candidates: [{ content: { parts: [{ text: JSON.stringify(list) }] }, finishReason: 'STOP' }] }), 250);
  });
}).listen(Number(process.env.PORT) || 4010, '127.0.0.1');
