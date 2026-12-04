# CHRONOS 2046 — The Museum of Humanity

Solo entry for La Nuit de l'Info 2026. An explorable, fully procedural 3D museum covering humanity's achievements 2006–2046.
Story: a visitor is pulled from 2026 to 2046 by a mysterious AI; on the way back their memories fade, and they recover them by discovering exhibits.

## Hard requirements
- No Blender, no external 3D models (GLTF/GLB/FBX/OBJ) loaded at runtime. All geometry, materials and textures are generated in code. Exception kept dormant: the team's NOVA model (`public/models/nova.glb`, `src/nova/NovaGlb.tsx`) stays in the repo but disabled (`NOVA_GLB_URL = null`) until the challenges' rules allow it; do not delete it.
- Historical exhibits (2006–2026) must be accurate and sourced (`src/data/exhibits.ts`). Future exhibits (2027–2046) are labelled `fictional` and the UI must show that clearly.
- Static frontend only (Vercel). No backend, no API keys, no credentials, no personal data.
- Educational content and accessibility features are never gated behind gameplay.
- Sound never plays before a user gesture.

## Stack
React 18 · TypeScript · Vite 6 · three 0.170 · @react-three/fiber 8 · drei 9 · Zustand 5 · Tailwind 3 · Vitest 3 · Playwright.
Node 18 is the local runtime, which is why Vite 6 (not 7) is used.

## Architecture
- `src/data` — exhibit metadata (`exhibits.ts`), content types, localized content packs (`content/en|fr|ar.ts`).
- `src/i18n` — UI strings and `useT()` / `useContent()` hooks.
- `src/store` — Zustand store (`useGame`) persisted to localStorage; pure progress logic in `progress.ts` and fading-memory / pledge logic in `memory.ts` (unit tested).
- `src/world` — museum layout (`layout.ts`: rooms, doors, wall boxes, exhibit placements), architecture meshes, procedural textures, materials.
- `src/exhibits` — one procedural model per `ModelKey`, pedestal/label wrapper, interaction targets.
- `src/player` — controller (drag-to-look, optional FPS), collision (`collision.ts`), click navigation (`navigation.ts`: BFS fly-to, unit tested), `actions.ts` (approach/tour/portal), pointer lock, touch input.
- `src/shaders` — portal and hologram GLSL.
- `src/scenes` — `IntroScene` (landing portal) and `MuseumScene` (lazy-loaded).
- `src/story` — V2 adventure: `script.ts` (beats, data only), `state.ts` (NOVA memory/emotion, pure), `eras.ts`, `text/` (FR/EN/AR), `StoryScreen` (HTML UI) and `StageScene` (one lazy canvas).
- `src/nova` — NOVA: `emotion.ts` (render-agnostic), `NovaPlaceholder` (procedural), `NovaGlb` (lazy, disabled in `config.ts` until allowed), `Nova` (picks the renderer, falls back to the placeholder).
- `src/ui` — welcome (`Intro`), HUD + nav bar, tour card, map, onboarding, jury panel, Sahel simulator, panels, accessible HTML museum, ending.
- `src/hooks`, `src/utils`, `src/fonts.ts` — media-query hook, distance-culling hook, self-hosted font loading.
- Defaults: French; progress/settings in `localStorage`; jury mode (`?jury`) never persists its progress (see `useGame` `partialize`).
- `src/audio` — Web Audio synthesized ambience and SFX (no audio files); `voice.ts` speech synthesis for NOVA (subtitles always shown).
- `tests/unit` (Vitest), `tests/e2e` (Playwright; uses `?e2e` hooks exposed on `window.__chronos`).

Player position is kept in a mutable module object (`src/player/playerState.ts`) — not React state — so the minimap and HUD can read it without re-rendering.

## Coding rules
- Strict TypeScript, no `any`. Keep components small; reuse geometries/materials from `src/world/materials.ts`.
- Minimal comments; no dead code or placeholders.
- Commit messages in English, conventional commits. Never commit `.env`, `.vercel`, `dist`, `node_modules`.
- Before committing: `npm run typecheck && npm run lint && npm test && npm run build`.
- Keep `TASKS.md` and `PROGRESS.md` up to date after each milestone.
