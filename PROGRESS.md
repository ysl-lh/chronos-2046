# PROGRESS

## Completed (2026-12-03)
- All phases 0–8 done. Production: https://chronos-2046.vercel.app · repo: https://github.com/ysl-lh/chronos-2046 (private).
- Checks: typecheck ✔, lint ✔, Vitest 22/22 ✔, build ✔, Playwright 12/12 ✔ locally and against production.
- Visuals reviewed with headless Chromium screenshots (desktop + Pixel 7): intro, lobby, 4 wings, exhibit panel, mobile HUD, accessible mode, Arabic ending.

## Known issues / limitations
- `three` chunk ≈ 690 kB (≈176 kB gzip), lazily loaded after the intro.
- No real-GPU benchmark was run (headless SwiftShader only); "Low" quality lowers DPR, disables AA and particles.
- Pointer lock is tested only through the drag-to-look fallback (`?nolock`) in headless e2e.
- Fonts come from Google Fonts; offline, the system fallbacks are used.
- Vercel preview deployments require Vercel authentication (default protection); production is public.

## Next steps (optional)
- Ambient audio per wing, light bloom post-processing on "High" quality.
