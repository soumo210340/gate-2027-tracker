const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

function env() {
  try {
    return Object.fromEntries(fs.readFileSync(path.join(root, '.env.local'), 'utf8')
      .replace(/^\uFEFF/, '').split(/\r?\n/).map(line => line.trim())
      .filter(line => line && !line.startsWith('#') && line.includes('='))
      .map(line => {
        const i = line.indexOf('=');
        return [line.slice(0, i).trim(), line.slice(i + 1).trim().replace(/^['"]|['"]$/g, '')];
      }));
  } catch { return {}; }
}

const send = (res, status, payload) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(payload));
};

async function handleAI(req, res) {
  let body = '';
  req.on('data', chunk => {
    body += chunk;
    if (body.length > 30000) req.destroy();
  });
  req.on('end', async () => {
    try {
      const { prompt, context = '', history = [] } = JSON.parse(body);
      if (typeof prompt !== 'string' || !prompt.trim()) return send(res, 400, { error: 'Tell me what is going on first.' });
      const key = env().GEMINI_API_KEY;
      if (!key) return send(res, 503, { error: 'Add GEMINI_API_KEY to .env.local and restart the tracker.' });

      const contents = [];
      if (context) contents.push(
        { role: 'user', parts: [{ text: 'Study context for this session: ' + context }] },
        { role: 'model', parts: [{ text: 'Got it. I will use this syllabus context when helping.' }] }
      );
      for (const message of history.slice(-12)) {
        if ((message.role === 'user' || message.role === 'model') && typeof message.text === 'string') {
          contents.push({ role: message.role, parts: [{ text: message.text.slice(0, 4000) }] });
        }
      }
      contents.push({ role: 'user', parts: [{ text: prompt.slice(0, 4000) }] });

      const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: 'You are a warm, practical GATE CS study companion for an adult with ADHD. Be nonjudgmental and motivating without pressure, shame, streaks, or exaggerated praise. First acknowledge what the user says briefly. Help them decide what they can do in their real situation by asking about time, energy, distractions, or blockers when relevant. Offer one doable next action (ideally 2–15 minutes) and a tiny optional follow-up, not a long plan. Ask one gentle question so the conversation continues. If they feel overwhelmed, reduce the task further. Adapt to their answers and remember this conversation context. For academic questions, explain accurately at undergraduate CS level; generated questions are not official PYQs. Do not diagnose or provide medical treatment advice.' }] },
          contents,
          generationConfig: { temperature: 0.55, maxOutputTokens: 600 }
        })
      });
      const data = await response.json();
      if (!response.ok) return send(res, response.status, { error: data.error?.message || 'Gemini request failed.' });
      const answer = (data.candidates || []).flatMap(candidate => candidate.content?.parts || []).map(part => part.text || '').join('\n').trim();
      return send(res, 200, { answer: answer || 'I could not form a reply. Try asking another way.' });
    } catch {
      return send(res, 500, { error: 'Could not reach Gemini. Check the connection and try again.' });
    }
  });
}

function handler(req, res) {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (url.pathname === '/api/ai') {
    if (req.headers.origin === 'http://127.0.0.1:4173') {
      res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
      res.setHeader('Vary', 'Origin');
    }
    if (req.method === 'OPTIONS') {
      res.writeHead(204, { 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' });
      return res.end();
    }
    if (req.method === 'POST') return handleAI(req, res);
  }
  if (url.pathname === '/api/status') return send(res, 200, { configured: !!env().GEMINI_API_KEY });
  const requestedPath = decodeURIComponent(url.pathname);
  const file = requestedPath === '/' ? path.join(root, 'index.html') : path.resolve(root, '.' + requestedPath);
  if (path.basename(file).startsWith('.')) { res.writeHead(404); return res.end('Not found'); }
  if (!file.startsWith(root + path.sep) && file !== root) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (error, data) => {
    if (error) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}

const server = http.createServer(handler);
const ports = [4173, 4174, 4175];
function listenAt(index) {
  server.once('error', error => {
    if (error.code === 'EADDRINUSE' && ports[index + 1]) return listenAt(index + 1);
    throw error;
  });
  server.listen(ports[index], '127.0.0.1');
}
listenAt(0);
