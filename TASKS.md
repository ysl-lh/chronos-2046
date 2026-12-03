# TASKS

Legend: [x] done · [~] in progress · [ ] todo

## Phase 0 — Repository & environment
- [x] Verify Node/npm/git/gh/vercel
- [x] Scaffold Vite + React + TS, Tailwind, ESLint, Vitest, Playwright
- [x] .gitignore, vercel.json, project docs
- [x] Initial commit + private GitHub repo `ysl-lh/chronos-2046` + push

## Phase 1 — Landing experience
- [x] Animated logo, 3D shader portal, particles, narrative, Enter / Skip
- [x] Real loading progress (fonts, museum chunk, procedural textures, shader compile)
- [x] Settings (graphics, accessibility, language, sound) available from the title screen

## Phase 2 — Museum engine
- [x] Procedural lobby (walls, floor, coffered rings, 8 columns, central portal, 4 entrance arches)
- [x] First-person controller, pointer lock + drag-look fallback, pause, circle-vs-AABB collisions, unstuck teleport
- [x] Interaction raycast (E / click), touch joystick + look + inspect, minimap, objective hints

## Phase 3 — Exhibition wings
- [x] Health (hex floor, arches, cells), Energy (sand floor, sun disc), Technology (circuit floor, light grid), Space (star dome, planet)
- [x] 20 procedural exhibits (12 historical sourced, 8 fictional incl. Sahel solar desalination)

## Phase 4 — Gameplay
- [x] Memory fragments, toast + gold pulse + chime, localStorage persistence (sanitized)
- [x] Journal, timeline 2006–2046, guided tour (beacon + minimap path), 4 quiz terminals, objectives, reset with confirmation
- [x] Final portal unlock at 12 memories + flight into portal + ending screen

## Phase 5 — Polish
- [x] Procedural environment map (RoomEnvironment/PMREM) for metal reflections
- [x] Absolute-radius rings and arches, intro two-column layout
- [x] Mobile layout review (HUD, intro, touch controls)
- [x] Arabic typography (no letter-spacing, Noto Kufi Arabic)

## Phase 6 — Accessibility & performance
- [x] Accessible HTML museum (same content, recover memories, quizzes, timeline, settings)
- [x] EN / FR / AR (RTL) localization
- [x] Reduced motion, quality presets (DPR, AA, particles, lights), sensitivity, invert Y, sound/volume
- [x] WebGL fallback (`?nowebgl` to test)
- [x] Instanced walls/trims/pilasters/columns, cached geometries/materials/textures, lazy museum chunk

## Phase 7 — Tests
- [x] Unit tests (progress, collision + reachability, content integrity) — 22 passing
- [x] Playwright e2e suite — 12 passing (desktop + mobile), locally and against production

## Phase 8 — Deployment
- [x] Vercel project `chronos-2046` linked to GitHub (production branch `main`), preview + production verified
- [x] Production: https://chronos-2046.vercel.app
