/* Scenes of the chapter "Kodierung generieren" (help/<language>/generate.md). */
const { test, expect } = require('@playwright/test');
const {
  openSchemer, shoot, shootArea, settledDialog, select, exampleUnit, variable, baseCoding
} = require('./help-util');

/** The dialog is 1000 px wide; the frame leaves room for it. */
const FRAME = { width: 1300, height: 900 };

/** The unit of the help with a multiple choice of plants. */
function unitWithMultipleChoice() {
  const unit = exampleUnit();
  unit.variables.push(variable('choice_2', 'pflanzen_wahl', 'string', {
    multiple: true,
    values: [{ value: 'K', label: 'Kresse' }, { value: 'B', label: 'Bohne' }, { value: 'M', label: 'Mais' }]
  }));
  unit.codings.push(baseCoding('choice_2', 'pflanzen_wahl'));
  return unit;
}

/** The magic wand of the toolbar has no name; it is told apart by the start of its picture. */
function wand(frame) {
  return frame.locator('var-coding button:has(path[d^="M7.5,5.6"])');
}

async function openGenerateDialog(page, frame, name) {
  await select(frame, name);
  await wand(frame).click();
  return settledDialog(page, frame);
}

test('generating a single choice', async ({ page }) => {
  const frame = await openSchemer(page, FRAME);
  const generate = await openGenerateDialog(page, frame, 'auswahl');
  await expect(generate).toContainText('Langformat');
  await generate.getByRole('option', { name: /Licht/ }).click();
  await shoot(page, generate, 'generate-single-choice');
});

test('the codes generated for a single choice', async ({ page }) => {
  // In the usual frame the dialog is cut off on the right, but only the codes are shot.
  const frame = await openSchemer(page, { height: 1100 });
  const generate = await openGenerateDialog(page, frame, 'auswahl');
  await generate.getByRole('option', { name: /Licht/ }).click();
  await generate.getByRole('button', { name: 'Generiere Kodierung' }).click();
  await expect(generate).toHaveCount(0);
  await expect(frame.locator('single-code')).toHaveCount(2);
  await shootArea(page, frame.locator('codes-title'), frame.locator('single-code').last(), 'generated-codes');
});

test('generating a multiple choice', async ({ page }) => {
  const frame = await openSchemer(page, { ...FRAME, unit: unitWithMultipleChoice() });
  const generate = await openGenerateDialog(page, frame, 'pflanzen_wahl');
  await expect(generate).toContainText('Ist die Reihenfolge wichtig?');
  await generate.getByRole('option', { name: /Kresse/ }).click();
  await generate.getByRole('option', { name: /Bohne/ }).click();
  await shoot(page, generate, 'generate-multiple-choice');
});

test('generating a number', async ({ page }) => {
  const frame = await openSchemer(page, FRAME);
  const generate = await openGenerateDialog(page, frame, 'messung_tag3');
  await generate.getByLabel('Größer gleich').fill('4');
  await generate.getByLabel('Kleiner gleich').fill('6');
  await expect(generate).toContainText('Bereich 4 / 6');
  // The field that was filled last would show its focus.
  await generate.evaluate(() => document.activeElement?.blur());
  await shoot(page, generate, 'generate-number');
});

test('generating a text input', async ({ page }) => {
  const frame = await openSchemer(page, FRAME);
  const generate = await openGenerateDialog(page, frame, 'begruendung');
  await expect(generate).toContainText('Methode für Abschluss');
  await generate.locator('textarea').fill('Licht\nSonnenlicht');
  await generate.evaluate(() => document.activeElement?.blur());
  await shoot(page, generate, 'generate-text');
});
