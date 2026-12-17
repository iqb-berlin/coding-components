/* Scenes of the chapter "Codes" (help/<language>/codes.md). */
const { test, expect } = require('@playwright/test');
const {
  openSchemer, shoot, shootArea, settledDialog, select, dialog
} = require('./help-util');

test('the codes of a variable', async ({ page }) => {
  // So tall that all codes show without scrolling.
  const frame = await openSchemer(page, { height: 1300 });
  await select(frame, 'auswahl');
  await shootArea(page, frame.locator('codes-title'), frame.locator('single-code').last(), 'codes');
});

test('a residual code switched to invalid', async ({ page }) => {
  const frame = await openSchemer(page, { height: 900 });
  await select(frame, 'begruendung');
  const residual = frame.locator('single-code').last();
  // The buttons of a code show only an icon; its name is the text of the button.
  await residual.locator('button', { hasText: 'do_not_disturb_on' }).click();
  await expect(residual).toContainText("Status 'ungültig'");
  await shoot(page, residual, 'invalid-code');
});

test('pasting a code that may not fit', async ({ page }) => {
  const frame = await openSchemer(page, { height: 640 });
  await select(frame, 'messung_tag3');
  await frame.locator('single-code .copy-code').first().click();
  await select(frame, 'auswahl');
  await frame.locator('codes-title button', { hasText: 'content_paste' }).click();
  await expect(dialog(frame)).toContainText('numerische Regeln');
  await shoot(page, await settledDialog(page, frame), 'paste-warning-dialog');
});
