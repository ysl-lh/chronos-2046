# CHRONOS 2046 — The Museum of Humanity

An immersive, fully procedural 3D museum built for **La Nuit de l'Info 2026**.

> A person accidentally travels from 2026 to 2046 through a mysterious AI. They discover humanity's greatest achievements but return to 2026 with their memories gradually disappearing.

- **Live:** https://chronos-2046.vercel.app
- **Repository:** https://github.com/ysl-lh/chronos-2046 (private)

## Features
- **The adventure — *The Forgotten Future*** (about 10 minutes, read aloud by NOVA, subtitles always shown): a prompt typed in a 2026 bedroom pulls the visitor into the AI's screen, through a 10-second time tunnel, into the city of 2046. NOVA shows three future achievements, then her memory fades on the way back; the visitor restores it in five interactive 2006–2026 labs (Great Green Wall, CRISPR, Transformer, solar, AlphaFold), each real discovery anchoring the 2046 achievement it inspired.
- **Time navigation bar** (adventure and museum): jump freely between **2006 · 2026 · 2046 · Museum**; it only changes the current scene, so memories and progress are kept.
- **Three ways to visit the museum** (progress shared with the adventure): **Guided tour** (recommended — 12 stops, Next / Previous), **Free exploration**, **Accessible museum** (HTML, same content, no WebGL).
- **Point-and-click / tap navigation**: click an exhibit, a terminal, the portal or the floor and the camera flies there around obstacles (grid pathfinding). Persistent buttons: Lobby · Map · Previous · Next · Tour. Clickable museum map and minimap. First-person WASD/pointer-lock controls are an optional advanced setting — pointer lock is never forced.
- **French (default), Arabic (RTL) and English**, switchable live from the welcome screen and everywhere; 3D signs and labels are rendered in the active language.
- Short skippable onboarding, explicit objective, memory counter; reading content never requires completing objectives.
- **28 procedural exhibits** (no model files) in 4 wings: 20 historical, sourced (2007–2026), and 8 clearly labelled fictional scenarios (2031–2046). Each exhibit: key idea first, « go deeper » (problem, memory, sources, *inspired by* / *leads to*), « show me in the museum ». **SAHEL-AQUA** includes an illustrative solar-desalination simulator.
- Journal, 2006–2046 timeline (responsive list on phones), 4 knowledge terminals with hints that point back to the relevant exhibit, local save, reset with confirmation. The central portal opens at 12 memories → flight and an emotional 2046 → 2026 ending.
- **Jury demo mode** (`?jury`): one-click access to key moments of the museum and of the adventure (2006 / 2026 / 2046), never touches saved progress.
- **NOVA**: procedural robot (emotions, voice, fading); the team's Blender model is integrated but temporarily disabled, see below.
- Accessibility: HTML museum, ARIA dialogs with focus trapping, keyboard, reduced motion, auto/low/medium/high graphics, sound controls, no colour-only information, 44 px touch targets, WebGL fallback and context-loss recovery.
- Self-hosted fonts (`@fontsource`), no third-party requests. Sound synthesized with Web Audio, only after a user gesture.

## Controls
| Action | Mouse / touch | Keyboard |
|---|---|---|
| Go to an exhibit, terminal, portal or spot | Click / tap | — |
| Look around | Drag | Arrow keys |
| Move (optional) | — | W A S D / Z Q S D / arrows (Shift: run) |
| Inspect what you aim at | Click | E / Enter |
| Journal · Timeline · Map · Help | HUD / nav bar | J · T · M · H |
| Menu | ☰ button | Esc |

Mobile: tap targets only by default; the virtual joystick appears if you enable *Advanced first-person controls* in Settings.

## Development
```bash
npm ci
npm run dev          # http://localhost:5173
npm run typecheck
npm run lint
npm test             # Vitest unit tests
npm run build
npx playwright install chromium
npm run test:e2e     # Playwright (desktop + mobile), builds and serves dist
E2E_BASE_URL=https://chronos-2046.vercel.app npm run test:e2e   # against production
```
URL parameters: `?jury` (jury demo mode), and for tests `?e2e` (exposes `window.__chronos`), `?nolock`, `?nowebgl`.

## NOVA's GLB model (temporarily disabled)
The brief requires all geometry to be generated in code, and the challenges' rules have not confirmed that an external model is allowed. NOVA is therefore rendered procedurally (`NOVA_GLB_URL = null` in `src/nova/config.ts`). The team's model (`public/models/nova.glb`) and its integration (`src/nova/NovaGlb.tsx`) are kept and never fetched; to enable them once allowed, set `NOVA_GLB_URL = NOVA_GLB_ASSET`. Details: [`docs/NOVA_GLB.md`](docs/NOVA_GLB.md).

## Stack
React 18 · TypeScript · Vite 6 · three.js 0.170 · React Three Fiber 8 · Drei 9 · Zustand 5 · Tailwind 3 · Vitest 3 · Playwright. Static site, no backend, no API keys.

## Deployment
Vercel (Vite preset, `npm ci`, `npm run build`, `dist`). Each push to `main` deploys to production through the GitHub integration.

## Competition demo
See [`docs/JURY.md`](docs/JURY.md): 3-minute scripts in French and Arabic, innovation summary, architecture, educational impact, compliance table and open constraints.
