# Demo video plan — under 3 minutes, live call in first 15 seconds

Format: 1920×1080 screen recording + phone-call audio. Judges do not have
to watch past 3:00 — front-load the working call.

| Time | Shot | Audio / voiceover |
|---|---|---|
| 0:00–0:15 | Phone dialing Sapa's number, call connects, Sapa greets | Live call audio only. No intro card. |
| 0:15–0:45 | Same call: "What's on the menu?" → "Order 2 nasi rendang and an es teh" → confirm | Live call; caption the order total + order number as Sapa says them. |
| 0:45–1:05 | SMS confirmation arrives on the phone; cut to `/orders` page showing the order | VO: "The order is written down and texted to the caller — no app, no account." |
| 1:05–1:35 | Second call in Bahasa Indonesia: booking meja besok jam 19 untuk 4 orang → confirmed; retry same slot → politely rejected | Live call. VO one line: "Bilingual, and it never double-books." |
| 1:35–2:15 | Architecture diagram (README) + code tour: `/voice` TwiML → Conversation Relay WebSocket → tools | VO: how Relay does STT/TTS/barge-in; tools are the only source of truth; demo brain works with zero keys. |
| 2:15–2:45 | `npm test` green, `/health`, judge trigger page "Call me" | VO: "Judges: call the number in the submission, or have Sapa call you." |
| 2:45–3:00 | Logo/name card: Sapa | VO: "Sapa — the receptionist small businesses can't hire. Thank you." |

Recording notes:
- Record the call with the phone on speaker next to the mic, or use
  Twilio call recording and sync. Keep the raw call audio; do not dub.
- Captions burned in for the two calls (judges may watch muted).
- Upload public on YouTube; title: "Sapa — AI phone receptionist
  (Twilio Voice AI Hackathon)".
