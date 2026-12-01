import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import ts from 'typescript';

const expectTypeChecks = (source, consumer, resolution) => {
  const program = ts.createProgram([source], {
    noEmit: true,
    strict: true,
    skipLibCheck: false,
    target: ts.ScriptTarget.ES2022,
    module: resolution === 'NodeNext' ? ts.ModuleKind.NodeNext : ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind[resolution]
  });
  const errors = ts.getPreEmitDiagnostics(program)
    .filter(diagnostic => diagnostic.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, ts.formatDiagnosticsWithColorAndContext(errors, {
    getCanonicalFileName: file => file,
    getCurrentDirectory: () => consumer,
    getNewLine: () => '\n'
  }));
};

const npm = (args, cwd) => {
  const result = spawnSync('npm', args, { cwd, encoding: 'utf8', timeout: 120000 });
  assert.equal(result.error, undefined, result.error?.message);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return result.stdout;
};

const pack = (name, destination) => {
  const [tarball] = JSON.parse(npm(['pack', '--ignore-scripts', '--json', '--pack-destination', destination],
    resolve('dist', name)));
  return `file:${join(destination, tarball.filename)}`;
};

const runConsumer = (source, cwd) => {
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', source], { cwd, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
};

for (const resolution of ['Bundler', 'NodeNext']) {
  test(`public codebook types support ${resolution} consumers`, async () => {
    const consumer = await mkdtemp(join(tmpdir(), 'codebook-type-consumer-'));
    try {
      const scope = join(consumer, 'node_modules', '@iqb');
      await mkdir(scope, { recursive: true });
      await symlink(resolve('dist/ngx-coding-components'), join(scope, 'ngx-coding-components'), 'dir');
      const source = join(consumer, 'consumer.mts');
      await writeFile(source, `
        import { CodebookGenerator } from '@iqb/ngx-coding-components/codebook-generator';
        import type { CodeBookContentSetting, UnitPropertiesForCodebook }
          from '@iqb/ngx-coding-components/codebook-models';
        const units: UnitPropertiesForCodebook[] = [{ id: 1, key: 'U', name: 'Typed consumer',
          variables: [{ id: 'V', type: 'string', format: '', multiple: false, nullable: false,
            values: [], valuePositionLabels: [] }] }];
        const options: CodeBookContentSetting = { exportFormat: 'json', missingsProfile: '',
          hasOnlyManualCoding: false, hasClosedVars: false, hasOnlyVarsWithCodes: true,
          hasDerivedVars: true, hasGeneralInstructions: true, codeLabelToUpper: false,
          showScore: true, hideItemVarRelation: false };
        const output: Promise<Blob> = CodebookGenerator.generateCodebook(units, options, []);
        void output;
      `);
      expectTypeChecks(source, consumer, resolution);
    } finally {
      await rm(consumer, { recursive: true, force: true });
    }
  });
}

test('packed public Angular entry points support strict Bundler consumers', async () => {
  const consumer = await mkdtemp(join(tmpdir(), 'packed-ui-type-consumer-'));
  try {
    const library = JSON.parse(await readFile('dist/ngx-coding-components/package.json', 'utf8'));
    const lock = JSON.parse(await readFile('package-lock.json', 'utf8'));
    const editorTarball = pack('ngx-coding-components', consumer);
    const codebookTarball = pack('codebook-generator', consumer);
    // Use the host versions tested by this checkout, including one consistent Angular major.
    const peers = Object.fromEntries(Object.keys(library.peerDependencies)
      .filter(name => !name.startsWith('@tiptap/') && !['ngx-tiptap', 'prosemirror-state'].includes(name))
      .map(name => [name, lock.packages[`node_modules/${name}`].version]));
    await writeFile(join(consumer, 'package.json'), JSON.stringify({
      name: 'packed-ui-type-consumer', private: true, type: 'module',
      dependencies: { ...peers, [library.name]: editorTarball, '@iqb/codebook-generator': codebookTarball }
    }));
    npm(['install', '--ignore-scripts', '--no-audit', '--no-fund'], consumer);
    runConsumer(`
      import assert from 'node:assert/strict';
      import { createRequire } from 'node:module';
      import '@angular/compiler';
      const require = createRequire(import.meta.url);
      require.resolve('@tiptap/core');
      require.resolve('ngx-tiptap');
      for (const entry of ['codebook-generator', 'codebook-export', 'translations']) {
        const original = await import('@iqb/ngx-coding-components/' + entry);
        const standalone = await import('@iqb/codebook-generator/' + entry);
        assert.deepEqual(Object.keys(original), Object.keys(standalone));
        for (const key of Object.keys(standalone)) assert.equal(original[key], standalone[key]);
      }
      assert.equal(require('@iqb/ngx-coding-components/codebook-generator').CodebookGenerationError,
        require('@iqb/codebook-generator').CodebookGenerationError);
    `, consumer);
    const source = join(consumer, 'consumer.mts');
    await writeFile(source, `
      import { SchemerComponent } from '@iqb/ngx-coding-components';
      import { CodebookExportComponent } from '@iqb/ngx-coding-components/codebook-export';
      import { CodebookGenerator } from '@iqb/ngx-coding-components/codebook-generator';
      import type { UnitSelectionItem } from '@iqb/ngx-coding-components/codebook-models';
      import * as translations from '@iqb/ngx-coding-components/translations';
      import type { MatTableDataSource } from '@angular/material/table';
      const exportForm = null! as CodebookExportComponent;
      const dataSource: MatTableDataSource<UnitSelectionItem> = exportForm.dataSource;
      void [SchemerComponent, CodebookGenerator, translations, dataSource];
    `);
    expectTypeChecks(source, consumer, 'Bundler');
  } finally {
    await rm(consumer, { recursive: true, force: true });
  }
});

