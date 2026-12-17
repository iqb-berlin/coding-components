/* Scenes of the chapter "Antwortverarbeitung und Fragmente" (help/<language>/processing.md). */
const { test, expect } = require('@playwright/test');
const {
  openSchemer, shoot, shootArea, settledDialog, select, exampleUnit, variable, baseCoding, code
} = require('./help-util');

/** The unit of the help with a height of growth that is written as text, such as "etwa 5 cm". */
function unitWithFragments() {
  const unit = exampleUnit();
  unit.variables.push(variable('text_2', 'wuchshoehe'));
  unit.codings.push(baseCoding('text_2', 'wuchshoehe', {
    codeModel: 'RULES_ONLY',
    processing: ['IGNORE_CASE', 'IGNORE_DISPENSABLE_SPACES'],
    fragmenting: '(\\d+)\\s*(cm|mm)',
    codes: [
      // Both rules must apply: the number of the first fragment is at least 3, the unit of the second is cm.
      code(1, 'FULL_CREDIT', 1, [], {
        ruleSets: [{
          ruleOperatorAnd: true,
          rules: [
            { method: 'NUMERIC_MIN', parameters: ['3'], fragment: 0 },
            { method: 'MATCH', parameters: ['cm'], fragment: 1 }
          ]
        }]
      }),
      code(0, 'RESIDUAL_AUTO', 0)
    ]
  }));
  return unit;
}

test('the dialog of the response processing', async ({ page }) => {
  const frame = await openSchemer(page, { unit: unitWithFragments(), height: 900 });
  await select(frame, 'wuchshoehe');
  await frame.getByRole('button', { name: 'Antwortverarbeitung und Fragmente' }).click();
  const processing = await settledDialog(page, frame);
  await expect(processing).toContainText('Erhöhter Schulungsaufwand');
  // The dialog puts the focus on its first box, which then shows a ring as if the mouse were over it.
  await processing.evaluate(() => document.activeElement?.blur());
  await shoot(page, processing, 'processing-dialog');
});

test('a code with rules on fragments', async ({ page }) => {
  // So tall that the whole code shows without scrolling.
  const frame = await openSchemer(page, { unit: unitWithFragments(), height: 1300 });
  await select(frame, 'wuchshoehe');
  await expect(frame.locator('codes-title')).toContainText('Fragment(e)');
  await shootArea(page, frame.locator('codes-title'), frame.locator('single-code').first(), 'fragments');
});
