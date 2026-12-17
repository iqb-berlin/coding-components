/*
 * Builds the Schemer help (#309) from help/<language>/*.md into dist/help/: a page per chapter and language, one style
 * sheet, and the screenshots the help scenes took (`npm run help-screenshots`), which both languages share. Run by the
 * help workflow at a release; fails when a chapter shows a screenshot that is missing or too wide. A page shrinks a
 * screenshot that is wider than its column, and a click shows it at its own size.
 *
 * The navigation lists the chapters in the order of `chapters` in help/structure.json, the order they are read in.
 * scripts/help.test.js checks that both languages have the same chapters and name every label of the Schemer.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked } from 'marked';

const root = fileURLToPath(new URL('..', import.meta.url));
const helpDir = path.join(root, 'help');
const screenshotDir = path.join(root, 'e2e', 'help-screenshots');
const outDir = path.join(root, 'dist', 'help');

const { languages, chapters, labels } = JSON.parse(fs.readFileSync(path.join(helpDir, 'structure.json'), 'utf8'));
const layout = fs.readFileSync(path.join(helpDir, 'layout.html'), 'utf8');
const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).config.schemer_version;

/**
 * The widest a screenshot may be, in pixels. The studio shows a module's help in a floating window, 620 pixels wide at
 * first, which leaves a column of about 560. A wider picture is shrunk there until its text can hardly be read.
 *
 * A few pictures may take up to MAX_WIDE_DIALOG_WIDTH: the whole Schemer, whose list and coding stand side by side
 * only from 650 pixels on, and the dialogs the Schemer does not draw narrower without cutting them off. In the help
 * window they are shrunk, and a click shows them at their own size.
 */
const MAX_PICTURE_WIDTH = 560;
const MAX_WIDE_DIALOG_WIDTH = 1120;
const WIDE_DIALOGS = new Set([
  'schemer.png',
  'instruction-editor.png',
  'generate-single-choice.png',
  'generate-multiple-choice.png',
  'generate-number.png',
  'generate-text.png',
  'problems-dialog.png',
  'coding-scheme-dialog.png',
  'old-coding-dialog.png',
  'identifier-conflicts-dialog.png',
  'derived-conflict-edit.png'
]);

/** The size of a PNG, read from its header. */
function pngSize(file) {
  const header = Buffer.alloc(24);
  const descriptor = fs.openSync(file, 'r');
  try {
    fs.readSync(descriptor, header, 0, header.length, 0);
  } finally {
    fs.closeSync(descriptor);
  }
  return { width: header.readUInt32BE(16), height: header.readUInt32BE(20) };
}

function escapeHtml(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * The screenshots by file name, wherever the scenes put them below the folder (one folder per scene). A chapter names
 * a screenshot without its folder, so two scenes must not take one of the same name.
 */
function findScreenshots(dir) {
  const found = new Map();
  if (!fs.existsSync(dir)) return found;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true, recursive: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.png')) continue;
    // Dirent.path before Node 20.12.
    const file = path.join(entry.parentPath ?? entry.path, entry.name);
    if (found.has(entry.name)) {
      throw new Error(`Two scenes take the screenshot ${entry.name}: ${found.get(entry.name)} and ${file}`);
    }
    found.set(entry.name, file);
  }
  return found;
}

function readPage(language, name) {
  const file = path.join(helpDir, language, `${name}.md`);
  if (!fs.existsSync(file)) {
    throw new Error(`help/structure.json names the chapter ${name}; help/${language}/${name}.md is missing`);
  }
  const source = fs.readFileSync(file, 'utf8');
  const title = source.match(/^# (.+)$/m)?.[1]?.trim();
  if (!title) throw new Error(`help/${language}/${name}.md has no title (a line "# …")`);
  return { name, source, title };
}

function render(page, usedImages, screenshots) {
  const marked = new Marked({
    renderer: {
      image({ href, title, text }) {
        usedImages.add(href);
        const caption = title ? `<figcaption>${escapeHtml(title)}</figcaption>` : '';
        // The page compares the size a picture is shown at with its own to tell whether it was shrunk.
        const size = screenshots.has(href) ? pngSize(screenshots.get(href)) : undefined;
        const dimensions = size ? ` width="${size.width}" height="${size.height}"` : '';
        return `<figure><img src="../img/${encodeURI(href)}" alt="${escapeHtml(text)}"${dimensions} loading="lazy">` +
          `${caption}</figure>`;
      }
    }
  });
  return marked.parse(page.source);
}

function build() {
  const screenshots = findScreenshots(screenshotDir);
  const usedImages = new Set();
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(outDir, 'img'), { recursive: true });

  for (const language of languages) {
    const otherLanguage = languages.find(other => other !== language);
    const chapterPages = chapters.map(name => readPage(language, name));
    const pages = [readPage(language, 'index'), ...chapterPages];
    fs.mkdirSync(path.join(outDir, language), { recursive: true });
    for (const page of pages) {
      const nav = chapterPages
        .map(chapter => `      <li><a href="${chapter.name}.html"` +
          `${chapter.name === page.name ? ' aria-current="page"' : ''}>${escapeHtml(chapter.title)}</a></li>`)
        .join('\n');
      const replacements = {
        LANG: language,
        TITLE: escapeHtml(page.title),
        HELP_TITLE: escapeHtml(labels[language].help),
        VERSION_LABEL: labels[language].version,
        VERSION: version,
        OTHER_LANG: otherLanguage,
        OTHER_LANG_LABEL: labels[language].otherLanguage,
        PAGE: `${page.name}.html`,
        NAV_LABEL: labels[language].chapters,
        NAV: nav,
        ZOOM_LABEL: escapeHtml(labels[language].zoom),
        CONTENT: render(page, usedImages, screenshots)
      };
      const html = layout.replace(/%%([A-Z_]+)%%/g, (match, key) => {
        if (!(key in replacements)) throw new Error(`help/layout.html: unknown placeholder ${match}`);
        return replacements[key];
      });
      fs.writeFileSync(path.join(outDir, language, `${page.name}.html`), html);
    }
  }

  const missing = [...usedImages].filter(image => !screenshots.has(image));
  if (missing.length) {
    throw new Error(`Screenshots missing in e2e/help-screenshots: ${missing.join(', ')}. ` +
      'Take them with `npm run help-screenshots`.');
  }
  const tooWide = [...usedImages]
    .map(image => ({
      image,
      width: pngSize(screenshots.get(image)).width,
      max: WIDE_DIALOGS.has(image) ? MAX_WIDE_DIALOG_WIDTH : MAX_PICTURE_WIDTH
    }))
    .filter(({ width, max }) => width > max);
  if (tooWide.length) {
    throw new Error('Screenshots too wide for the help window of the studio: ' +
      `${tooWide.map(({ image, width, max }) => `${image} (${width} px, at most ${max})`).join(', ')}.`);
  }
  for (const image of usedImages) fs.copyFileSync(screenshots.get(image), path.join(outDir, 'img', image));
  fs.copyFileSync(path.join(helpDir, 'help.css'), path.join(outDir, 'help.css'));
  fs.writeFileSync(path.join(outDir, 'index.html'),
    `<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=${languages[0]}/">` +
    `<a href="${languages[0]}/">${escapeHtml(labels[languages[0]].help)}</a>\n`);
  console.log(`Help ${version}: ${languages.length} languages, ${usedImages.size} screenshots → dist/help`);
}

build();