test('a Node host installs and runs the standalone package without the editor or Angular', async () => {
  const consumer = await mkdtemp(join(tmpdir(), 'packed-codebook-consumer-'));
  try {
    await writeFile(join(consumer, 'package.json'), JSON.stringify({
      private: true, type: 'module', dependencies: { '@iqb/codebook-generator': pack('codebook-generator', consumer) }
    }));
    npm(['install', '--ignore-scripts', '--no-audit', '--no-fund'], consumer);
    const lock = JSON.parse(await readFile(join(consumer, 'package-lock.json'), 'utf8'));
    for (const path of Object.keys(lock.packages)) {
      assert.doesNotMatch(path, /node_modules\/(?:@angular\/|@tiptap\/|prosemirror-|ngx-tiptap$|@iqb\/(?:mathlive|ngx-coding-components)$)/);
    }
    runConsumer(`
      import assert from 'node:assert/strict';
      import { createRequire } from 'node:module';
      import { CodebookGenerator } from '@iqb/codebook-generator';
      import * as alias from '@iqb/codebook-generator/codebook-generator';
      import '@iqb/codebook-generator/codebook-models';
      const require = createRequire(import.meta.url);
      assert.equal(CodebookGenerator, alias.CodebookGenerator);
      const cjs = require('@iqb/codebook-generator/codebook-generator');
      assert.equal(cjs.CodebookGenerator, require('@iqb/codebook-generator').CodebookGenerator);
      for (const generator of [CodebookGenerator, cjs.CodebookGenerator]) {
        const json = await generator.generateCodebook([], { exportFormat: 'json' }, []);
        assert.deepEqual(JSON.parse(await json.text()), []);
        const docx = await generator.generateCodebook([], { exportFormat: 'docx' }, []);
        assert.equal(Buffer.from(await docx.arrayBuffer()).readUInt32BE(), 0x504b0304);
      }
    `, consumer);
  } finally {
    await rm(consumer, { recursive: true, force: true });
  }
});

test('an Angular host type-checks and loads the packed codebook UI without editor peers', async () => {
  const consumer = await mkdtemp(join(tmpdir(), 'packed-codebook-angular-'));
  try {
    const lock = JSON.parse(await readFile('package-lock.json', 'utf8'));
    const angularHost = ['@angular/common', '@angular/compiler', '@angular/core', '@angular/forms',
      '@angular/material', '@angular/cdk', '@angular/platform-browser', '@ngx-translate/core', 'rxjs'];
    const dependencies = Object.fromEntries(angularHost.map(name => [name, lock.packages[`node_modules/${name}`].version]));
    dependencies['@iqb/codebook-generator'] = pack('codebook-generator', consumer);
    await writeFile(join(consumer, 'package.json'), JSON.stringify({ private: true, type: 'module', dependencies }));
    npm(['install', '--ignore-scripts', '--no-audit', '--no-fund'], consumer);
    const installed = JSON.parse(await readFile(join(consumer, 'package-lock.json'), 'utf8'));
    for (const path of Object.keys(installed.packages)) {
      assert.doesNotMatch(path, /node_modules\/(?:@tiptap\/|prosemirror-|ngx-tiptap$|@iqb\/(?:mathlive|ngx-coding-components)$)/);
    }
    const source = join(consumer, 'consumer.mts');
    await writeFile(source, `
      import { CodebookExportComponent } from '@iqb/codebook-generator/codebook-export';
      import { NgxCodingComponentsTranslateLoader } from '@iqb/codebook-generator/translations';
      import type { UnitSelectionItem } from '@iqb/codebook-generator/codebook-models';
      const units: UnitSelectionItem[] = new CodebookExportComponent().availableUnits;
      void [units, NgxCodingComponentsTranslateLoader];
    `);
    expectTypeChecks(source, consumer, 'Bundler');
    runConsumer(`
      import assert from 'node:assert/strict';
      import '@angular/compiler';
      import { firstValueFrom } from 'rxjs';
      import { CodebookExportComponent } from '@iqb/codebook-generator/codebook-export';
      import { NgxCodingComponentsTranslateLoader } from '@iqb/codebook-generator/translations';
      assert.equal(typeof CodebookExportComponent, 'function');
      assert.ok((await firstValueFrom(new NgxCodingComponentsTranslateLoader().getTranslation())).codebook);
    `, consumer);
  } finally {
    await rm(consumer, { recursive: true, force: true });
  }
});
