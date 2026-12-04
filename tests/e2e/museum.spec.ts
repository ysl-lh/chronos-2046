import { expect, test } from '@playwright/test';
import { PLACEMENTS } from '../../src/world/layout';
import { enterMuseum, lookAt, open, state, trackErrors, waitIdle, type Chronos } from './helpers';

const TWELVE = ['crispr', 'mrna', 'alphafold', 'bioprint', 'nanomedic', 'greenwall', 'liion', 'solar', 'sahel', 'livingcity', 'smartphone', 'transformer'];

test('welcome screen is French by default and offers three modes', async ({ page }) => {
  const errors = trackErrors(page);
  await open(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.getByTestId('lang-fr')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('mode-guided')).toContainText('Visite guidée');
  await expect(page.getByTestId('mode-free')).toBeVisible();
  await expect(page.getByTestId('mode-accessible')).toBeVisible();
  expect(errors).toEqual([]);
});

test('language switches live between FR, AR (RTL) and EN and persists', async ({ page }) => {
  await open(page);
  await page.getByTestId('lang-ar').click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByTestId('mode-guided')).toContainText('جولة إرشادية');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await page.getByTestId('lang-en').click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.getByTestId('mode-guided')).toContainText('Guided tour');
  await page.getByTestId('lang-fr').click();
  await expect(page.getByTestId('mode-guided')).toContainText('Visite guidée');
});

test('free mode: onboarding then HUD with navigation bar, no forced pointer lock', async ({ page }) => {
  const errors = trackErrors(page);
  await enterMuseum(page);
  await expect(page.getByTestId('navbar')).toBeVisible();
  await expect(page.getByTestId('memory-counter')).toContainText('00');
  await expect(page.getByTestId('minimap')).toBeVisible();
  await page.mouse.click(640, 300);
  expect(await page.evaluate(() => document.pointerLockElement)).toBeNull();
  expect((await state(page)).panel).toBeNull();
  expect(errors).toEqual([]);
});

test('map: choosing an exhibit flies the camera there and opens it', async ({ page }) => {
  const errors = trackErrors(page);
  await enterMuseum(page);
  await page.getByTestId('nav-map').click();
  await expect(page.getByTestId('map-panel')).toBeVisible();
  await page.getByTestId('map-exhibit-crispr').click();
  await expect(page.getByTestId('exhibit-panel')).toBeVisible({ timeout: 90_000 });
  await expect(page.getByTestId('memory-counter')).toContainText('01');
  const s = await state(page);
  expect(s.progress.discovered).toEqual(['crispr']);
  const p = PLACEMENTS.find((x) => x.id === 'crispr')!;
  expect(Math.hypot(s.player.x - p.x, s.player.z - p.z)).toBeLessThan(5);
  await page.getByTestId('modal-close').click();
  await page.getByTestId('nav-lobby').click();
  await waitIdle(page);
  expect(Math.hypot((await state(page)).player.x, (await state(page)).player.z - 12)).toBeLessThan(15);
  expect(errors).toEqual([]);
});

test('clicking an exhibit in the 3D view approaches it', async ({ page }) => {
  await enterMuseum(page);
  await lookAt(page, { x: -4.5, z: -33.5 }, { x: -8.5, z: -33 });
  await expect.poll(async () => (await state(page)).focus?.kind, { timeout: 5000 }).toBe('exhibit');
  await page.mouse.click(640, 340);
  await expect(page.getByTestId('exhibit-panel')).toBeVisible({ timeout: 90_000 });
  await expect(page.getByTestId('show-in-museum')).toBeVisible();
});

test('keyboard remains available: movement, walls, interaction', async ({ page }) => {
  await enterMuseum(page);
  const before = (await state(page)).player;
  await page.keyboard.down('KeyW');
  await expect.poll(async () => (await state(page)).player.z, { timeout: 10_000 }).toBeLessThan(before.z - 1);
  await page.keyboard.up('KeyW');
  await lookAt(page, { x: -4.5, z: -33.5 }, { x: -8.5, z: -33 });
  await expect.poll(async () => (await state(page)).focus?.kind, { timeout: 5000 }).toBe('exhibit');
  await page.keyboard.press('KeyE');
  await expect(page.getByTestId('exhibit-panel')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('exhibit-panel')).toBeHidden();
});

test('guided tour: next, previous, exit; recovers memories', async ({ page }) => {
  const errors = trackErrors(page);
  await enterMuseum(page, 'guided');
  await expect(page.getByTestId('tour-card')).toBeVisible();
  await expect(page.getByTestId('tour-step')).toContainText('1');
  await page.getByTestId('tour-next').click();
  await waitIdle(page);
  await expect(page.getByTestId('tour-step')).toContainText('2');
  await expect.poll(async () => (await state(page)).progress.discovered.length, { timeout: 5000 }).toBe(1);
  await page.getByTestId('tour-more').click();
  await expect(page.getByTestId('exhibit-panel')).toBeVisible();
  await page.getByTestId('exhibit-tour-next').click();
  await expect(page.getByTestId('tour-step')).toContainText('3');
  await page.getByTestId('tour-prev').click();
  await expect(page.getByTestId('tour-step')).toContainText('2');
  await page.getByTestId('tour-exit').click();
  await expect(page.getByTestId('navbar')).toBeVisible();
  expect(errors).toEqual([]);
});

