import { expect, test, type Page } from '@playwright/test';

/** Places a power substation or water reservoir where the test is about to build. */
const supply = async (page: Page, kind: 'Substation' | 'Reservoir', x: number, y: number) => {
  await page.getByRole('button', { name: 'Utilities', exact: true }).click();
  await page.getByRole('radio', { name: kind }).click();
  await page.mouse.click(x, y);
};

const newResort = async (page: Page) => {
  await page.getByRole('button', { name: 'New ski resort' }).click();
};

test('choose a mountain, build a lift and a piste, demolish', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await newResort(page);
  await page.getByRole('radio', { name: /Silberkamm/ }).click();
  await page.getByRole('button', { name: /Start building resort/ }).click();
  const canvas = page.locator('canvas').first();
  await expect(canvas).toBeVisible();
  const box = (await canvas.boundingBox())!;
  const cx = box.x + box.width / 2,
    cy = box.y + box.height / 2;

  await supply(page, 'Substation', cx - 40, cy + 100);
  await page.getByRole('button', { name: 'Lifts', exact: true }).click();
  await page.mouse.click(cx - 40, cy + 100);
  await page.mouse.click(cx + 10, cy - 10);
  await page.keyboard.press('Enter');
  await expect(page.getByText('Lifts').first()).toBeVisible();

  await page.getByRole('button', { name: 'Pistes', exact: true }).click();
  await page.mouse.click(cx + 10, cy - 10);
  await page.mouse.click(cx - 40, cy + 100);
  await page.getByRole('button', { name: 'Finish' }).click();

  await page.getByRole('button', { name: 'Lifts', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Lifts' })).toContainText('(1)');
  await page.getByRole('button', { name: 'Pistes', exact: true }).click();
  const pistes = page.getByRole('region', { name: 'Pistes' });
  await expect(pistes).toContainText('(1)');

  // Delete asks first: cancel keeps the piste, confirm removes it.
  await pistes.getByRole('button', { name: /^Delete/ }).click();
  await expect(page.getByRole('dialog', { name: 'Are you sure?' })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(pistes).toContainText('(1)');
  await pistes.getByRole('button', { name: /^Delete/ }).click();
  await page.getByRole('button', { name: 'Yes, delete' }).click();
  await expect(pistes).toContainText('(0)');
  expect(errors).toEqual([]);
});

test('cannons build, locked services refuse, Esc and Delete work', async ({ page }) => {
  await page.goto('/');
  await newResort(page);
  await page.getByRole('button', { name: /Start building resort/ }).click();
  const box = (await page.locator('canvas').first().boundingBox())!;
  const cx = box.x + box.width / 2,
    cy = box.y + box.height / 2;

  await supply(page, 'Reservoir', cx, cy + 60);
  await page.getByRole('button', { name: 'Snow', exact: true }).click();
  await page.mouse.click(cx, cy + 60);
  await expect(page.getByRole('status').filter({ hasText: 'constructed' })).toBeVisible();

  await page.getByRole('button', { name: 'Services', exact: true }).click();
  await page.mouse.click(cx + 40, cy + 60);
  await expect(page.getByRole('dialog', { name: 'Cannot build this' })).toContainText(
    'Unlock this facility',
  );
  await page.getByRole('button', { name: 'OK' }).click();

  await page.keyboard.press('Escape'); // leaves the build tool
  await page.getByRole('button', { name: 'Inspect', exact: true }).click();
  await page.mouse.click(cx, cy + 60);
  await page.keyboard.press('Delete');
  await expect(page.getByRole('dialog', { name: 'Are you sure?' })).toBeVisible();
  await page.getByRole('button', { name: 'Yes, delete' }).click();
  await expect(page.getByRole('status').filter({ hasText: /removed|demolished/i })).toBeVisible();
});

test('phones get a message instead of the game; tablets get the game', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Tablet or larger');
  await expect(page.getByRole('button', { name: 'New ski resort' })).toHaveCount(0);
  await page.setViewportSize({ width: 820, height: 1180 });
  await newResort(page);
  await expect(page.getByRole('radio')).toHaveCount(5);
});

test('utility lines must start at a source', async ({ page }) => {
  await page.goto('/');
  await newResort(page);
  await page.getByRole('button', { name: /Start building resort/ }).click();
  const box = (await page.locator('canvas').first().boundingBox())!;
  await page.getByRole('button', { name: 'Utilities', exact: true }).click();
  await page.getByRole('radio', { name: /Power line/ }).click();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2 + 60);
  await expect(page.getByRole('dialog', { name: 'No source for this line' })).toContainText(
    'No power source here',
  );
});

test('run days at 4x, change a budget, read the finance modal', async ({ page }) => {
  await page.goto('/');
  await newResort(page);
  await page.getByRole('button', { name: /Start building resort/ }).click();
  const box = (await page.locator('canvas').first().boundingBox())!;
  const cx = box.x + box.width / 2,
    cy = box.y + box.height / 2;
  await page.getByRole('button', { name: 'Start simulation' }).click();
  await expect(page.getByRole('dialog', { name: 'Resort cannot open' })).toContainText(
    'at least one piste and one lift',
  );
  await page.getByRole('button', { name: 'OK' }).click();

  await supply(page, 'Substation', cx - 40, cy + 100);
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
  await newResort(page);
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
  await newResort(page);
  await page.getByRole('button', { name: /Start building resort/ }).click();
  const box = (await page.locator('canvas').first().boundingBox())!;
  const cx = box.x + box.width / 2,
    cy = box.y + box.height / 2;
  await supply(page, 'Substation', cx - 40, cy + 100);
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

  await page.reload();
  await page.getByRole('button', { name: 'Open' }).first().click();
  await expect(page.locator('header').first()).toContainText('Day2');
  await page.getByRole('button', { name: 'Pistes', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Pistes' })).toContainText('(1)');
});

test('a corrupt save shows an error and does not crash', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem(
      'alpine-architect-resorts',
      '[{"id":"x","mapId":"hochgrat","day":3,"updatedAt":1}]',
    );
    localStorage.setItem('alpine-architect-resort:x', '{"version":1,"state":{broken');
  });
  await page.reload();
  await page.getByRole('button', { name: 'Open' }).click();
  await expect(page.getByRole('alert')).toContainText('save file');
  await page.getByRole('button', { name: 'Delete Hochgrat' }).click();
  await page.getByRole('button', { name: 'Yes, delete' }).click();
  await expect(page.getByRole('button', { name: 'Open' })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('lifts need power and cannons need water, with a popup', async ({ page }) => {
  await page.goto('/');
  await newResort(page);
  await page.getByRole('button', { name: /Start building/ }).click();
  const box = (await page.locator('canvas').first().boundingBox())!;
  const cx = box.x + box.width / 2,
    cy = box.y + box.height / 2;
  await page.getByRole('button', { name: 'Lifts', exact: true }).click();
  await page.mouse.click(cx + 300, cy + 150);
  const dialog = page.getByRole('dialog', { name: 'No power for this lift' });
  await expect(dialog).toContainText('No power here');
  await page.getByRole('button', { name: 'OK' }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole('button', { name: 'Snow', exact: true }).click();
  await page.mouse.click(cx + 300, cy + 150);
  await expect(page.getByRole('dialog', { name: 'No water for this snow cannon' })).toContainText(
    'No water here',
  );
});
