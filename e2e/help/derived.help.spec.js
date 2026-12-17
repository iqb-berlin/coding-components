/* Scenes of the chapter "Abgeleitete Variablen" (help/<language>/derived.md). */
const { test, expect } = require('@playwright/test');
const {
  openSchemer, shoot, settledDialog, select
} = require('./help-util');

test('the dialog of a derived variable', async ({ page }) => {
  // So tall that the dialog shows its options and the note without scrolling.
  const frame = await openSchemer(page, { height: 1100 });
  await select(frame, 'wahl_mit_grund');
  await frame.getByRole('button', { name: 'Basis-/Ableitungsparameter' }).click();
  const parameters = await settledDialog(page, frame);
  await expect(parameters).toContainText('Sortiere Werte');
  await shoot(page, parameters, 'derive-dialog');
});

test('the solver with a test', async ({ page }) => {
  const frame = await openSchemer(page, { height: 1100 });
  await select(frame, 'tabelle_summe');
  await frame.getByRole('button', { name: 'Basis-/Ableitungsparameter' }).click();
  const solver = await settledDialog(page, frame);
  await solver.getByRole('combobox', { name: 'Ableitungsmethode' }).click();
  await frame.getByRole('option', { name: 'Mathematischer Ausdruck (Solver)' }).click();
  await solver.locator('mat-select[placeholder="Quell-Variablen"]').click();
  await frame.getByRole('option', { name: 'tabelle_z1' }).click();
  await frame.getByRole('option', { name: 'tabelle_z2' }).click();
  // Closes the list of sources, not the dialog.
  await page.keyboard.press('Escape');
  // The notation of the solver, not a template string.
  // eslint-disable-next-line no-template-curly-in-string
  await solver.getByLabel('Ausdruck für Solver').fill('${tabelle_z1} + ${tabelle_z2}');
  const testValues = solver.locator('.solver-test-values input');
  await testValues.nth(0).fill('3');
  await testValues.nth(1).fill('4');
  await solver.getByRole('button', { name: 'Testen' }).click();
  await expect(solver.locator('.solver-test-result')).toContainText('7');
  await shoot(page, solver, 'solver-dialog');
});
