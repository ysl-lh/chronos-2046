# PROGRESS

## Phase A (2026-12-03) — build and deploy
- Phases 0–8 done. Production: https://chronos-2046.vercel.app · repo: https://github.com/ysl-lh/chronos-2046 (private).

## Phase B — professional enhancement & UX upgrade
- Implemented: click/tap pathfinding navigation, guided tour, nav bar + map, FR-default trilingual UI with RTL, redesigned welcome/exhibit/ending screens, SAHEL-AQUA simulator, jury demo mode, adaptive quality, context-loss recovery, self-hosted fonts, contrast fixes.
- Checks: typecheck ✔, lint ✔, Vitest 29/29 ✔, build ✔, Playwright 19 tests (desktop + Pixel 7, FR/AR) ✔.
- Measured (local preview, headless SwiftShader — FPS is not meaningful): draw calls/triangles per view unchanged from the baseline (lobby 261 / 64k, health 85 / 39k, energy 134 / 23k, technology 136 / 25k, space 124 / 34k). Phase B did not reduce draw calls; it added distance culling, memoized floor textures and adaptive quality instead.
- Production load (same script, before → after, Chromium headless): FCP 1036 → 928 ms, LCP 1124 → 991 ms, transfer 338 → 495 KB (fonts are now same-origin; the baseline did not count the third-party Google font files). Throttled 1.6 Mbps / 150 ms: FCP 2254 → 2295 ms, LCP 2306 → 2388 ms, ready 3045 → 3211 ms — slightly slower on slow networks because of the self-hosted font bytes.
- Playwright against production: 19/19 ✔.

## Known issues / limitations
- `three` chunk ≈ 690 kB (≈176 kB gzip), lazily loaded after the intro.
- No real-GPU benchmark (headless SwiftShader only); Auto quality uses `PerformanceMonitor` plus a device heuristic.
- Pointer lock (optional FPS mode) is only exercised through the drag-to-look fallback in e2e.
- The official Nuit de l’Info 2026 text could not be retrieved; compliance is documented against the project brief (`docs/JURY.md`).
- Arabic and French copy was reviewed carefully but not by native-speaker testers.
- Vercel preview deployments require Vercel authentication; production is public.
