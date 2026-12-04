import { expect, type Page } from '@playwright/test';

export interface Chronos {
  game: {
    getState: () => {
      screen: string;
      panel: string | null;
      focus: { kind: string; id?: string } | null;
      tour: boolean;
      tourStep: number;
      navBusy: boolean;
      jury: boolean;
      progress: { discovered: string[]; solved: string[]; endingSeen: boolean };
      recover: (id: string) => boolean;
      settings: { lang: string; fps: boolean };
    };
  };
  player: { x: number; z: number; yaw: number; pitch: number; teleport: (x: number, z: number, yaw?: number) => void };
  gl: { domElement: HTMLCanvasElement };
}

declare global {
  interface Window {
    __chronos?: unknown;
  }
}

export function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

/** Wing entrances ask for confirmation; journeys under test accept it. */
export async function acceptGates(page: Page) {
  await page.addLocatorHandler(page.getByTestId('gate-enter'), (enter) => enter.click(), { noWaitAfter: true });
}

export async function open(page: Page, query = '?e2e&nolock', gates: 'accept' | 'manual' = 'accept') {
  if (gates === 'accept') await acceptGates(page);
  await page.goto(`/${query}`);
  await expect(page.getByTestId('load-progress')).toHaveText('100%', { timeout: 40_000 });
}

export async function enterMuseum(page: Page, mode: 'free' | 'guided' = 'free', query?: string, gates: 'accept' | 'manual' = 'accept') {
  await open(page, query, gates);
  await page.getByTestId(`mode-${mode}`).click();
  await expect(page.getByTestId('onboarding')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('onb-skip').click();
  await expect(page.getByTestId('onboarding')).toBeHidden();
  await expect(page.getByTestId('hud')).toBeVisible();
}

export const state = (page: Page) =>
  page.evaluate(() => {
    const c = window.__chronos as Chronos;
    const s = c.game.getState();
    return { screen: s.screen, panel: s.panel, focus: s.focus, progress: s.progress, tour: s.tour, tourStep: s.tourStep, navBusy: s.navBusy, jury: s.jury, player: { x: c.player.x, z: c.player.z } };
  });

export async function waitIdle(page: Page) {
  await expect.poll(async () => (await state(page)).navBusy, { timeout: 90_000 }).toBe(false);
}

export async function lookAt(page: Page, from: { x: number; z: number }, target: { x: number; z: number }) {
  await page.evaluate(
    ([f, t]) => {
      const c = window.__chronos as Chronos;
      c.player.teleport(f.x, f.z, Math.atan2(-(t.x - f.x), -(t.z - f.z)));
      c.player.pitch = -0.12;
    },
    [from, target] as const,
  );
}

export async function noHorizontalOverflow(page: Page) {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(over).toBeLessThanOrEqual(1);
}