test('exhibit panel: key idea first, depth on demand, fiction labelled, Sahel simulator', async ({ page }) => {
  await enterMuseum(page);
  await page.evaluate(() => (window.__chronos as Chronos).game.getState().recover('sahel'));
  await page.getByTestId('nav-map').click();
  await page.getByTestId('map-exhibit-sahel').click();
  await expect(page.getByTestId('exhibit-panel')).toBeVisible({ timeout: 90_000 });
  await expect(page.getByTestId('fictional-note')).toBeVisible();
  await expect(page.getByTestId('sahel-sim')).toBeVisible();
  const before = await page.getByTestId('sim-litres').innerText();
  await page.getByTestId('sim-kw').fill('30');
  await expect(page.getByTestId('sim-litres')).not.toHaveText(before);
  await expect(page.getByTestId('go-deeper')).not.toHaveAttribute('open', '');
  await page.getByTestId('go-deeper').locator('summary').click();
  await expect(page.getByTestId('go-deeper')).toContainText(/problème/i);
});

test('journal, timeline, challenges and quiz hint', async ({ page }) => {
  await enterMuseum(page);
  await page.getByTestId('hud-journal').click();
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
  await page.getByTestId('quiz-health-0').click();
  await expect(page.getByTestId('quiz-hint')).toBeVisible();
  await page.getByTestId('quiz-health-1').click();
  expect((await state(page)).progress.solved).toContain('health');
});

test('portal opens after 12 memories and plays the ending', async ({ page }) => {
  await enterMuseum(page);
  await lookAt(page, { x: 0, z: 5 }, { x: 0, z: 0 });
  await expect.poll(async () => (await state(page)).focus?.kind, { timeout: 10_000 }).toBe('portal');
  await page.keyboard.press('KeyE');
  expect((await state(page)).screen).toBe('museum');
  await page.evaluate((ids) => ids.forEach((id) => (window.__chronos as Chronos).game.getState().recover(id)), TWELVE);
  await expect(page.getByTestId('memory-counter')).toContainText('12');
  await lookAt(page, { x: 0, z: 5 }, { x: 0, z: 0 });
  await expect.poll(async () => (await state(page)).focus?.kind, { timeout: 10_000 }).toBe('portal');
  await page.keyboard.press('KeyE');
  await expect(page.getByTestId('ending')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('ending-year')).toBeVisible();
  await expect.poll(async () => (await state(page)).progress.endingSeen).toBe(true);
  await page.getByTestId('ending-explore').click();
  await expect(page.getByTestId('hud')).toBeVisible();
});

test('jury mode demonstrates everything without touching saved progress', async ({ page }) => {
  await open(page);
  await page.evaluate(() => (window.__chronos as Chronos).game.getState().recover('crispr'));
  await page.goto('/?e2e&nolock&jury');
  await expect(page.getByTestId('load-progress')).toHaveText('100%', { timeout: 40_000 });
  await page.getByTestId('mode-free').click();
  await expect(page.getByTestId('jury-panel')).toBeVisible({ timeout: 30_000 });
  expect((await state(page)).progress.discovered).toEqual([]);
  await page.getByTestId('jury-lang').click();
  await page.getByTestId('jury-finale').click();
  await expect(page.getByTestId('ending')).toBeVisible({ timeout: 90_000 });
  await open(page);
  expect((await state(page)).progress.discovered).toEqual(['crispr']);
});

test('reset progress requires confirmation', async ({ page }) => {
  await enterMuseum(page);
  await page.evaluate(() => (window.__chronos as Chronos).game.getState().recover('jwst'));
  await page.getByTestId('hud-settings').click();
  await page.getByTestId('open-reset').click();
  await page.getByRole('button', { name: /annuler/i }).click();
  expect((await state(page)).progress.discovered).toEqual(['jwst']);
  await page.getByTestId('open-reset').click();
  await page.getByTestId('confirm-reset').click();
  expect((await state(page)).progress.discovered).toEqual([]);
});

test('accessible museum shares progress with the 3D museum, FR/AR', async ({ page }) => {
  await open(page);
  await page.getByTestId('mode-accessible').click();
  await expect(page.getByTestId('accessible-museum')).toBeVisible();
  await expect(page.getByTestId('a11y-sahel')).toContainText(/fictif/i);
  await page.getByTestId('recover-greenwall').click();
  await expect(page.getByTestId('a11y-progress')).toContainText('1/28');
  await page.getByTestId('lang-ar').first().click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByTestId('a11y-greenwall')).toContainText('السور الأخضر');
  await page.getByTestId('open-3d').click();
  await expect(page.getByTestId('memory-counter')).toContainText('01');
});

