import { expect, test } from '@playwright/test';
import { enterMuseum, noHorizontalOverflow, open, state, trackErrors, waitIdle } from './helpers';

for (const lang of ['fr', 'ar'] as const) {
  test(`mobile ${lang}: tap-only guided tour, large targets, no overflow`, async ({ page }) => {
    const errors = trackErrors(page);
    await open(page);
    await page.getByTestId(`lang-${lang}`).tap();
    await noHorizontalOverflow(page);
    await page.getByTestId('mode-guided').tap();
    await expect(page.getByTestId('onboarding')).toBeVisible({ timeout: 30_000 });
    await noHorizontalOverflow(page);
    await page.getByTestId('onb-next').tap();
    await page.getByTestId('onb-skip').tap();
    await expect(page.getByTestId('tour-card')).toBeVisible();
    const before = (await state(page)).player;
    await page.getByTestId('tour-next').tap();
    await waitIdle(page);
    const after = (await state(page)).player;
    expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeGreaterThan(5);
    await noHorizontalOverflow(page);
    for (const id of ['tour-next', 'tour-prev', 'tour-exit']) {
      const box = (await page.getByTestId(id).boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(36);
    }
    await page.getByTestId('tour-exit').tap();
    for (const id of ['nav-lobby', 'nav-map', 'nav-prev', 'nav-next']) {
      const box = (await page.getByTestId(id).boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeGreaterThanOrEqual(44);
    }
    await page.getByTestId('nav-map').tap();
    await expect(page.getByTestId('map-panel')).toBeVisible();
    await noHorizontalOverflow(page);
    await page.getByTestId('map-exhibit-solar').tap();
    await expect(page.getByTestId('exhibit-panel')).toBeVisible({ timeout: 45_000 });
    await noHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });
}

test('mobile: timeline is a readable list and the optional joystick can be enabled', async ({ page }) => {
  await enterMuseum(page);
  await page.getByTestId('hud-pause').tap();
  await page.getByTestId('pause-timeline').tap();
  await expect(page.getByTestId('timeline-panel')).toBeVisible();
  await noHorizontalOverflow(page);
  await page.getByTestId('modal-close').tap();
  await page.getByTestId('pause-settings').tap();
  await page.getByTestId('set-fps').tap();
  await page.getByTestId('modal-close').tap();
  await page.getByTestId('modal-close').tap();
  await expect(page.getByTestId('touch-controls')).toBeVisible();
});
