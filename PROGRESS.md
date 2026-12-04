# PROGRESS

## Phase A (2026-12-03) — build and deploy
- Phases 0–8 done. Production: https://chronos-2046.vercel.app · repo: https://github.com/ysl-lh/chronos-2046 (private).

## Phase B — professional enhancement & UX upgrade
- Implemented: click/tap pathfinding navigation, guided tour, nav bar + map, FR-default trilingual UI with RTL, redesigned welcome/exhibit/ending screens, SAHEL-AQUA simulator, jury demo mode, adaptive quality, context-loss recovery, self-hosted fonts, contrast fixes.
- Checks: typecheck ✔, lint ✔, Vitest 29/29 ✔, build ✔, Playwright 19 tests (desktop + Pixel 7, FR/AR) ✔.
- Measured (local preview, headless SwiftShader — FPS is not meaningful): draw calls/triangles per view unchanged from the baseline (lobby 261 / 64k, health 85 / 39k, energy 134 / 23k, technology 136 / 25k, space 124 / 34k). Phase B did not reduce draw calls; it added distance culling, memoized floor textures and adaptive quality instead.
- Production load (same script, before → after, Chromium headless): FCP 1036 → 928 ms, LCP 1124 → 991 ms, transfer 338 → 495 KB (fonts are now same-origin; the baseline did not count the third-party Google font files). Throttled 1.6 Mbps / 150 ms: FCP 2254 → 2295 ms, LCP 2306 → 2388 ms, ready 3045 → 3211 ms — slightly slower on slow networks because of the self-hosted font bytes.
- Playwright against production: 19/19 ✔.

