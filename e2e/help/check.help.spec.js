/* Scenes of the chapter "Prüfen" (help/<language>/check.md). */
const { test, expect } = require('@playwright/test');
const {
  openSchemer, shoot, settledDialog, moreActions, exampleUnit, code
} = require('./help-util');

/**
 * The unit of the help with one more problem: a regular expression in the reason that cannot be read. The unit has
 * problems already: the cells and the sum of the table and the combined choice have no codes, and the sum has no
 * sources.
 */
function unitWithProblems() {
  const unit = exampleUnit();
  const reason = unit.codings.find(c => c.id === 'text_1');
  reason.codes[0] = code(1, 'FULL_CREDIT', 1, [{ method: 'MATCH_REGEX', parameters: ['(Licht'] }]);
  return unit;
}

test('the list of problems', async ({ page }) => {
  const frame = await openSchemer(page, { unit: unitWithProblems(), width: 1300, height: 900 });
  await moreActions(frame, 'Prüfe Syntax Kodierschema');
  const problems = await settledDialog(page, frame);
  await expect(problems).toContainText('Ungültiger regulärer Ausdruck');
  // The dialog puts the focus on its button, which then looks as if the mouse were over it.
  await problems.evaluate(() => document.activeElement?.blur());
  await shoot(page, problems, 'problems-dialog');
});

test('the coding scheme as data', async ({ page }) => {
  const frame = await openSchemer(page, { width: 1300, height: 900 });
  await moreActions(frame, 'Zeige Kodierschema');
  const scheme = await settledDialog(page, frame);
  await expect(scheme).toContainText('variableCodings');
  await shoot(page, scheme, 'coding-scheme-dialog');
});
