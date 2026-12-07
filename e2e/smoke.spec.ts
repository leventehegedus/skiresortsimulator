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

test('cannons build, locked services refuse, Esc and Delete work', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Start building resort/ }).click();
  const box = (await page.locator('canvas').first().boundingBox())!;
  const cx = box.x + box.width / 2,
    cy = box.y + box.height / 2;

  await page.getByRole('button', { name: 'Snow', exact: true }).click();
  await page.mouse.click(cx, cy + 60);
  await expect(page.getByRole('status').filter({ hasText: 'constructed' })).toBeVisible();

  await page.getByRole('button', { name: 'Services', exact: true }).click();
  await page.mouse.click(cx + 40, cy + 60);
  await expect(page.getByRole('status').filter({ hasText: 'Unlock this facility' })).toBeVisible();

  await page.keyboard.press('Escape'); // leaves the build tool
  await page.getByRole('button', { name: 'Inspect', exact: true }).click();
  await page.mouse.click(cx, cy + 60);
  await page.keyboard.press('Delete');
  await expect(page.getByLabel('Resort intelligence')).toContainText('Snow cannons0');
});

test('phones get a message instead of the game; tablets get the game', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Tablet or larger');
  await expect(page.getByRole('radio')).toHaveCount(0);
  await page.setViewportSize({ width: 820, height: 1180 });
  await expect(page.getByRole('radio')).toHaveCount(5);
});

test('utility lines must start at a source', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Start building resort/ }).click();
  const box = (await page.locator('canvas').first().boundingBox())!;
  await page.getByRole('button', { name: 'Utilities', exact: true }).click();
  await page.getByRole('radio', { name: /Power line/ }).click();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2 + 60);
  await expect(
    page.getByRole('status').filter({ hasText: 'Start the power line next to' }),
  ).toBeVisible();
});

test('run days at 4x, change a budget, read the finance modal', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Start building resort/ }).click();
  const box = (await page.locator('canvas').first().boundingBox())!;
  const cx = box.x + box.width / 2,
    cy = box.y + box.height / 2;
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'needs at least one piste and one lift' }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Lifts', exact: true }).click();
  await page.mouse.click(cx - 40, cy + 100);
  await page.mouse.click(cx + 10, cy - 10);
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Pistes', exact: true }).click();
  await page.mouse.click(cx + 10, cy - 10);
  await page.mouse.click(cx - 40, cy + 100);
  await page.keyboard.press('Enter');

  await page.getByRole('button', { name: /Budget/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Budget & pricing' });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel(/Ticket price/).fill('80');
  await expect(dialog.getByLabel(/Ticket price/)).toHaveValue('80');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  await page.getByRole('radio', { name: '4×' }).click();
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect(page.locator('header').first()).toContainText('Day2', { timeout: 6000 });
  await page.getByRole('button', { name: 'Pause' }).click();
});

test('every map layer changes the picture; development modal opens', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Start building resort/ }).click();
  const canvas = page.locator('canvas').first();
  await page.getByRole('button', { name: 'Layers', exact: true }).click();
  const seen = new Set<string>();
  for (const name of [
    'Terrain',
    'Elevation',
    'Slope steepness',
    'Slope aspect',
    'Environment',
    'Snowmaking',
    'Water network',
    'Power network',
    'Piste difficulty',
  ]) {
    await page.getByRole('radio', { name, exact: true }).click();
    await page.waitForTimeout(150);
    seen.add((await canvas.screenshot()).toString('base64'));
  }
  expect(seen.size).toBeGreaterThanOrEqual(8); // layers with no objects may match the plain ground
  await page.getByRole('radio', { name: 'Slope steepness', exact: true }).click();
  await page.waitForTimeout(150);
  await page.screenshot({ path: 'test-results/layer-slope.png' });

  await page.getByRole('button', { name: 'Develop', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: /Development/ });
  await expect(dialog).toContainText('0 / 21');
  await expect(dialog.getByRole('button', { name: 'Unlock' }).first()).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('smoke: build, run a day, save, reload, load', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Start building resort/ }).click();
  const box = (await page.locator('canvas').first().boundingBox())!;
  const cx = box.x + box.width / 2,
    cy = box.y + box.height / 2;
  await page.getByRole('button', { name: 'Lifts', exact: true }).click();
  await page.mouse.click(cx - 40, cy + 100);
  await page.mouse.click(cx + 10, cy - 10);
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Pistes', exact: true }).click();
  await page.mouse.click(cx + 10, cy - 10);
  await page.mouse.click(cx - 40, cy + 100);
  await page.keyboard.press('Enter');
  await page.getByRole('radio', { name: '4×' }).click();
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect(page.locator('header').first()).toContainText('Day2', { timeout: 6000 });
  await page.getByRole('button', { name: 'Pause' }).click();

  page.once('dialog', (d) => void d.accept());
  await page.reload();
  await page.getByRole('button', { name: 'Continue saved resort' }).click();
  await expect(page.locator('header').first()).toContainText('Day2');
  await expect(page.getByLabel('Resort intelligence')).toContainText('Pistes1');
});

test('a corrupt save shows an error and does not crash', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.evaluate(() =>
    localStorage.setItem('alpine-architect-save', '{"version":1,"state":{broken'),
  );
  await page.reload();
  await page.getByRole('button', { name: 'Continue saved resort' }).click();
  await expect(page.getByRole('alert')).toContainText('save file');
  await expect(page.getByRole('radio')).toHaveCount(5);
  expect(errors).toEqual([]);
});
