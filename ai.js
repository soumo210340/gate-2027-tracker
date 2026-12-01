function ai() {
  return `<div class="page-title"><div><div class="eyebrow">GEMINI STUDY COMPANION</div><h1>Talk it through</h1><p>Tell me what your day looks like. We’ll choose one manageable next step together.</p></div><span class="pill">Gemini 3.5 Flash-Lite</span></div><div class="banner">Messages are sent to Google Gemini when you send them. This conversation stays in this browser; your API key stays in the local server configuration.</div><div class="card"><div id="chatLog" style="min-height:220px;max-height:46vh;overflow:auto;display:grid;gap:10px;margin-bottom:14px"></div><div class="actions">${['I have 10 minutes and low energy','I’m not sure what to study next','I feel overwhelmed by the syllabus'].map((x,i)=>`<button class="btn" data-chat-starter="${i}">${x}</button>`).join('')}</div><form id="chatForm" style="display:flex;gap:9px;margin-top:12px"><textarea id="chatInput" rows="2" placeholder="What’s going on for you right now?" style="flex:1;resize:vertical"></textarea><button id="chatSend" class="btn primary">Send</button></form></div><p class="tiny">Supportive study help, not ADHD diagnosis or treatment. Verify academic answers with trusted course materials.</p>`;
}

const starters = [
  'I have 10 minutes and low energy. Help me choose a tiny study action.',
  'I’m not sure what to study next. Help me decide based on my situation.',
  'I feel overwhelmed by the syllabus. Help me make the next step smaller.'
];
const chatKey = 'steady-gate-chat-v1';

function getChat() {
  try { return JSON.parse(localStorage.getItem(chatKey)) || []; } catch { return []; }
}

function drawChat() {
  const log = document.querySelector('#chatLog');
  if (!log) return;
  const messages = getChat();
  log.innerHTML = messages.length
    ? messages.map(message => `<div class="task"><div><b>${message.role === 'user' ? 'You' : 'Study companion'}</b><p>${esc(message.text)}</p></div></div>`).join('')
    : '<div class="focus-banner">Hi. What are your time and energy like right now? We’ll find one manageable next step.</div>';
  log.scrollTop = log.scrollHeight;
}

document.addEventListener('click', event => {
  if (event.target.closest('[data-page="ai"]')) setTimeout(drawChat, 30);
  if (event.target.matches('[data-chat-starter]')) {
    document.querySelector('#chatInput').value = starters[+event.target.dataset.chatStarter];
    document.querySelector('#chatInput').focus();
  }
});

async function chatEndpoint() {
  if (location.port !== '4173') return '/api/ai';
  try {
    const status = await fetch('/api/status');
    if (status.ok) return '/api/ai';
  } catch { /* A separate local API server may be serving port 4173. */ }
  return 'http://127.0.0.1:4175/api/ai';
}

document.addEventListener('submit', async event => {
  if (event.target.id !== 'chatForm') return;
  event.preventDefault();
  const input = document.querySelector('#chatInput');
  const button = document.querySelector('#chatSend');
  const prompt = input.value.trim();
  if (!prompt) return;

  const history = getChat();
  history.push({ role: 'user', text: prompt });
  localStorage.setItem(chatKey, JSON.stringify(history.slice(-30)));
  input.value = '';
  drawChat();
  button.disabled = true;
  button.textContent = 'Thinking…';
  try {
    const day = dayNow();
    const topic = D.topics.find(item => item.id === day.topicId);
    const context = topic ? `${topic.subject} · ${topic.name}: ${topic.detail}; mission: ${day.title}` : '';
    const endpoint = await chatEndpoint();
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, context, history: history.slice(0, -1) })
    });
    const result = await response.json();
    if (!response.ok) throw Error(result.error || 'Could not get a reply');
    history.push({ role: 'model', text: result.answer });
  } catch (error) {
    history.push({ role: 'model', text: 'I couldn’t connect just now: ' + error.message });
  } finally {
    localStorage.setItem(chatKey, JSON.stringify(history.slice(-30)));
    button.disabled = false;
    button.textContent = 'Send';
    drawChat();
  }
});
