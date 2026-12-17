/* Scenes of the chapter "Kopf einer Variable" (help/<language>/head.md). */
const { test, expect } = require('@playwright/test');
const {
  openSchemer, shoot, settledDialog, select
} = require('./help-util');

test('the head of a variable', async ({ page }) => {
  const frame = await openSchemer(page);
  await select(frame, 'begruendung');
  await shoot(page, frame.locator('.editor-header'), 'head');
});

test('the base parameters', async ({ page }) => {
  const frame = await openSchemer(page);
  await select(frame, 'auswahl');
  await frame.getByRole('button', { name: 'Basis-/Ableitungsparameter' }).click();
  const parameters = await settledDialog(page, frame);
  // The dialog stays empty and grey when it fails to open (#316); that must not become the picture.
  await expect(parameters).toContainText('Leerer Antwortwert ist gültig');
  await shoot(page, parameters, 'base-parameters-dialog');
});

test('the toolbar', async ({ page }) => {
  const frame = await openSchemer(page);
  await select(frame, 'messung_tag3');
  await shoot(page, frame.locator('.coding-toolbar'), 'coding-toolbar');
});

test('the coding as text', async ({ page }) => {
  const frame = await openSchemer(page, { height: 760 });
  await select(frame, 'messung_tag3');
  // The buttons of the toolbar show only an icon; its name is the text of the button.
  await frame.locator('.coding-toolbar button', { hasText: 'description' }).click();
  const asText = await settledDialog(page, frame);
  await expect(asText).toContainText('Verkürzter Text-Modus');
  // The dialog puts the focus on its switch, which then shows a ring as if the mouse were over it.
  await asText.evaluate(() => document.activeElement?.blur());
  await shoot(page, asText, 'coding-as-text');
});
