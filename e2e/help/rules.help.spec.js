/* Scenes of the chapter "Regeln und Regelsätze" (help/<language>/rules.md). */
const { test, expect } = require('@playwright/test');
const {
  openSchemer, shoot, settledDialog, select, exampleUnit, variable, baseCoding, code
} = require('./help-util');

/** The unit of the help with rules for the reason and a list of plants that a task asks for. */
function unitWithRules() {
  const unit = exampleUnit();
  const reason = unit.codings.find(c => c.id === 'text_1');
  reason.codeModel = 'RULES_ONLY';
  reason.codes[0] = code(1, 'FULL_CREDIT', 1, [
    { method: 'MATCH', parameters: ['Licht\nSonnenlicht'] },
    { method: 'MATCH_REGEX', parameters: ['\\bLicht'] }
  ]);
  unit.variables.push(variable('list_1', 'pflanzen', 'string', { multiple: true }));
  unit.codings.push(baseCoding('list_1', 'pflanzen', {
    codeModel: 'RULES_ONLY',
    codes: [
      {
        ...code(1, 'FULL_CREDIT', 1),
        ruleSetOperatorAnd: true,
        ruleSets: [
          { valueArrayPos: 'ANY_OPEN', ruleOperatorAnd: false, rules: [{ method: 'MATCH', parameters: ['Kresse'] }] },
          { valueArrayPos: 'LENGTH', ruleOperatorAnd: false, rules: [{ method: 'NUMERIC_MAX', parameters: ['3'] }] }
        ]
      },
      code(0, 'RESIDUAL_AUTO', 0)
    ]
  }));
  return unit;
}

test('the rules of a code', async ({ page }) => {
  const frame = await openSchemer(page, { unit: unitWithRules(), height: 900 });
  await select(frame, 'begruendung');
  const rules = frame.locator('single-code').first().locator('code-rules');
  await expect(rules).toContainText('Regulärer Ausdruck');
  await shoot(page, rules, 'rules');
});

test('the menu of the kinds of rule', async ({ page }) => {
  const frame = await openSchemer(page, { unit: unitWithRules(), height: 900 });
  await select(frame, 'begruendung');
  // The buttons of the rules show only an icon; its name is the text of the button.
  await frame.locator('single-code').first().locator('.rule-operator-toolbar button', { hasText: 'add' }).click();
  const menu = frame.locator('.mat-mdc-menu-panel');
  await expect(menu).toContainText('Technisch');
  await shoot(page, menu, 'rule-menu');
});

test('the rule sets of a variable with several values', async ({ page }) => {
  const frame = await openSchemer(page, { unit: unitWithRules(), height: 900 });
  await select(frame, 'pflanzen');
  await expect(frame.locator('code-rules').first()).toContainText('Regelsätze');
  await shoot(page, frame.locator('single-code').first().locator('code-rules'), 'rule-sets');
});

test('the reference of a rule set', async ({ page }) => {
  const frame = await openSchemer(page, { unit: unitWithRules(), height: 900 });
  await select(frame, 'pflanzen');
  await frame.locator('code-rules').first().getByRole('button', { name: 'A O' }).click();
  const reference = await settledDialog(page, frame);
  await expect(reference).toContainText('Mindestens ein Wert muss passen');
  await shoot(page, reference, 'array-reference-dialog');
});
