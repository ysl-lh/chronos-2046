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

## Phase B — Professional enhancement & UX upgrade
- [x] Point-and-click navigation (grid BFS + LOS smoothing), no forced pointer lock, FPS controls optional
- [x] Welcome screen with FR / AR / EN selector and three modes; skippable onboarding
- [x] Guided tour (12 stops), nav bar, clickable map and minimap
- [x] French default, translation review FR/AR, RTL fixes, 3D labels in the active language
- [x] Exhibit panel redesign (key idea, go deeper, inspired by / leads to), SAHEL-AQUA simulator, quiz hints
- [x] Jury demo mode (`?jury`) that never alters saved progress; `docs/JURY.md`
- [x] Adaptive quality (Auto), distance culling, context-loss overlay, self-hosted fonts
- [x] Responsive timeline (list on phones), new ending (2046 → 2026), contrast fixes
- [x] Unit tests (navigation reachability, tour data, jury safety) and rewritten Playwright suites (desktop + mobile, FR/AR)
- [ ] Real-GPU profiling on physical devices (not available in this environment)

## Phase C — Alignment with the official brief (branch `chronos-v2`)
- [x] Fading memories of the future: unanchored fictional exhibits fade (veil, scrambled label, HUD gauge); real exhibits anchor them; panels/accessible text never fade; setting to disable
- [x] Visitor pledge « Votre œuvre pour 2046 » (ending + accessible museum), exhibited on a lobby plaque with the 20th-edition tribute; never persisted in jury mode
- [x] Ephemeral exhibition: a lobby plaque that features a different exhibit each day
- [x] Jury demo step « Effacement des souvenirs »; onboarding step « Le temps presse »
- [x] Lithium-ion subtitle clarifies Nobel 2019 vs 1991 commercialisation
- [x] Fix: context-loss overlay shown after returning from the ending
- [x] `docs/JURY.md` compliance table against the official brief
- [ ] « Collection insolite » (citizen science, happy accidents — Foldit, Galaxy Zoo…) with verified sources
- [x] Real exhibits 2022–2026: R21 malaria vaccine, brain–spine interface, fusion ignition, High Seas Treaty, quantum error correction below threshold, AI weather forecasts (ECMWF AIFS), DART, Chandrayaan-3; 7 slots per wing, 8 procedural models, « unusual » / « collective success » tags, FR/EN/AR

## Phase V2 — « The Forgotten Future » (branch `v2-forgotten-future`)
- [x] Story engine driven by data (`src/story/script.ts`, 19 beats): 2026 → 2046 → 2026 → 2006 → 2026, chronological origins
- [x] NOVA restored by real discoveries (`src/story/state.ts`, unit-tested), no timer; each discovery is added to the museum progress
- [x] Interactive questions (answers reuse the sourced exhibit texts), fiction/real/story labels on every screen
- [x] Speech synthesis with subtitles (`src/audio/voice.ts`), voice setting, text-only fallback
- [x] Time-warp transitions, one canvas with per-era atmosphere, works without WebGL
- [x] NOVA split into emotion model / placeholder renderer / GLB-ready renderer (`src/nova`, `docs/NOVA_GLB.md`)
- [x] Story text FR / EN / AR with parity test; e2e `story.spec.ts`
- [x] Opening scene: procedural bedroom (Somewhere on Earth, `src/story/room`): desk, PC, animated AI screen shader, window on the city at night, warm/blue lighting with shadows, slow camera moves; dialog panel without stray scrollbars
- [x] Opening scene polish: procedural child at the desk (robe, breathing, head moves, typing via 2-bone IK), rounded props, contact shadows, clickable AI screen (Next button kept), mobile framing on the computer, compact story header on mobile
- [x] Time portal: procedural GLSL tunnel (blue/gold flows, rings, sparkles, bright vortex core), floating clocks, years flying past (2026→2046, reversed on the way back), camera roll and rush on entry; era transitions with light streaks and a flash tinted by the destination era
- [x] 2046 arrival: procedural universal city of 2046 (`src/story/city`): golden-hour sky and ocean shaders, sand-stone towers with garden terraces, Museum of Humanity dome, PV field, solar tower and wind turbines, SAHEL-AQUA desalination plant feeding a drinking-water canal, maglev and electric shuttles, palms and a Great Green Wall belt; four holograms (medicine, science, environment, technology) pair a real, sourced exhibit with the fictional projection it inspired (`inspiredBy`); NOVA materializes in a light beam; screen-reader description; quality-scaled density
- [x] NOVA fading scene: progressive sadness (head bowed, drooping and dimming eyes), noise disintegration with glowing edges and particles sampled from NOVA's own meshes (`src/nova/fx.ts`, `DissolveParticles`, shared with the future GLB), 2046 memory fragments burning away one by one, 2046 sky and skyline draining of colour, camera push-in during her last words, soft golden transition into the 2006 mission
- [x] Discovery labs 2006–2026 (`src/story/lab`): one procedural scene per real discovery (Sahel dunes and the 11-country tree belt, CRISPR gene lab, Transformer attention space, solar field and village, AlphaFold protein lab); year, inventors/teams, problem, impact; one accessible HTML experiment each (plant, match the RNA guide, resolve a pronoun by attention, predict the ×9 from IRENA's −89 %, fold to the measured shape) mirrored in 3D, hints after two misses; recovering the memory is unlocked by the experiment and sends a golden fragment flying to NOVA; NOVA goes worried → curious → calm, amazed on success, joyful once remembered; gauge shows +% gains and years; link to the imagined 2046 labelled as fiction; side panel on wide screens, bottom panel on phones; FR/EN/AR, RTL, no-WebGL and keyboard paths
- [ ] Real discoveries dated 2022–2026 in the journey (needs new, verified sources — see PROGRESS)
- [x] NOVA GLB integration prepared: verified asset, emotion → clip mapping, Talk layered on the voice, dissolve and memory recall, desktop/portrait framing, procedural fallback (`src/nova/NovaGlb.tsx`, `rig.ts`, `tests/unit/nova.test.ts`)
- [ ] Re-enable the NOVA GLB (`NOVA_GLB_URL = NOVA_GLB_ASSET`) once the selected challenges' rules allow an external 3D model; then update the test, CLAUDE.md and docs/JURY.md (currently disabled)
- [x] Jury panel steps and `docs/JURY.md` for the adventure (2006 / 2026 / 2046 shortcuts, README and jury file updated for 28 exhibits)
- [x] One memory for the adventure and the museum: the fading timer is gone, `inspiredBy` stability drives the HUD gauge, the veils, NOVA's memory and ghost pedestals for unanchored fictional exhibits (still clickable, text never fades, setting to disable)
- [ ] Native-speaker review of the Arabic story text
- [x] Design pass: universal identity (no Nouakchott; real geography kept only for the Great Green Wall facts), seamless portal vortex (rotation-based swirl, light shafts, inflowing particle vortex), tunnel nebula and light-speed streaks, 2046 landmarks (twisted glass spires, sky bridges, holo-rings, beacons, hazy far skyline, floating gardens, holographic globe, sky lanes with shuttles and drones, flowering trees), per-era lab sets with sky domes and shadows (savanna, violet bio-lab, data monoliths and attention matrix, countryside with clouds, underwater caustics and protein ribbons), larger NOVA
- [x] Screen pull-in to the exact centre of the AI ring, light flash into the 10 s tunnel; glass panels, typography and buttons for the 2006–2026 scenes; NOVA halo
- [x] Time navigation bar 2006 · 2026 · 2046 · Museum in the adventure and the museum (FR/EN/AR, keeps memory and progress)
