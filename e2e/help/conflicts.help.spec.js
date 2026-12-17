/* Scenes of the chapter "Konflikte und Reparatur" (help/<language>/conflicts.md). */
const { test, expect } = require('@playwright/test');
const {
  openSchemer, shoot, shootArea, settledDialog, exampleUnit, variable, baseCoding, derivedCoding, code
} = require('./help-util');

/** The conflict dialogs are 850 px wide and open by themselves at the start. */
const FRAME = { width: 1000, height: 1000, ready: 'mat-dialog-container' };

/** A unit in which a derived variable has the same name as the text field it copies. */
function unitWithNameConflict() {
  return {
    variables: [variable('text_1', 'antwort')],
    codings: [
      baseCoding('text_1', 'antwort', {
        codes: [code(1, 'FULL_CREDIT', 1, [{ method: 'MATCH', parameters: ['Licht'] }])]
      }),
      derivedCoding('d_1', 'antwort', 'COPY_VALUE', ['text_1'])
    ]
  };
}

/** A unit whose choice got a new technical id; the coding still belongs to the old one. */
function unitWithOldCoding() {
  return {
    variables: [variable('radio_neu', 'auswahl', 'string', {
      values: [{ value: 'A', label: 'Licht' }, { value: 'B', label: 'Wasser' }]
    })],
    codings: [baseCoding('radio_alt', 'auswahl', {
      codes: [
        code(1, 'FULL_CREDIT', 1, [{ method: 'MATCH', parameters: ['A'] }]),
        code(0, 'RESIDUAL_AUTO', 0)
      ]
    })]
  };
}

test('the dialog of invalid names', async ({ page }) => {
  const frame = await openSchemer(page, { ...FRAME, unit: unitWithNameConflict() });
  const conflicts = await settledDialog(page, frame);
  await expect(conflicts).toContainText('Ungültige Variablenbezeichner');
  await conflicts.evaluate(() => document.activeElement?.blur());
  await shoot(page, conflicts, 'identifier-conflicts-dialog');
});

test('renaming the derived variable in conflict', async ({ page }) => {
  const frame = await openSchemer(page, { ...FRAME, unit: unitWithNameConflict() });
  const conflicts = await settledDialog(page, frame);
  await conflicts.getByLabel('Neuer Alias für antwort').fill('antwort_kopie');
  await expect(conflicts.getByRole('button', { name: 'Änderungen übernehmen' })).toBeEnabled();
  await conflicts.evaluate(() => document.activeElement?.blur());
  // The content of the dialog scrolls; at its end the whole part on the derived variable shows.
  await conflicts.locator('mat-dialog-content').evaluate(content => content.scrollTo(0, content.scrollHeight));
  const heading = conflicts.getByRole('heading', { name: 'Abgeleitete Variablen bearbeiten' });
  await shootArea(page, heading, conflicts.locator('mat-dialog-actions'), 'derived-conflict-edit');
});

test('the view while names are in conflict', async ({ page }) => {
  // The view takes the whole width of the frame; a narrow frame keeps it as narrow as a picture of the help.
  const frame = await openSchemer(page, {
    ...FRAME, width: 560, height: 700, unit: unitWithNameConflict()
  });
  const conflicts = await settledDialog(page, frame);
  await conflicts.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(conflicts).toHaveCount(0);
  const view = frame.locator('.scheme-body > div').first();
  await expect(view).toContainText('Konflikte prüfen');
  await shootArea(page, view.locator('> div').first(), view.locator('> div').last(), 'conflict-view');
});

test('the dialog of an old coding', async ({ page }) => {
  const frame = await openSchemer(page, { ...FRAME, unit: unitWithOldCoding() });
  const oldCoding = await settledDialog(page, frame);
  await expect(oldCoding).toContainText('Kodierung übernehmen');
  await oldCoding.evaluate(() => document.activeElement?.blur());
  await shoot(page, oldCoding, 'old-coding-dialog');
});

test('the message on an older coding scheme', async ({ page }) => {
  const frame = await openSchemer(page, { ...FRAME, unit: exampleUnit(), version: '2.0' });
  const message = await settledDialog(page, frame);
  await expect(message).toContainText('Abweichende Daten-Version');
  await message.evaluate(() => document.activeElement?.blur());
  await shoot(page, message, 'version-message');
});
