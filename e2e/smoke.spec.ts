import { expect, test } from '@playwright/test';

test('choose a mountain, build a lift and a piste, demolish', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.getByRole('radio', { name: /Silberkamm/ }).click();
  await page.getByRole('button', { name: /Start building resort/ }).click();
  const canvas = page.locator('canvas').first();
  await expect(canvas).toBeVisible();
  const box = (await canvas.boundingBox())!;
  const cx = box.x + box.width / 2,
    cy = box.y + box.height / 2;

  await page.getByRole('button', { name: 'Lifts', exact: true }).click();
  await page.mouse.click(cx - 40, cy + 100);
  await page.mouse.click(cx + 10, cy - 10);
  await page.keyboard.press('Enter');
  await expect(page.getByText('Lifts').first()).toBeVisible();

  await page.getByRole('button', { name: 'Pistes', exact: true }).click();
  await page.mouse.click(cx + 10, cy - 10);
  await page.mouse.click(cx - 40, cy + 100);
  await page.getByRole('button', { name: 'Finish' }).click();

  const infra = page.getByLabel('Resort intelligence');
  await expect(infra).toContainText('Pistes1');
  await expect(infra).toContainText('Lifts1');

  await page.getByRole('button', { name: 'Demolish' }).first().click();
  await expect(infra).toContainText('Pistes0');
  expect(errors).toEqual([]);
});
