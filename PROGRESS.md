# PROGRESS

## Completed
- Phases 0–4 implemented; most of phase 5/6 done (see TASKS.md).
- Verified in headless Chromium (SwiftShader): intro, lobby, all four wings, exhibit focus + panel, memory unlock; no console errors.
- `npm run typecheck`, `npm run lint`, `npm test` (22 tests), `npm run build` all pass.

## Known issues
- `three` chunk is ~690 kB (176 kB gzip); acceptable, lazy-split from the intro.
- Headless Playwright's synthetic mouse movement under pointer lock can tilt the camera; tests teleport via `?e2e` hooks.

## Next steps
- Playwright e2e suite, mobile screenshots, Vercel deployment.
