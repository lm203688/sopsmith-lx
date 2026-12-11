# SOPSmith — Microsoft Store Metadata (EN)

> All user-visible store copy is English. Product name: **SOPSmith**. Publisher: **LxStudio**.

## Identity

| Field | Value |
|---|---|
| Product name | SOPSmith — Process notes to structured SOP documents |
| Publisher | LxStudio |
| Category | Productivity |
| Age rating | Everyone (E) — no adult content, no data collection beyond local processing |
| Primary language | English (United States) |
| Price tier | Free with optional one-time Pro upgrade ($24 one-time) via Paddle (out-of-band) |

## PWABuilder inputs

| Field | Value |
|---|---|
| App URL | https://lm203688.github.io/sopsmith-lx/ |
| Web manifest URL | https://lm203688.github.io/sopsmith-lx/manifest.webmanifest |
| Package name | com.lxstudio.sopsmith |
| Publisher display name | LxStudio |
| Support URL | https://lm203688.github.io/sopsmith-lx/ |

## Short description (41 chars, limit 100)

> Process notes to structured SOP documents

## Long description

Turn raw process notes into a structured SOP (goal, prerequisites, numbered steps with owner and checkpoint, exception handling) with your own Gemini key. Edit, then export Markdown/text. No servers, no accounts, no telemetry.

**Everything is stored on your device.** No servers, no accounts, no telemetry. AI features use your own key (Google Gemini); requests go directly from your app to that provider — we are not in the middle.

**Free** — no account, no sign-up:
- Manual SOPs (up to 10/month) + AI-structured SOPs (up to 20/month)
- up to 20 AI SOPs per month

**Pro (one-time, via Paddle)**: Everything in Free, no monthly limits ($24 once).

**FAQ**

- **Does it record my screen?** No. v1 takes text input (one step per line or pasted notes). Screen-recording-to-steps is a later phase.
- **Where are my SOPs stored?** On your device in IndexedDB. Nothing is uploaded to us; AI sends only the current process text from your browser to your provider.
- **Does it use AI?** Yes — SOP structuring with your own Gemini key. Requests go directly from your browser to Google; we are not in the middle.
- **What does Pro cost?** $24 one-time, no subscription.

## Keywords (8)

sop, standard operating procedure, process, onboarding, documentation, team, wiki, ai

## Screenshots (1920×1080, English captions — CAPTURE ON A REAL DEVICE BEFORE SUBMITTING)

| File | Caption |
|---|---|
| `screenshots/01-shot1.png` | Paste or write process notes (one step per line) |
| `screenshots/02-shot2.png` | AI structures the SOP: goal, prerequisites, numbered steps, owner + checkpoint, exceptions |
| `screenshots/03-shot3.png` | Manual edit + preview before saving |
| `screenshots/04-shot4.png` | Export Markdown/text to paste into your wiki or Notion |
| `screenshots/05-shot5.png` | Local IndexedDB history — your notes stay local by default |

## Icons

- 44×44 (store), 50×50, 120×120, 192×192, 512×512 (repo `icons/`, all generated at assembly).
- Design: product icon glyph, no text.

## Legal / privacy URLs (live)

- Privacy policy: https://lm203688.github.io/sopsmith-lx/pages/privacy.html
- Terms of service: https://lm203688.github.io/sopsmith-lx/pages/terms.html
- Refund policy: https://lm203688.github.io/sopsmith-lx/pages/refund.html

## Release notes

v1.0.0 initial release.

## Open item — out-of-band Paddle (O3)

The Pro upgrade is purchased through **Paddle** (out-of-band checkout), not Microsoft IAP. This path is validated live on PicPress Pro and TextLoom (both MSIX + out-of-band Paddle). If certification flags in-app payments, submit the free-tier store build and keep the PWA (with Paddle Pro) as the full version.
