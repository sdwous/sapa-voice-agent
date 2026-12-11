# Sapa — AI phone receptionist for small businesses

**Sapa** (Indonesian for "to greet") answers the phone for a small business,
in English or Bahasa Indonesia, and does real work on the call: reads the
menu, takes pickup orders, books tables, and texts the caller an SMS
confirmation. Built for the **Twilio Voice AI Hackathon** (Track 1: The Voice
AI Agent).

Millions of small restaurants, clinics and shops in Indonesia still run on a
single ringing phone that nobody can answer during the lunch rush. Sapa is
the receptionist they cannot hire: always on, bilingual, and it writes every
order and booking down.

## How it works

```
Caller ──PSTN──▶ Twilio number ──▶ POST /voice (TwiML)
                                     │  <ConversationRelay>
                                     ▼
                              WebSocket /relay
                    Twilio: speech-to-text, text-to-speech, barge-in
                                     │  text prompts
                                     ▼
                        Agent brain (src/agent.js)
                     ┌───────────────┴───────────────┐
              LLM + tool calling              deterministic demo brain
              (OpenAI-compatible)             (zero keys, always works)
                     └───────────────┬───────────────┘
                              Tools (src/tools.js)
                  get_menu · get_hours · check_slot
                  place_order · book_table ──▶ SMS confirmation
                                     │
                              Store (JSON file)
                        orders · bookings · call summaries
```

Twilio Conversation Relay handles the hard telephony parts — streaming
speech recognition, natural text-to-speech, interruption/barge-in — and
exchanges plain text with our WebSocket server, so the agent logic stays
small, testable and provider-agnostic.

## Two brains, one agent

- **LLM mode** — set `LLM_API_KEY` (any OpenAI-compatible endpoint: OpenAI,
  Gemini, …). The model converses freely and calls tools for anything
  factual: prices, availability, orders, bookings. It can never invent a
  price, because prices only exist inside the tools.
- **Demo mode** — no key at all. A deterministic rule-based brain still
  completes the full order and booking flows in both languages, so anyone
  (including judges) can test Sapa end-to-end for free.

## Run it

```bash
npm install
npm test          # 5 tests: order flow, booking, double-booking guard, ID language, LLM tool loop
npm start         # listens on :8080
```

Expose it publicly (any host / tunnel), then in the Twilio console point
your number's voice webhook at `https://YOUR-HOST/voice`. Judges can also
use the built-in trigger page at `/` ("Call me") or `POST /call-me`
`{"to":"+1..."}` to have Sapa call them. Live orders and bookings are at
`/orders`; health at `/health`.

Configuration is via environment variables — see `.env.example`. The demo
business (menu, hours, slots) lives in `src/business.js`; swap that one
file to re-skin Sapa for a clinic, salon or repair shop.

## License

MIT — see [LICENSE](LICENSE).
