/*
 * What the scenes of the Schemer help (#309) share: a host page that embeds the Schemer in a frame of a chosen size and
 * starts it as the studio does, the example unit, and taking a screenshot into e2e/help-screenshots/<scene>/.
 *
 * The host page is a reduced copy of `loadEmbeddedSchemer` in e2e/schemer-embedded.spec.js, without the checks of the
 * messages, which are that suite's concern.
 */
const path = require('node:path');
// A helper of the scenes, which ESLint does not count as a test file as it does the *.spec.js beside it.
// eslint-disable-next-line import/no-extraneous-dependencies
const { test, expect } = require('@playwright/test');
const { CodingSchemeVersionMajor, CodingSchemeVersionMinor } = require('@iqbspecs/coding-scheme');

const screenshotDir = path.join(__dirname, '..', 'help-screenshots');

/**
 * The width of the frame for pictures of a part of the Schemer and of its dialogs. From 650 pixels on the variable list
 * (210 pixels) and the coding stand side by side, and at this width the coding is narrower than the 560 pixels of the
 * help window. A dialog is at most 80 % of the frame wide, so a wider one is drawn at 560 pixels.
 */
const PART_WIDTH = 700;

/** The width of the frame for the picture of the whole Schemer. */
const WHOLE_WIDTH = 1000;

const SCHEME_VERSION = `${CodingSchemeVersionMajor}.${CodingSchemeVersionMinor}`;

/** A variable of the unit, as the studio passes it on. */
function variable(id, alias, type = 'string', extra = {}) {
  return {
    id,
    alias,
    type,
    format: '',
    multiple: false,
    nullable: false,
    values: [],
    valuePositionLabels: [],
    ...extra
  };
}

/**
 * A coding with no codes yet, with the fields the Schemer gives a new base variable (`createBaseCodingVariable`).
 * Unlike there, the codes show rules and instructions, so that the pictures show both.
 */
function baseCoding(id, alias, extra = {}) {
  return {
    id,
    alias,
    label: '',
    sourceType: 'BASE',
    sourceParameters: { solverExpression: '', processing: [] },
    deriveSources: [],
    processing: [],
    fragmenting: '',
    codeModel: 'MANUAL_AND_RULES',
    manualInstruction: '',
    codes: [],
    page: '',
    ...extra
  };
}

function derivedCoding(id, alias, sourceType, deriveSources, extra = {}) {
  return {
    ...baseCoding(id, alias),
    sourceType,
    deriveSources,
    sourceParameters: { processing: [], solverExpression: '' },
    ...extra
  };
}

function code(id, type, score, rules = [], extra = {}) {
  return {
    id,
    type,
    label: '',
    score,
    manualInstruction: '',
    ruleSetOperatorAnd: false,
    ruleSets: rules.length ? [{ ruleOperatorAnd: false, rules }] : [],
    ...extra
  };
}

/**
 * The invented unit of the help: a task on the growth of plants, with a choice, a reason, a number, two cells of a
 * table and a button that gives no value, and two variables derived from them.
 */
function exampleUnit() {
  const variables = [
    variable('choice_1', 'auswahl', 'string', {
      values: [{ value: 'A', label: 'Licht' }, { value: 'B', label: 'Wasser' }, { value: 'C', label: 'Wärme' }]
    }),
    variable('text_1', 'begruendung'),
    variable('number_1', 'messung_tag3', 'integer'),
    variable('table_1', 'tabelle_z1', 'integer'),
    variable('table_2', 'tabelle_z2', 'integer'),
    variable('button_1', 'weiter_knopf', 'no-value')
  ];
  const codings = [
    baseCoding('choice_1', 'auswahl', {
      codes: [
        code(1, 'FULL_CREDIT', 1, [{ method: 'MATCH', parameters: ['A'] }]),
        code(0, 'RESIDUAL_AUTO', 0)
      ]
    }),
    baseCoding('text_1', 'begruendung', {
      label: 'Teilaufgabe b',
      page: '2',
      manualInstruction: '<p>Die Begründung nennt Licht als Ursache.</p>',
      codes: [
        code(1, 'FULL_CREDIT', 1, [], { manualInstruction: '<p>Licht wird als Ursache genannt.</p>' }),
        code(0, 'RESIDUAL', 0)
      ]
    }),
    baseCoding('number_1', 'messung_tag3', {
      codes: [
        code(1, 'FULL_CREDIT', 1, [{ method: 'NUMERIC_FULL_RANGE', parameters: ['4', '6'] }]),
        code(0, 'RESIDUAL_AUTO', 0)
      ]
    }),
    baseCoding('table_1', 'tabelle_z1'),
    baseCoding('table_2', 'tabelle_z2'),
    { ...baseCoding('button_1', 'weiter_knopf'), sourceType: 'BASE_NO_VALUE' },
    derivedCoding('d_1', 'wahl_mit_grund', 'CONCAT_CODE', ['choice_1', 'text_1']),
    derivedCoding('d_2', 'tabelle_summe', 'SUM_SCORE', [])
  ];
  return { variables, codings };
}