## Phase C (2026-12-03) — alignment with the official brief (branch `chronos-v2`)
- Fading memories of the future (`src/store/memory.ts`), visitor pledge + 20th-edition plaque, daily ephemeral exhibition, jury step, onboarding step, `docs/JURY.md` compliance table.
- Fixed a pre-existing bug: returning to the museum after the ending showed the « graphics interrupted » overlay (the old canvas's forced context loss set `contextLost`).
- Checks: typecheck ✔, lint ✔, Vitest 37/37 ✔, build ✔. Playwright 20 tests: all pass; in a full headless SwiftShader run 5 flight-heavy tests can hit the 60 s timeout and pass when re-run alone.

## Phase V2 (2026-12-03) — « The Forgotten Future » (branch `v2-forgotten-future`)
- New default experience: a narrated adventure (a child somewhere on Earth, NOVA, 2046 → 2006) ending in the V1 museum, which stays directly accessible.
- Story, emotions and 3D rendering are separated (`src/story`, `src/nova`); NOVA is a procedural placeholder until the GLB is delivered (`docs/NOVA_GLB.md`).
- Checks: typecheck ✔, lint ✔, Vitest 48/48 ✔, build ✔, Playwright `story.spec.ts` 2/2 ✔ (desktop).
- Bundle: startup chunk +12 kB gzip (story text and UI); GLB loader isolated in a lazy chunk never fetched while `NOVA_GLB_URL` is null.
- Opening scene rebuilt as a fully procedural bedroom (canvas-painted city skyline, rug, posters; AI screen GLSL; moonlight + lamp shadows; slow push-in). StageScene chunk 3.5 → 11.3 kB gzip. Story text now says « ordinateur » instead of « tablette ».
- Opening scene polish: a procedural child in a blue daraa types at the desk (IK arms, breathing, glances), clicking the AI screen advances the story, mobile camera keeps the computer in frame, story header fits one row on mobile (short FR/ع/EN labels). StageScene chunk 13.6 kB gzip.
- Time portal rebuilt as a story-only tunnel (`src/story/tunnel`, `src/shaders/tunnel.ts`); the shared `Portal` (intro, museum) is unchanged. Warp overlay gets streaks and a destination-tinted flash, and also plays when leaving the portal into 2046. StageScene chunk 15.7 kB gzip.
- 2046 arrival rebuilt as a procedural city (`src/story/city`, `src/shaders/city.ts`), rendered only in the `future` era; holograms read titles/years from `exhibits.ts` and content packs (gold « Réel · sourcé » vs blue « Fiction » tags, unit-tested pairing); camera settles slowly on arrival (time-based), NOVA beam-in skipped with reduced motion; `future` era palette is now golden hour. StageScene chunk 25.2 kB gzip.
- NOVA fading scene (`src/story/fading`, `src/shaders/fading.ts`): one pure timeline (`timeline.ts`, unit tested) drives dissolve, fragments, desaturation and camera; `novaDissolve` + `dissolvable()` apply to both `NovaPlaceholder` and `NovaGlb` (GLB materials named `glow`/`eye` dissolve less); reduced motion keeps the fade but limits the push-in and skips warps. StageScene chunk 30.1 kB gzip.
- Discovery labs for the 2006–2026 journey (`src/story/lab`): pure rules in `labs.ts` (unit tested), shared state in `store.ts`, five procedural scenes, `LabPanel` (HTML, works without WebGL), `Fragment` flight. Facts reuse `exhibits.ts` and the content packs only; inventor lines quote the sourced texts (unit-tested). Recovering a memory now requires the experiment; facts, sources and questions stay available before it. Side panel on screens ≥ 1024 px and wider than 1.1:1. StageScene chunk 30.1 → 36.7 kB gzip.
- NOVA GLB ready but disabled (`NOVA_GLB_URL = null`): the team's Blender model (1 038 592 bytes, clips Idle/Happy/Sad/Talk/Think/Wave) is checked by a unit test; `NovaGlb` clones it, gives the untextured head the shell material, maps emotions to clips (`rig.ts`), layers Talk while the voice speaks, slows clips with memory loss and dissolve, flashes on memory recall, and fits it to the placeholder's footprint (taller in portrait). NovaGlb lazy chunk 15.1 kB gzip; StageScene unchanged.
- One memory for the adventure and the museum (`src/store/memory.ts`): `memoryOf()` averages the `inspiredBy` stability of a set of futures; the museum gauge uses every fictional exhibit, NOVA's memory the three she shows. The 5-minute timer (`timeField`, `FADE_SECONDS`) is removed; unanchored fictional exhibits stand on wireframe ghost pedestals (`mat.ghost`) that firm up as their anchors are found. Panels and the accessible museum keep the full text.
- 2022–2026 coverage (checked): the five journey discoveries are dated 2007–2021. Later facts appear only as follow-ups inside them: IRENA 2010–2022 cost fall (sourced), first CRISPR therapy approved in 2023 (in the content text, no source attached in `exhibits.ts`), AlphaFold Nobel 2024 (sourced). Nothing dated 2025–2026. Adding 2022–2026 discoveries needs new verified sources.
- Museum 2022–2026 (2026-12-04): 8 new historical exhibits, two per wing, dated 2022–2026 and sourced from WHO, The Lancet, Nature, DOE/LLNL, the UN BBNJ site, ECMWF, NASA and ISRO (each fact checked against the source text). Tags: collective success (R21 vaccine, High Seas Treaty, ECMWF AIFS), unusual (brain–spine interface, DART). Wings now hold 7 pedestals (`SLOTS` in `layout.ts`); 28 exhibits in total. No `inspiredBy` links were added, so the shared memory of the future, NOVA and the story are unchanged (unit-tested). The adventure journey itself still ends in 2021. No  links were added, so the shared memory of the future, NOVA and the story are unchanged (unit-tested). The adventure journey itself still ends in 2021.

- Design pass: Nouakchott removed from FR/EN/AR story and content (night/dawn/faded era titles, opening line, reveal, finale, city description); Mauritania stays only in the sourced Great Green Wall country list. Portal seam fixed (the old swirl fed `atan` × 1.6 into value noise, so the field jumped on the −x axis); new halo and vortex-particle shaders. City: `Spires.tsx`, `Sky.tsx`, sky lanes in `Transit.tsx`, globe over the museum, far skyline in a sky-matched haze shader. Labs: `KeyLight` (shadow-casting) and `SkyDome` in `lab/common.tsx`, caustics in `shaders/lab.ts`. NOVA: GLB frame 1.45 → 2.1 (wide) and 1.6 → 2.0 (portrait), placeholder ×1.4, portrait story beats ×1.2, portrait labs unchanged. StageScene chunk 36.7 → 43.4 kB gzip.
- Fix: since NOVA's memory became `memoryOf()` of her three futures, one discovery gives ≈ 0.17 and the fixed `0.2` threshold kept her « worried » after it; she is now worried only while nothing is recovered (`state.ts`), restoring worried → curious → calm.
- NOVA GLB enabled (`NOVA_GLB_URL = '/models/nova.glb'`) in its own commit, pending confirmation that the challenges' rules allow an external 3D model; revert that commit to go back to the placeholder. The NovaGlb chunk and the 1 MB model are now fetched in the story; the unit test checks the URL points to the bundled asset.

## Known issues / limitations
- `three` chunk ≈ 690 kB (≈176 kB gzip), lazily loaded after the intro.
- No real-GPU benchmark (headless SwiftShader only); Auto quality uses `PerformanceMonitor` plus a device heuristic.
- Pointer lock (optional FPS mode) is only exercised through the drag-to-look fallback in e2e.
- Arabic and French copy was reviewed carefully but not by native-speaker testers.
- Vercel preview deployments require Vercel authentication; production is public.
- NOVA's GLB is temporarily disabled (`NOVA_GLB_URL = null`, procedural placeholder in use); model and integration kept for when the challenges' rules allow an external model.
- Time navigation bar, screen pull-in and 2006–2026 UI pass were checked with typecheck, lint, unit tests and build only (no Playwright run).
