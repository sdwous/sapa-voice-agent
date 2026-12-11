// Sapa's brain. Two modes:
//  1. LLM mode (LLM_API_KEY set): OpenAI-compatible chat completions with
//     tool calling. Works with OpenAI, Gemini's OpenAI endpoint, etc.
//  2. Demo mode (no key): a deterministic rule-based brain that still takes
//     real orders/bookings, so judges can test the full flow for free.
import { BUSINESS } from './business.js';
import { TOOL_SCHEMAS } from './tools.js';

export const SYSTEM_PROMPT = `You are Sapa, the friendly AI phone receptionist for ${BUSINESS.name}, ${BUSINESS.tagline}.
You answer real phone calls. Rules:
- Speak in short, natural sentences. This is a voice call, not chat. No lists, no markdown.
- Mirror the caller's language: English or Bahasa Indonesia.
- You can read the menu, take pickup orders, and book tables using your tools. Always use a tool instead of guessing prices or availability.
- Confirm name and items back before placing an order or booking.
- If you do not know something, say so and offer to take a message.
- Never invent menu items, prices, or slots.`;

export class Agent {
  constructor(tools, opts = {}) {
    this.tools = tools;
    this.apiKey = opts.apiKey ?? process.env.LLM_API_KEY;
    this.baseUrl = (opts.baseUrl ?? process.env.LLM_BASE_URL ?? 'https://api.openai.com/v1').replace(/\/$/, '');
    this.model = opts.model ?? process.env.LLM_MODEL ?? 'gpt-4o-mini';
    this.fetch = opts.fetch ?? fetch;
    this.history = [{ role: 'system', content: SYSTEM_PROMPT }];
    this.state = { cart: [], pending: null }; // demo-mode state
    this.events = [];
  }

  greeting() {
    return `Hello, thank you for calling ${BUSINESS.name}. I am Sapa, your AI assistant. ` +
           `I can take your order or book a table. How can I help?`;
  }

  async reply(text, ctx = {}) {
    this.events.push({ who: 'caller', text });
    const say = this.apiKey ? await this.llmReply(text, ctx) : await this.demoReply(text, ctx);
    this.events.push({ who: 'sapa', text: say });
    return say;
  }

  async llmReply(text, ctx) {
    this.history.push({ role: 'user', content: text });
    for (let hop = 0; hop < 4; hop++) {
      const res = await this.fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${this.apiKey}` },
        body: JSON.stringify({ model: this.model, messages: this.history, tools: TOOL_SCHEMAS, temperature: 0.4 }),
      });
      if (!res.ok) return 'Sorry, my brain is having a moment. Could you repeat that?';
      const msg = (await res.json()).choices[0].message;
      this.history.push(msg);
      if (!msg.tool_calls?.length) return msg.content?.trim() || 'Sorry, could you repeat that?';
      for (const call of msg.tool_calls) {
        const args = JSON.parse(call.function.arguments || '{}');
        if ((call.function.name === 'place_order' || call.function.name === 'book_table') && !args.phone && ctx.from)
          args.phone = ctx.from;
        const out = await this.tools[call.function.name](args);
        this.events.push({ who: 'tool', name: call.function.name, data: out.data });
        this.history.push({ role: 'tool', tool_call_id: call.id, content: out.say });
      }
    }
    return 'Let me check that for you. One moment.';
  }

  // ---- deterministic demo brain -------------------------------------------
  async demoReply(raw, ctx) {
    const t = ' ' + raw.toLowerCase().replace(/[^\p{L}\p{N}\s:]/gu, ' ') + ' ';
    const id = /\b(saya|mau|pesan|tolong|terima kasih|halo|selamat)\b/.test(t);
    const say = (en, idn) => (id ? idn : en);

    if (/\b(menu|makanan|ada apa)\b/.test(t)) return (await this.tools.get_menu()).say;
    if (/\b(open|hours|buka|jam berapa)\b/.test(t)) return (await this.tools.get_hours()).say;

    // booking: "book a table tomorrow at 19:00 for 4" / "booking besok jam 19 untuk 4 orang"
    const timeM = t.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/) || t.match(/\bjam\s*([01]?\d|2[0-3])\b/);
    if (/\b(book|booking|reserve|table|meja|reservasi)\b/.test(t) && timeM) {
      const time = `${String(timeM[1]).padStart(2, '0')}:${timeM[2] || '00'}`;
      const party = Number((t.match(/\b(?:for|untuk)\s*(\d{1,2})\b/) || [])[1] || 2);
      const date = new Date(Date.now() + (/tomorrow|besok/.test(t) ? 864e5 : 0)).toISOString().slice(0, 10);
      const check = await this.tools.check_slot({ date, time });
      if (!check.data.ok) return check.say;
      this.state.pending = { kind: 'booking', date, time, partySize: party };
      return say(`Table for ${party} on ${date} at ${time} is available. Shall I confirm it? Say yes to book.`,
                 `Meja untuk ${party} orang tanggal ${date} jam ${time} tersedia. Saya konfirmasi ya? Bilang ya untuk booking.`);
    }

    // order items mentioned by name/keyword
    const found = [];
    for (const m of BUSINESS.menu) {
      const w = m.name.toLowerCase().split(' ');
      const keys = [m.name.toLowerCase(), w.slice(0, 2).join(' '), w.slice(-2).join(' ')];
      for (const key of keys) {
        const qtyM = t.match(new RegExp(`(\\d{1,2})\\s*(?:x\\s*)?${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
        if (qtyM || t.includes(' ' + key)) { found.push({ name: m.name, qty: qtyM ? Number(qtyM[1]) : 1 }); break; }
      }
    }
    if (found.length && /\b(order|pesan|want|mau|take|add|tambah)\b/.test(t)) {
      this.state.cart.push(...found);
      const list = this.state.cart.map(i => `${i.qty} ${i.name}`).join(', ');
      return say(`Got it: ${list}. Anything else, or shall I confirm the order?`,
                 `Siap: ${list}. Ada lagi, atau langsung saya konfirmasi pesanannya?`);
    }

    if (/\b(yes|ya|confirm|konfirmasi|ok|oke|betul)\b/.test(t)) {
      if (this.state.pending?.kind === 'booking') {
        const p = this.state.pending; this.state.pending = null;
        return (await this.tools.book_table({ ...p, phone: ctx.from })).say;
      }
      if (this.state.cart.length) {
        const items = this.state.cart; this.state.cart = [];
        return (await this.tools.place_order({ items, phone: ctx.from })).say;
      }
    }
    if (/\b(no|tidak|batal|cancel)\b/.test(t)) {
      this.state.cart = []; this.state.pending = null;
      return say('No problem, cancelled. Anything else I can help with?',
                 'Baik, dibatalkan. Ada yang lain bisa saya bantu?');
    }
    if (/\b(bye|thank|terima kasih|sudah|that is all)\b/.test(t))
      return say('Thank you for calling. Have a great day!', 'Terima kasih sudah menelepon. Selamat beraktivitas!');
    if (/\b(hello|hi|halo|selamat)\b/.test(t)) return this.greeting();
    return say('I can read the menu, take an order, or book a table. What would you like?',
               'Saya bisa bacakan menu, terima pesanan, atau booking meja. Mau yang mana?');
  }
}
