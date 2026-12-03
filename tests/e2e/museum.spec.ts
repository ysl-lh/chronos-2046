import { expect, test } from '@playwright/test';
import { enterMuseum, lookAt, open, state, trackErrors, type Chronos } from './helpers';

test('intro loads with real progress and enters the museum', async ({ page }) => {
  const errors = trackErrors(page);
  await enterMuseum(page);
  await expect(page.getByTestId('memory-counter')).toContainText('00');
  await expect(page.getByTestId('minimap')).toBeVisible();
  expect((await state(page)).screen).toBe('museum');
  expect(errors).toEqual([]);
});

test('skip introduction goes straight into the museum', async ({ page }) => {
  await open(page);
  await page.getByTestId('skip-intro').click();
  await expect(page.getByTestId('pause-panel')).toBeVisible({ timeout: 20_000 });
});

test('keyboard movement works and walls block the player', async ({ page }) => {
  await enterMuseum(page);
  const before = (await state(page)).player;
  await page.keyboard.down('KeyW');
  await expect.poll(async () => (await state(page)).player.z, { timeout: 10_000 }).toBeLessThan(before.z - 1);
  await page.keyboard.up('KeyW');

  await page.evaluate(() => (window.__chronos as Chronos).player.teleport(8, 13.4, Math.PI));
  await page.keyboard.down('KeyW');
  await expect.poll(async () => (await state(page)).player.z, { timeout: 10_000 }).toBeGreaterThan(14.2);
  await page.waitForTimeout(1500);
  await page.keyboard.up('KeyW');
  const blocked = (await state(page)).player;
  expect(blocked.z).toBeLessThanOrEqual(15 - 0.25 - 0.4 + 1e-6);
});

test('inspecting an exhibit recovers a memory that survives reload', async ({ page }) => {
  const errors = trackErrors(page);
  await enterMuseum(page);
  await lookAt(page, { x: -4.5, z: -33.5 }, { x: -8.5, z: -33 });
  await expect.poll(async () => (await state(page)).focus?.kind, { timeout: 5000 }).toBe('exhibit');
  await expect(page.getByTestId('focus-prompt')).toBeVisible();
  await page.keyboard.press('KeyE');
  await expect(page.getByTestId('exhibit-panel')).toBeVisible();
  await expect(page.getByTestId('memory-toast')).toBeVisible();
  await expect(page.getByTestId('memory-counter')).toContainText('01');
  const id = (await state(page)).progress.discovered[0];
  expect(id).toBeTruthy();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('exhibit-panel')).toBeHidden();

  await page.reload();
  await expect(page.getByTestId('load-progress')).toHaveText('100%', { timeout: 30_000 });
  expect((await state(page)).progress.discovered).toEqual([id]);
  await expect(page.getByTestId('enter-museum')).not.toHaveText(/enter the museum/i);
  expect(errors).toEqual([]);
});

