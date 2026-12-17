/*
 * Checks of the Schemer help (#309), run by `npm run test:help`: both languages have the same chapters, all of them
 * listed in help/structure.json and linked from the start page, and show the same screenshots; and every label the
 * Schemer offers in its lists and menus is named in the help of every language, or is listed in help/pending.json.
 * What the help says is left to review; these checks keep a new code type, rule, derivation method, processing option,
 * problem or menu entry, or a chapter written in one language only, from slipping through.
 */
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const helpDir = path.join(root, 'help');
const lib = path.join(root, 'projects/ngx-coding-components/src/lib');
const { languages, chapters } = JSON.parse(fs.readFileSync(path.join(helpDir, 'structure.json'), 'utf8'));
const pending = JSON.parse(fs.readFileSync(path.join(helpDir, 'pending.json'), 'utf8'));
const texts = JSON.parse(fs.readFileSync(path.join(root, 'projects/ngx-coding-components/translations/de.json'), 'utf8'));

function source(file) {
  return fs.readFileSync(path.join(lib, file), 'utf8');
}

/** The quoted words of the array literal assigned to `name` in a source file, in their order. */
function arrayOf(file, name) {
  const literal = source(file).match(new RegExp(`${name}(?::[^=]+)?=\\s*\\[([^\\]]*)\\]`))?.[1];
  assert.ok(literal, `${file}: no array ${name}`);
  return [...literal.matchAll(/'([A-Z_]+)'/g)].map(match => match[1]);
}

function text(key) {
  const value = key.split('.').reduce((node, part) => node?.[part], texts);
  assert.equal(typeof value, 'string', `translations/de.json has no text ${key}`);
  return value.trim();
}

/**
 * The labels the help has to name, by translation key: the code types of the bar that adds codes, the rule methods of
 * the rule menu, the derivation methods, the processing options, the problems the check reports and the entries of the
 * menu "Weitere Aktionen".
 */
function labelKeys() {
  const ruleList = 'var-coding/code-rules/code-rule-list.component.ts';
  const template = source('schemer/schemer.component.html');
  assert.ok(template.includes('#otherFunctions'), 'schemer/schemer.component.html: no menu #otherFunctions');
  const menu = template.split('#otherFunctions')[1].split('</mat-menu>')[0];
  // The problems the check of @iqb/responses reports, and those the Schemer adds itself, which have a text only.
  const validator = fs.readFileSync(
    path.join(root, 'node_modules/@iqb/responses/validation/validate-coding-scheme.js'), 'utf8'
  );
  const problems = new Set([
    ...[...validator.matchAll(/type: '([A-Z_]+)'/g)].map(match => match[1]),
    ...Object.keys(texts['coding-problem'])
  ]);
  return [
    ...arrayOf('services/schemer.service.ts', 'orderOfCodeTypes').map(type => `code.prompt.add-${type}`),
    ...['textRules', 'numericRules', 'booleanRules', 'blankRules']
      .flatMap(name => arrayOf(ruleList, name)).map(method => `rule.${method}`),
    ...arrayOf('var-coding/dialogs/edit-source-parameters-dialog.component.ts', 'sourceTypeList')
      .map(method => `derive-method.${method}`),
    ...arrayOf('var-coding/dialogs/edit-processing-dialog.component.ts', 'allProcessings')
      .map(option => `processing.${option}`),
    ...[...problems].map(problem => `coding-problem.${problem}`),
    ...[...menu.matchAll(/"(varList\.[a-z.-]+)"\s*\|\s*translate/g)].map(match => match[1])
  ];
}

/** The text outside code blocks, so that a "## " or "![…]" quoted as code is not taken for a heading or an image. */
function withoutCode(markdown) {
  return markdown.replace(/^```[\s\S]*?^```/gm, '');
}

function written(language) {
  return fs.readdirSync(path.join(helpDir, language))
    .filter(file => file.endsWith('.md') && file !== 'index.md')
    .map(file => file.replace(/\.md$/, ''))
    .sort();
}

function read(language, name) {
  return withoutCode(fs.readFileSync(path.join(helpDir, language, `${name}.md`), 'utf8'));
}

/**
 * Whether the help of a language names a label as a label: in italics, as the help writes what stands on the screen,
 * and not in bold.
 */
function names(language, label) {
  const help = ['index', ...written(language)].map(name => read(language, name)).join('\n').replace(/\s+/g, ' ');
  const escaped = label.replace(/\s+/g, ' ').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<!\\*)\\*${escaped}\\*(?!\\*)`).test(help);
}

describe('Schemer help (#309)', () => {
  it('reads the labels of the Schemer', () => {
    assert.ok(labelKeys().length > 40, `only ${labelKeys().length} labels found`);
  });

  it('lists every chapter in help/structure.json and writes it in every language', () => {
    assert.equal(new Set(chapters).size, chapters.length, 'help/structure.json names a chapter twice');
    for (const language of languages) {
      assert.deepEqual(written(language), [...chapters].sort(),
        `help/${language}/ does not hold exactly the chapters of help/structure.json`);
    }
  });

  it('gives every page exactly one title and the same number of sections in every language', () => {
    const count = (language, name) => read(language, name).match(/^## .+$/gm)?.length ?? 0;
    const [first, ...others] = languages;
    for (const name of ['index', ...chapters]) {
      for (const language of languages) {
        assert.equal(read(language, name).match(/^# .+$/gm)?.length, 1, `help/${language}/${name}.md needs one title`);
      }
      for (const language of others) {
        assert.equal(count(language, name), count(first, name), `${name}: sections differ from ${first}`);
      }
    }
  });

  it('shows the same screenshots in every language', () => {
    const images = (language, name) => [...read(language, name).matchAll(/!\[[^\]]*\]\(([^)\s]+)/g)]
      .map(match => match[1]);
    const [first, ...others] = languages;
    for (const name of ['index', ...chapters]) {
      for (const language of others) {
        assert.deepEqual(images(language, name), images(first, name), `${name}: screenshots differ from ${first}`);
      }
    }
  });

  it('links every chapter from the start page of every language', () => {
    for (const language of languages) {
      const index = read(language, 'index');
      for (const name of chapters) {
        assert.ok(index.includes(`](${name}.html)`), `help/${language}/index.md does not link ${name}.html`);
      }
    }
  });

  it('names every label of the Schemer in every language, or lists it in help/pending.json', () => {
    const keys = labelKeys();
    for (const key of pending) assert.ok(keys.includes(key), `help/pending.json lists ${key}, which the Schemer lacks`);
    for (const key of keys) {
      const label = text(key);
      const missing = languages.filter(language => !names(language, label));
      if (pending.includes(key)) {
        assert.ok(missing.length > 0, `${key} (*${label}*) is named in every language and still in help/pending.json`);
      } else {
        assert.deepEqual(missing, [], `${key} (*${label}*) is not named in italics, and not in help/pending.json`);
      }
    }
  });
});
