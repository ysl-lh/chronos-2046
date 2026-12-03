import { expect, type Page } from '@playwright/test';

export interface Chronos {
  game: {
    getState: () => {
      screen: string;
      panel: string | null;
      focus: { kind: string; id?: string } | null;
      progress: { discovered: string[]; solved: string[]; endingSeen: boolean };
      recover: (id: string) => boolean;
      settings: { lang: string };
    };
  };
  player: { x: number; z: number; yaw: number; pitch: number; teleport: (x: number, z: number, yaw?: number) => void };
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

export async function open(page: Page, query = '?e2e&nolock') {
  await page.goto(`/${query}`);
  await expect(page.getByTestId('load-progress')).toHaveText('100%', { timeout: 30_000 });
}

export async function enterMuseum(page: Page) {
  await open(page);
  await page.getByTestId('enter-museum').click();
  await expect(page.getByTestId('pause-panel')).toBeVisible({ timeout: 20_000 });
  await page.getByTestId('resume').click();
  await expect(page.getByTestId('pause-panel')).toBeHidden();
  await expect(page.getByTestId('hud')).toBeVisible();
}

export const state = (page: Page) =>
  page.evaluate(() => {
    const c = window.__chronos as Chronos;
    const s = c.game.getState();
    return { screen: s.screen, panel: s.panel, focus: s.focus, progress: s.progress, player: { x: c.player.x, z: c.player.z } };
  });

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
