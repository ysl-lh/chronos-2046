import { expect, test } from '@playwright/test';
import { lookAt, open, state, trackErrors } from './helpers';

test('mobile touch controls move the player and inspect exhibits', async ({ page }) => {
  const errors = trackErrors(page);
  await open(page);
  await page.getByTestId('enter-museum').tap();
  await page.getByTestId('resume').tap();
  await expect(page.getByTestId('touch-controls')).toBeVisible();
  const before = (await state(page)).player;
  const vp = page.viewportSize()!;
  const cx = 66 + 40;
  const cy = vp.height - 66 - 40;
  await page.evaluate(
    async ([x, y]) => {
      const target = document.elementFromPoint(x, y)!;
      const opts = { pointerId: 7, bubbles: true, clientX: x, clientY: y, pointerType: 'touch' } as PointerEventInit;
      target.dispatchEvent(new PointerEvent('pointerdown', opts));
      target.dispatchEvent(new PointerEvent('pointermove', { ...opts, clientY: y - 60 }));
      await new Promise((r) => setTimeout(r, 2500));
      target.dispatchEvent(new PointerEvent('pointerup', { ...opts, clientY: y - 60 }));
    },
    [cx, cy],
  );
  expect((await state(page)).player.z).toBeLessThan(before.z - 1);

  await lookAt(page, { x: -4.5, z: -33.5 }, { x: -8.5, z: -33 });
  await expect(page.getByTestId('touch-inspect')).toBeVisible({ timeout: 5000 });
  await page.getByTestId('touch-inspect').tap();
  await expect(page.getByTestId('exhibit-panel')).toBeVisible();
  expect(errors).toEqual([]);
});
