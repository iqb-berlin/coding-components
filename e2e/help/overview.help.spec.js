/* Scenes of the chapter "Überblick" (help/<language>/overview.md). */
const { test } = require('@playwright/test');
const {
  WHOLE_WIDTH, openSchemer, schemerFrame, shoot, settledDialog, select, moreActions
} = require('./help-util');

test('the whole Schemer', async ({ page }) => {
  const frame = await openSchemer(page, { width: WHOLE_WIDTH, height: 680 });
  await select(frame, 'auswahl');
  await shoot(page, schemerFrame(page), 'schemer');
});

test('the variable list with its markers and buttons', async ({ page }) => {
  const frame = await openSchemer(page, { height: 420 });
  await shoot(page, frame.locator('.navi-bar'), 'variable-list');
});

test('the info dialog', async ({ page }) => {
  const frame = await openSchemer(page, { height: 760 });
  await moreActions(frame, 'Info');
  await shoot(page, await settledDialog(page, frame), 'info-dialog');
});
