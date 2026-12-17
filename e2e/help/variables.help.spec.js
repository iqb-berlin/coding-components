/* Scenes of the chapter "Variablen verwalten" (help/<language>/variables.md). */
const { test, expect } = require('@playwright/test');
const {
  openSchemer, shoot, settledDialog, select, moreActions
} = require('./help-util');

test('the buttons below the list', async ({ page }) => {
  const frame = await openSchemer(page, { height: 420 });
  await shoot(page, frame.locator('.var-list-buttons'), 'list-buttons');
});

test('adding a derived variable', async ({ page }) => {
  // So tall that the dialog shows all of its fields and notes without scrolling.
  const frame = await openSchemer(page, { height: 1100 });
  await frame.locator('.var-list-buttons button').first().click();
  await shoot(page, await settledDialog(page, frame), 'add-variable-dialog');
});

test('deleting variables', async ({ page }) => {
  const frame = await openSchemer(page, { height: 560 });
  await select(frame, 'tabelle_summe');
  await frame.locator('.var-list-buttons button').nth(1).click();
  await shoot(page, await settledDialog(page, frame, { preselected: true }), 'delete-dialog');
});

test('renaming a derived variable', async ({ page }) => {
  const frame = await openSchemer(page, { height: 560 });
  await select(frame, 'tabelle_summe');
  await frame.locator('.var-list-buttons button').nth(2).click();
  await shoot(page, await settledDialog(page, frame), 'rename-dialog');
});

test('copying a coding', async ({ page }) => {
  const frame = await openSchemer(page, { height: 640 });
  await select(frame, 'auswahl');
  await frame.locator('.var-list-buttons button').nth(3).click();
  const copy = await settledDialog(page, frame);
  await copy.getByRole('option', { name: 'messung_tag3' }).click();
  await shoot(page, copy, 'copy-dialog');
});

test('deactivating a base variable', async ({ page }) => {
  const frame = await openSchemer(page, { height: 560 });
  await select(frame, 'tabelle_z2');
  await frame.locator('var-coding button').filter({ hasText: 'cancel' }).click();
  await shoot(page, await settledDialog(page, frame), 'deactivate-dialog');
});

test('the menu "Weitere Aktionen"', async ({ page }) => {
  const frame = await openSchemer(page, { height: 420 });
  await moreActions(frame);
  const menu = frame.locator('.mat-mdc-menu-panel');
  await expect(menu).toBeVisible();
  await shoot(page, menu, 'more-actions');
});

test('activating a base variable without value', async ({ page }) => {
  const frame = await openSchemer(page, { height: 560 });
  await moreActions(frame, 'Aktiviere Basisvariable ohne Wert');
  await shoot(page, await settledDialog(page, frame), 'activate-dialog');
});

test('the list of derivations', async ({ page }) => {
  const frame = await openSchemer(page, { height: 560 });
  await moreActions(frame, 'Ableitungen Liste');
  await shoot(page, await settledDialog(page, frame), 'derivations-dialog');
});
