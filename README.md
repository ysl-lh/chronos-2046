# CHRONOS 2046 — The Museum of Humanity

An immersive, fully procedural 3D museum built for **La Nuit de l'Info 2026**.

> A person accidentally travels from 2026 to 2046 through a mysterious AI. They discover humanity's greatest achievements but return to 2026 with their memories gradually disappearing.

- **Live:** https://chronos-2046.vercel.app
- **Repository:** https://github.com/ysl-lh/chronos-2046 (private)

## Features
- Cinematic intro: GLSL time portal, particles, narrative, real loading progress (fonts, museum chunk, procedural textures, shader compilation), Skip and Settings.
- Explorable first-person museum: central atrium with portal and colonnade, four wings with their own architecture, light and floor patterns. Collision against walls, pedestals and columns; you cannot leave the map or get stuck (automatic return to the lobby).
- **20 procedural exhibits** (no 3D model files): 12 historical, sourced (2007–2021), and 8 clearly labelled fictional scenarios (2031–2046), including affordable solar desalination for the Sahel.
- Gameplay: each inspected exhibit restores a memory (toast, golden pulse, chime). Journal, interactive 2006–2046 timeline, guided tour (beacon + minimap route), 4 knowledge terminals, objectives, local save, reset with confirmation. The central portal opens at 12 memories → flight through the portal and ending.
- Accessibility: complete accessible HTML museum (same content, sources, quizzes, progress), keyboard, ARIA dialogs with focus trapping, reduced motion, quality presets, mouse sensitivity, invert Y, sound/volume, **EN / FR / AR (RTL)**, automatic fallback without WebGL.
- Sound synthesized with the Web Audio API (no audio files), only after user interaction.

## Controls
| Desktop | Action |
|---|---|
| W A S D / arrows | Move (Shift: run) |
| Mouse (click to capture) | Look around — drag-to-look if pointer lock is unavailable |
| E / click | Inspect the exhibit / terminal / portal you are aiming at |
| J · T · M · H | Journal · Timeline · Minimap · Controls |
| Esc | Pause |

Mobile: left joystick to move, drag the right half of the screen to look, **Inspect** button near an exhibit.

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
Test URL parameters: `?e2e` (exposes `window.__chronos`), `?nolock` (disables pointer lock), `?nowebgl` (simulates missing WebGL).

## Stack
React 18 · TypeScript · Vite 6 · three.js 0.170 · React Three Fiber 8 · Drei 9 · Zustand 5 · Tailwind 3 · Vitest 3 · Playwright. Static site, no backend, no API keys.

## Deployment
Vercel (Vite preset, `npm ci`, `npm run build`, `dist`). Each push to `main` deploys to production through the GitHub integration.

## Competition demo (≈3 min)
1. Open the site, let the narrative play, switch to Arabic in Settings to show RTL, then back.
2. **Enter the museum** → click → walk to the **Space** wing (north), inspect Falcon 9 → memory restored.
3. Show the minimap, **Journal (J)**, **Timeline (T)**, then enable the **guided tour** (beacon).
4. **Energy** wing (west): fictional SAHEL-AQUA exhibit (clearly labelled as fiction), knowledge terminal.
5. Pause → **Accessible museum**: same content, sources and quizzes in HTML.
6. With 12 memories, return to the central portal → **E** → flight and ending.
