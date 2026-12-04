import { expect, test } from '@playwright/test';
import { open, trackErrors, type Chronos } from './helpers';

const PAST = ['greenwall', 'crispr', 'transformer', 'solar', 'alphafold'];

test('the Forgotten Future adventure runs from 2026 to the museum', async ({ page }) => {
  test.slow();
  const errors = trackErrors(page);
  await open(page);
  await page.getByTestId('mode-story').click();
  const story = page.getByTestId('story');
  await expect(story).toHaveAttribute('data-step', 'night');
  await expect(page.getByTestId('story-year')).toHaveText('2026');

  const next = async (expected: string) => {
    await page.getByTestId('story-next').click();
    await expect(story).toHaveAttribute('data-step', expected);
  };

  await next('prompt');
  await next('portal');
  await next('meet');
  await expect(page.getByTestId('story-year')).toHaveText('2046');
  await page.getByTestId('story-q-who').click();
  await expect(page.getByTestId('story-text')).toContainText('NOVA');

  await next('sahel');
  await expect(page.getByTestId('story-kind')).toHaveText('Fiction');
  await page.getByTestId('story-q-real').click();
  await expect(page.getByTestId('story-text')).toContainText('futur imaginé');
  await page.getByTestId('story-details').click();
  await expect(page.getByTestId('fictional-note')).toBeVisible();
  await page.getByTestId('modal-close').click();

  for (const id of ['robots', 'bioprint', 'farewell', 'fading', 'rewind']) await next(id);
  await expect(page.getByTestId('story-year')).toHaveText('2006');
  await expect(page.getByTestId('nova-memory')).toContainText('12%');

  const experiments: Record<string, () => Promise<void>> = {
    greenwall: async () => {
      for (let i = 0; i < 11; i++) await page.getByTestId('lab-plant').click();
    },
    crispr: async () => {
      await page.getByTestId('lab-choice-0').click();
      await expect(page.getByTestId('lab-status')).toContainText('compare les lettres');
      await expect(page.getByTestId('story-discover')).toBeDisabled();
      await page.getByTestId('lab-choice-2').click();
    },
    transformer: () => page.getByTestId('lab-choice-6').click(),
    solar: () => page.getByTestId('lab-choice-2').click(),
    alphafold: () => page.getByTestId('lab-fold').fill('100'),
  };

  for (const id of PAST) {
    await page.getByTestId('story-next').click();
    await expect(story).toHaveAttribute('data-step', id);
    await expect(page.getByTestId('story-kind')).toHaveText('Réel · sourcé');
    await expect(page.getByTestId('lab-who')).not.toBeEmpty();
    await page.getByTestId('story-q-problem').click();
    await expect(page.getByTestId('story-discover')).toBeDisabled();
    await experiments[id]();
    await expect(page.getByTestId('lab')).toHaveAttribute('data-done', 'true');
    await page.getByTestId('story-discover').click();
    await expect(page.getByTestId('story-text')).toContainText('Je me souviens');
    await expect(page.getByTestId('story-text')).toContainText('futur imaginé');
    await expect(page.getByTestId('lab-future')).toContainText('Scénario fictif');
  }

  for (const id of ['restored', 'reveal', 'pledge', 'finale']) await next(id);
  await expect(page.getByTestId('story-year')).toHaveText('2026');
  const discovered = await page.evaluate(() => (window.__chronos as Chronos).game.getState().progress.discovered);
  expect(discovered).toEqual(PAST);

  await page.getByTestId('story-museum').click();
  await expect.poll(() => page.evaluate(() => (window.__chronos as Chronos).game.getState().screen)).toBe('museum');
  expect(errors).toEqual([]);
});

test('the adventure works in Arabic and without WebGL', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/?e2e&nowebgl');
  await page.getByTestId('lang-ar').click();
  await page.getByTestId('mode-story').click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByTestId('story-text')).toContainText('في مكان ما على الأرض');
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByTestId('story')).toHaveAttribute('data-step', 'prompt');
  await page.getByTestId('story-home').click();
  await expect(page.getByTestId('mode-story')).toContainText('استئناف');
  expect(errors).toEqual([]);
});

const jump = (page: import('@playwright/test').Page, id: string) =>
  page.evaluate((step) => (window.__chronos as { game: { getState: () => { setStoryStep: (n: number) => void } } }).game.getState().setStoryStep(step), PAST.indexOf(id) + 10);

test('discovery experiments work in Arabic (RTL), by keyboard and without WebGL', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/?e2e&nowebgl');
  await page.getByTestId('lang-ar').click();
  await page.getByTestId('mode-story').click();
  await jump(page, 'transformer');
  await expect(page.getByTestId('story')).toHaveAttribute('data-step', 'transformer');
  await expect(page.getByTestId('lab-choice-4')).toHaveText('النبتة');
  await page.getByTestId('lab-choice-1').click();
  await expect(page.getByTestId('lab-status')).toContainText('يذبل');
  await page.getByTestId('lab-choice-4').click();
  await expect(page.getByTestId('story-discover')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('story-text')).toContainText('تذكّرت');
  await expect(page.getByTestId('lab-future')).toBeVisible();
  expect(errors).toEqual([]);
});
