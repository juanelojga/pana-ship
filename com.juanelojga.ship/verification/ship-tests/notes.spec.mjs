import { expect, test } from 'playwright/test';

test('@browser add a note with the keyboard', async ({ page }) => {
  await page.goto('/');
  const field = page.getByRole('textbox', { name: 'Note' });
  await field.fill('Collect feedback');
  await field.press('Tab');
  await expect(page.getByRole('button', { name: 'Add' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('listitem')).toHaveText(['Collect feedback']);
});

test('@visual empty notes at desktop and narrow widths', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('textbox', { name: 'Note' })).toBeVisible();
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(page).toHaveScreenshot(`empty-notes-${width}.png`, { fullPage: true });
  }
});