function startCommand({ variables, codings }, role = 'super', version = SCHEME_VERSION) {
  return {
    type: 'vosStartCommand',
    sessionId: 'help',
    variables,
    codingScheme: JSON.stringify({ version, variableCodings: codings }),
    codingSchemeType: `iqb@${version}`,
    schemerConfig: { role, directDownloadUrl: '' }
  };
}

/**
 * Embeds the Schemer in a frame of the given size, starts it with the unit, the role and the version of the coding
 * scheme, and returns the frame once it shows `ready`: by default the variables; a start that opens a dialog by
 * itself waits for that instead. `window.received` of the page collects what the Schemer sends to the host.
 */
async function openSchemer(page, {
  unit = exampleUnit(), role = 'super', width = PART_WIDTH, height = 640, version = SCHEME_VERSION,
  ready = '.var-list-entry'
} = {}) {
  const start = startCommand(unit, role, version);
  await page.setViewportSize({ width: Math.max(width, WHOLE_WIDTH) + 40, height: height + 260 });
  await page.route('**/help-host.html', route => route.fulfill({
    contentType: 'text/html; charset=utf-8',
    body: `<!doctype html><html><body style="margin:0">
      <iframe title="Schemer" src="/" style="border:0;width:${width}px;height:${height}px"></iframe>
      <script>
        window.received = [];
        addEventListener('message', event => {
          const frame = document.querySelector('iframe');
          if (event.source !== frame.contentWindow) return;
          window.received.push(event.data);
          if (event.data.type === 'vosReadyNotification') {
            frame.contentWindow.postMessage(${JSON.stringify(start)}, '*');
          }
        });
      </script>
    </body></html>`
  }));
  await page.goto('/help-host.html');
  const frame = page.frameLocator('iframe[title="Schemer"]');
  await expect(frame.locator(ready).first()).toBeVisible();
  return frame;
}

/** The frame of the host page, for a picture of the whole Schemer. */
function schemerFrame(page) {
  return page.locator('iframe[title="Schemer"]');
}

/** Moves the mouse away, so that no tooltip and no hover state shows in a screenshot. */
async function calm(page) {
  await page.mouse.move(0, 0);
  await page.waitForTimeout(300);
}

/** Where a picture of the running scene is saved, e.g. e2e/help-screenshots/codes/codes.png. */
function picturePath(name) {
  const scene = path.basename(test.info().file).replace(/\.help\.spec\.js$/, '');
  return path.join(screenshotDir, scene, `${name}.png`);
}

/**
 * Takes a screenshot of the element into the folder of the running scene, named for the help, e.g.
 * `variable-list.png`; a chapter shows it as `![…](variable-list.png)`.
 */
async function shoot(page, locator, name) {
  await calm(page);
  await locator.screenshot({ path: picturePath(name), animations: 'disabled' });
}

/**
 * Takes a screenshot of the area from the top of the first element to the bottom of the last, e.g. the heading of the
 * codes and the codes below it. Both must be visible in the frame without scrolling.
 */
async function shootArea(page, first, last, name) {
  await expect(first).toBeVisible();
  await expect(last).toBeVisible();
  await calm(page);
  const top = await first.boundingBox();
  const bottom = await last.boundingBox();
  const x = Math.min(top.x, bottom.x);
  const clip = {
    x,
    y: top.y,
    width: Math.max(top.x + top.width, bottom.x + bottom.width) - x,
    height: bottom.y + bottom.height - top.y
  };
  await page.screenshot({ path: picturePath(name), clip, animations: 'disabled' });
}

/** The dialog the Schemer shows on top, in its frame. */
function dialog(frame) {
  return frame.locator('mat-dialog-container').last();
}

/** Selects a variable in the list by its whole name, not by a part of it. */
async function select(frame, name) {
  await frame.locator('.var-list-entry', { hasText: new RegExp(`^\\s*${name}\\s*$`) }).click();
}

/** Opens the menu "Weitere Aktionen" and, with a label, chooses that entry. */
async function moreActions(frame, label) {
  await frame.locator('.var-list-buttons button').last().click();
  if (label) await frame.getByRole('menuitem', { name: label }).click();
}

/**
 * Waits for a dialog. A list of variables ticks the chosen variable only 500 ms after it opens
 * (SelectVariableDialogComponent): with `preselected`, until that tick shows; otherwise for that time, so that a
 * picture without a tick shows what the dialog does and not a moment too early.
 */
async function settledDialog(page, frame, { preselected = false } = {}) {
  await expect(dialog(frame)).toBeVisible();
  if (preselected) {
    await expect(dialog(frame).locator('mat-list-option[aria-selected="true"]').first()).toBeVisible();
  } else {
    await page.waitForTimeout(700);
  }
  return dialog(frame);
}

module.exports = {
  PART_WIDTH,
  WHOLE_WIDTH,
  variable,
  baseCoding,
  derivedCoding,
  code,
  exampleUnit,
  openSchemer,
  schemerFrame,
  calm,
  shoot,
  shootArea,
  dialog,
  settledDialog,
  select,
  moreActions
};