test('journal, timeline and challenges are usable', async ({ page }) => {
  await enterMuseum(page);
  await page.getByTestId('hud-journal').click();
  await expect(page.getByTestId('journal-panel')).toBeVisible();
  await page.getByTestId('journal-panel').getByRole('button', { name: /CRISPR/ }).click();
  await expect(page.getByTestId('exhibit-panel')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('journal-panel')).toBeVisible();
  expect((await state(page)).progress.discovered).toEqual([]);
  await page.keyboard.press('Escape');

  await page.getByTestId('hud-timeline').click();
  await expect(page.getByTestId('timeline-panel')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByTestId('hud-challenges').click();
  await page.getByTestId('challenges-panel').getByRole('button').nth(1).click();
  await expect(page.getByTestId('quiz-panel')).toBeVisible();
  await page.getByTestId('quiz-health-0').click();
  await expect(page.getByTestId('quiz-panel')).toContainText(/try again/i);
  await page.getByTestId('quiz-health-1').click();
  expect((await state(page)).progress.solved).toContain('health');
});

test('quiz terminal in a wing opens by interaction', async ({ page }) => {
  await enterMuseum(page);
  await lookAt(page, { x: 0, z: 34 }, { x: 0, z: 38 });
  await expect.poll(async () => (await state(page)).focus?.kind, { timeout: 5000 }).toBe('quiz');
  await page.keyboard.press('KeyE');
  await expect(page.getByTestId('quiz-panel')).toBeVisible();
});

test('final portal unlocks after enough memories and plays the ending', async ({ page }) => {
  await enterMuseum(page);
  await lookAt(page, { x: 0, z: 5 }, { x: 0, z: 0 });
  await expect.poll(async () => (await state(page)).focus?.kind, { timeout: 5000 }).toBe('portal');
  await page.keyboard.press('KeyE');
  expect((await state(page)).screen).toBe('museum');

  await page.evaluate(() => {
    const c = window.__chronos as Chronos;
    ['crispr', 'mrna', 'alphafold', 'bioprint', 'nanomedic', 'greenwall', 'liion', 'solar', 'sahel', 'livingcity', 'smartphone', 'transformer'].forEach((id) =>
      c.game.getState().recover(id),
    );
  });
  await expect(page.getByTestId('memory-counter')).toContainText('12');
  await lookAt(page, { x: 0, z: 5 }, { x: 0, z: 0 });
  await page.waitForTimeout(300);
  await page.keyboard.press('KeyE');
  await expect(page.getByTestId('ending')).toBeVisible({ timeout: 10_000 });
  await expect.poll(async () => (await state(page)).progress.endingSeen).toBe(true);
  await page.getByTestId('ending-explore').click();
  await expect(page.getByTestId('pause-panel')).toBeVisible();
});

test('reset progress requires confirmation', async ({ page }) => {
  await enterMuseum(page);
  await page.evaluate(() => (window.__chronos as Chronos).game.getState().recover('jwst'));
  await page.getByTestId('hud-settings').click();
  await page.getByTestId('open-reset').click();
  await expect(page.getByTestId('reset-panel')).toBeVisible();
  await page.getByRole('button', { name: /cancel/i }).click();
  expect((await state(page)).progress.discovered).toEqual(['jwst']);
  await page.getByTestId('open-reset').click();
  await page.getByTestId('confirm-reset').click();
  expect((await state(page)).progress.discovered).toEqual([]);
});

test('accessible museum offers full content, progress and RTL Arabic', async ({ page }) => {
  await open(page);
  await page.getByTestId('open-accessible').click();
  await expect(page.getByTestId('accessible-museum')).toBeVisible();
  await expect(page.getByRole('heading', { level: 3 })).toHaveCount(20 + 4);
  await page.getByTestId('recover-greenwall').click();
  await expect(page.getByTestId('a11y-progress')).toContainText('1/20');
  await expect(page.getByTestId('a11y-sahel')).toContainText(/fictional/i);
  await page.getByTestId('set-lang-ar').first().click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByTestId('a11y-greenwall')).toContainText('السور الأخضر');
  await page.getByTestId('set-lang-fr').first().click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
});

test('falls back to the accessible museum without WebGL', async ({ page }) => {
  const errors = trackErrors(page);
  await open(page, '?e2e&nolock&nowebgl');
  await expect(page.getByTestId('enter-museum')).toHaveCount(0);
  await page.getByTestId('open-accessible').click();
  await expect(page.getByTestId('accessible-museum')).toBeVisible();
  await expect(page.getByTestId('open-3d')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('settings persist (reduced motion, quality)', async ({ page }) => {
  await open(page);
  await page.getByTestId('open-settings').click();
  await page.getByTestId('set-quality-low').click();
  await page.getByTestId('set-motion').click();
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/reduced-motion/);
  await page.getByTestId('open-settings').click();
  await expect(page.getByTestId('set-quality-low')).toHaveAttribute('aria-checked', 'true');
});
