# Devpost submission draft — Twilio Voice AI Hackathon

> Internal draft for twilio.devpost.com. Copy each field as-is.
> Fields marked ⏳ wait for a user-only step (see USER-STEPS.md).
> Deadline: 25 Jan 2027 17:00 PT / 26 Jan 2027 08:00 WIB.

## Project name
Sapa — AI phone receptionist for small businesses

## Tagline (one line)
Sapa answers the phone for small businesses in English and Bahasa
Indonesia, takes real orders and bookings, and texts the caller a
confirmation — built on Twilio Conversation Relay.

## Track
**Track 1: The Voice AI Agent**

## About the project (description field)

Millions of small restaurants, clinics and shops in Indonesia run on a
single ringing phone that nobody can answer during the lunch rush. Every
missed call is a missed order. Sapa — Indonesian for "to greet" — is the
receptionist they cannot hire.

Call Sapa and it greets you, mirrors your language (English or Bahasa
Indonesia), reads today's menu with prices, takes your pickup order, books
your table, checks slot availability so two callers never get the same
table, and sends you an SMS confirmation with your order number and total.
Every order, booking and call summary is written down where the owner can
see it.

### How we built it
Twilio Conversation Relay handles streaming speech-to-text, natural
text-to-speech and barge-in, and exchanges plain text with our WebSocket
server. The agent brain has two modes behind one interface: an
OpenAI-compatible LLM with tool calling for free conversation, and a
deterministic rule-based brain that completes the same order/booking flows
with zero API keys. All facts — prices, hours, availability — live inside
tools (`get_menu`, `check_slot`, `place_order`, `book_table`), so the model
can never hallucinate a price. SMS confirmations go out through the Twilio
REST API. The whole server is dependency-light Node.js (one package: `ws`)
with a JSON store and a 5-test suite covering the order flow, booking,
double-booking guard, Bahasa Indonesia, and the LLM tool loop.

### Challenges
Keeping a voice agent honest: an LLM that invents a price on a real call is
worse than no agent. We solved it by making tools the only source of truth
and by shipping a deterministic fallback brain that proves the full flow
works even with no model at all.

### What's next
Re-skinning per business type (clinic, salon, repair shop) is a one-file
change; next are WhatsApp confirmations, owner dashboards, and outbound
reminder calls.

## Built with
twilio, conversation-relay, node.js, websockets, openai-compatible-llm,
javascript

## Try it out / testing access
⏳ Phone number: +1-___-___-____ (call it — Sapa answers)
⏳ Or trigger an outbound call: https://___/  ("Call me" button)
No login needed. Try: "What is on the menu?", "I want to order 2 nasi
rendang and an es teh", "Book a table tomorrow at 19:00 for 4" — or the
same in Bahasa Indonesia.

## Code repository
⏳ https://github.com/sdwous/sapa-voice-agent (public, MIT license shown)

## Demo video
⏳ YouTube URL (under 3 minutes, live call in the first 15 seconds —
see VIDEO-PLAN.md)
