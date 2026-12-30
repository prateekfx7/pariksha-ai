// Stands in for Gemini in tests. Set GEMINI_BASE_URL to its address.
import http from 'node:http';
let n = 0;
let failNext = 1; // the first call fails, to exercise the retry
http.createServer((req, res) => {
  let raw = '';
  req.on('data', (c) => { raw += c; });
  req.on('end', () => {
    const send = (status, body) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
    if (req.headers['x-goog-api-key'] === 'bad') return send(400, { error: { message: 'API key not valid.' } });
    if (failNext-- > 0) return send(503, { error: { message: 'overloaded' } });
    const prompt = JSON.parse(raw).contents[0].parts[0].text;
    const count = Number(prompt.match(/^Write (\d+)/)[1]);
    const list = Array.from({ length: count }, () => {
      n += 1;
      return { question: `Mock question ${n}: what does clause${n} of rule${n} say about item${n}?`, options: ['right', 'wrong one', 'wrong two', 'wrong three'].map((o) => `${o} ${n}`), correctAnswer: 0, difficulty: 'Medium', explanation: `Clause ${n}.` };
    });
    setTimeout(() => send(200, { candidates: [{ content: { parts: [{ text: JSON.stringify(list) }] }, finishReason: 'STOP' }] }), 250);
  });
}).listen(Number(process.env.PORT) || 4010, '127.0.0.1');