test('falls back to the accessible museum without WebGL', async ({ page }) => {
  const errors = trackErrors(page);
  await open(page, '?e2e&nolock&nowebgl');
  await expect(page.getByTestId('mode-free')).toHaveCount(0);
  await page.getByTestId('mode-accessible').click();
  await expect(page.getByTestId('open-3d')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('WebGL context loss shows a recovery path', async ({ page }) => {
  await enterMuseum(page);
  await page.evaluate(() => (window.__chronos as Chronos).gl.domElement.dispatchEvent(new Event('webglcontextlost', { cancelable: true })));
  await expect(page.getByTestId('context-lost')).toBeVisible();
  await page.getByTestId('ctx-fallback').click();
  await expect(page.getByTestId('accessible-museum')).toBeVisible();
});

test('settings persist (reduced motion, quality, advanced controls)', async ({ page }) => {
  await open(page);
  await page.getByTestId('open-settings').click();
  await page.getByTestId('set-quality-low').click();
  await page.getByTestId('set-motion').click();
  await page.getByTestId('set-fps').click();
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/reduced-motion/);
  await page.getByTestId('open-settings').click();
  await expect(page.getByTestId('set-quality-low')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('set-fps')).toHaveAttribute('aria-checked', 'true');
});

test('fading memories, ephemeral exhibition and visitor pledge', async ({ page }) => {
  await open(page);
  await page.getByTestId('mode-accessible').click();
  await expect(page.getByTestId('a11y-ephemeral')).toBeVisible();
  const sahel = page.getByTestId('a11y-sahel');
  await expect(sahel.getByTestId('memory-anchor')).toContainText('Souvenir instable · 0 %');
  await page.getByTestId('recover-greenwall').click();
  await page.getByTestId('recover-solar').click();
  await expect(sahel.getByTestId('memory-anchor')).toContainText('Souvenir ancré · 100 %');
  await page.getByTestId('pledge-input').fill('Une école du code dans chaque village');
  await page.getByTestId('pledge-save').click();
  await expect(page.getByTestId('pledge-status')).not.toBeEmpty();
  await page.reload();
  await page.getByTestId('mode-accessible').click();
  await expect(page.getByTestId('pledge-input')).toHaveValue('Une école du code dans chaque village');
});

test('temporary exhibition in the hall and curiosities in the wings', async ({ page }) => {
  const errors = trackErrors(page);
  await open(page);
  await page.getByTestId('mode-accessible').click();
  const hall = page.locator('#ephemeral');
  await expect(hall).toContainText(/Exposition éphémère/);
  await expect(hall).toContainText('2047');
  for (const id of ['fusion', 'malaria', 'highseas', 'notredame']) {
    await expect(hall.getByTestId(`a11y-${id}`)).toContainText(/Exposition éphémère/i);
  }
  for (const id of ['neanderthal', 'solarimpulse', 'alphago', 'curiosity']) {
    await expect(page.getByTestId(`a11y-${id}`)).toContainText(/Collection insolite/i);
  }
  await expect(page.getByTestId('a11y-notredame')).toContainText('2024');
  expect(errors).toEqual([]);
});

test('map flies to a temporary exhibit in the hall', async ({ page }) => {
  const errors = trackErrors(page);
  await enterMuseum(page);
  await page.getByTestId('nav-map').click();
  await page.getByTestId('map-exhibit-notredame').click();
  await expect(page.getByTestId('exhibit-panel')).toBeVisible({ timeout: 90_000 });
  await expect(page.getByTestId('collection-ephemeral')).toBeVisible();
  const s = await state(page);
  const p = PLACEMENTS.find((x) => x.id === 'notredame')!;
  expect(Math.hypot(s.player.x - p.x, s.player.z - p.z)).toBeLessThan(5);
  expect(errors).toEqual([]);
});

test('each wing entrance asks before letting the visitor in', async ({ page }) => {
  const errors = trackErrors(page);
  await enterMuseum(page, 'free', undefined, 'manual');
  await page.getByTestId('nav-map').click();
  await page.getByTestId('map-exhibit-crispr').click();
  const gate = page.getByTestId('gate-prompt');
  await expect(gate).toBeVisible({ timeout: 90_000 });
  await expect(gate).toContainText(/Santé et biologie/);
  await page.getByTestId('gate-stay').click();
  await expect(gate).toBeHidden();
  expect((await state(page)).panel).toBeNull();
  await page.getByTestId('nav-map').click();
  await page.getByTestId('map-exhibit-crispr').click();
  await page.getByTestId('gate-enter').click({ timeout: 90_000 });
  await expect(page.getByTestId('exhibit-panel')).toBeVisible({ timeout: 90_000 });
  expect(errors).toEqual([]);
});
