/* Scenes of the chapter "Instruktionen schreiben" (help/<language>/instructions.md). */
const { test, expect } = require('@playwright/test');
const {
  openSchemer, shoot, settledDialog, select
} = require('./help-util');

test('the text editor of an instruction', async ({ page }) => {
  // The dialog is 1100 px wide; in a narrower frame it cuts off its tools on the right.
  const frame = await openSchemer(page, { width: 1300, height: 900 });
  await select(frame, 'begruendung');
  // The buttons of an instruction show only an icon; its name is the text of the button.
  await frame.locator('single-code').first().locator('code-instruction button', { hasText: 'edit' }).click();
  const editor = await settledDialog(page, frame);
  await expect(editor).toContainText('Schriftauszeichnung');
  await shoot(page, editor, 'instruction-editor');
});
