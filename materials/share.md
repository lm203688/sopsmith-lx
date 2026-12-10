# SOPSmith — Social share & comparison

## Share line
SOPSmith: process notes to structured SOP documents, $24 once, local-first.

## SOPSmith vs process-doc SaaS

| | SOPSmith | Process-doc SaaS |
|---|---|---|
| Price | $24 once | $29–129/month (typical subscription) |
| Input | Text in, SOP out, local | Screen recording + team hosting |
| Access | Export only, no team account | Per-user cloud account required |

## Facts
- Storage: Local by default (IndexedDB)
- AI: Bring-your-own-key Gemini — we are not in the middle
- Export: Markdown + text
- Price: $24 one-time (Pro); Free tier with soft monthly limits
- Privacy: No servers, no accounts, no telemetry

## FAQ
- **Does it record my screen?** No. v1 takes text input (one step per line or pasted notes). Screen-recording-to-steps is a later phase.
- **Where are my SOPs stored?** On your device in IndexedDB. Nothing is uploaded to us; AI sends only the current process text from your browser to your provider.
- **Does it use AI?** Yes — SOP structuring with your own Gemini key. Requests go directly from your browser to Google; we are not in the middle.
- **What does Pro cost?** $24 one-time, no subscription.
