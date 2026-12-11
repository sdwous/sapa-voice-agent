// Sapa server: Twilio Conversation Relay over WebSocket + tiny HTTP API.
// Twilio does speech-to-text, text-to-speech and turn-taking; we return text.
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { Agent } from './agent.js';
import { makeTools } from './tools.js';
import { Store } from './store.js';
import { BUSINESS } from './business.js';

const PORT = process.env.PORT || 8080;
const store = new Store();

// Optional SMS confirmations via Twilio REST (only if credentials exist).
async function sms(to, body) {
  const { TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: token, TWILIO_NUMBER: from } = process.env;
  if (!sid || !token || !from || !to) return;
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: { authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'),
               'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ To: to, From: from, Body: body }),
  });
  if (!res.ok) console.error('SMS failed', res.status, await res.text());
}
const tools = makeTools(store, sms);

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const json = (code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj, null, 2)); };

  if (url.pathname === '/health') return json(200, { ok: true, business: BUSINESS.name, llm: !!process.env.LLM_API_KEY });
  if (url.pathname === '/orders') return json(200, { orders: store.data.orders, bookings: store.data.bookings });

  // Twilio voice webhook -> hand the call to Conversation Relay.
  if (url.pathname === '/voice') {
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const greeting = new Agent(tools).greeting();
    res.writeHead(200, { 'content-type': 'text/xml' });
    return res.end(`<?xml version="1.0" encoding="UTF-8"?>
<Response><Connect><ConversationRelay url="wss://${host}/relay" welcomeGreeting="${esc(greeting)}" /></Connect></Response>`);
  }

  // Judge trigger: POST /call-me {"to":"+1..."} -> Sapa calls you.
  if (url.pathname === '/call-me' && req.method === 'POST') {
    const { TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: token, TWILIO_NUMBER: from, PUBLIC_URL } = process.env;
    if (!sid || !token || !from) return json(503, { error: 'Twilio credentials not configured yet' });
    let body = ''; for await (const c of req) body += c;
    const to = JSON.parse(body || '{}').to;
    if (!/^\+\d{7,15}$/.test(to || '')) return json(400, { error: 'to must be E.164, e.g. +14155550123' });
    const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Calls.json`, {
      method: 'POST',
      headers: { authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'),
                 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ To: to, From: from, Url: `${PUBLIC_URL}/voice` }),
    });
    const data = await r.json();
    return json(r.ok ? 200 : 502, r.ok ? { calling: to, sid: data.sid } : { error: data.message });
  }

  if (url.pathname === '/') {
    res.writeHead(200, { 'content-type': 'text/html' });
    return res.end(`<!doctype html><title>Sapa — AI phone receptionist</title>
<h1>Sapa answers the phone for ${BUSINESS.name}</h1>
<p>Call the Twilio number, or trigger an outbound call:</p>
<input id="to" placeholder="+14155550123"><button onclick="fetch('/call-me',{method:'POST',body:JSON.stringify({to:document.getElementById('to').value})}).then(r=>r.json()).then(j=>alert(JSON.stringify(j)))">Call me</button>
<p><a href="/orders">Live orders &amp; bookings</a> · <a href="/health">health</a></p>`);
  }
  json(404, { error: 'not found' });
});

const wss = new WebSocketServer({ server, path: '/relay' });
wss.on('connection', ws => {
  const agent = new Agent(tools);
  let from = null, startedAt = new Date().toISOString();
  const speak = text => ws.send(JSON.stringify({ type: 'text', token: text, last: true }));

  ws.on('message', async raw => {
    let msg; try { msg = JSON.parse(raw); } catch { return; }
    if (msg.type === 'setup') { from = msg.from || null; console.log('call setup', msg.callSid, 'from', from); }
    else if (msg.type === 'prompt' && msg.voicePrompt) {
      console.log('caller:', msg.voicePrompt);
      const say = await agent.reply(msg.voicePrompt, { from });
      console.log('sapa:', say);
      speak(say);
    }
    // 'interrupt' / 'dtmf' / 'error': nothing required; Relay handles barge-in.
  });
  ws.on('close', () => store.addCall({ from, startedAt, endedAt: new Date().toISOString(), events: agent.events }));
});

server.listen(PORT, () => console.log(`Sapa listening on :${PORT} (LLM ${process.env.LLM_API_KEY ? 'on' : 'demo mode'})`));
