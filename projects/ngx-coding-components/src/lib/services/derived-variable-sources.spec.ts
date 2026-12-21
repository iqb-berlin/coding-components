import { VariableCodingData } from '@iqbspecs/coding-scheme/coding-scheme.interface';
import { analyzeDerivedSources, codeNumberDependents, dependentCodings } from './derived-variable-sources';
import { validateCodingScheme } from './coding-scheme-validation';

const base = (id: string, alias?: string): VariableCodingData => ({ id, alias, sourceType: 'BASE' });
const derived = (id: string, ...deriveSources: string[]): VariableCodingData => ({
  id, sourceType: 'SUM_SCORE', deriveSources
});

describe('derived variable source reporting', () => {
  it('protects direct code consumers by ID and legacy alias, respecting technical ID precedence', () => {
    const source = base('a', 'old');
    const concat: VariableCodingData = { ...derived('concat', 'b', 'a'), sourceType: 'CONCAT_CODE' };
    const sum: VariableCodingData = { ...derived('sum', 'old'), sourceType: 'SUM_CODE' };
    const codings = [source, base('b'), concat, sum, derived('scores', 'a'), derived('other', 'concat')];
    expect(codeNumberDependents(source, codings)).toEqual([concat, sum]);
    expect(codeNumberDependents(source, [...codings, base('old')])).toEqual([concat]);
    expect(codeNumberDependents(concat, codings)).toEqual([]);
    expect(sum.deriveSources).toEqual(['old']);
  });

  it('resolves unique aliases and nested sources in first occurrence order, preferring technical IDs', () => {
    const codings = [derived('total', 'b', 'part', 'a'), derived('part', 'ALIAS', 'b'),
      base('a', 'ALIAS'), base('b'), base('collision', 'b')];
    expect(analyzeDerivedSources(codings).derivedVariables).toEqual([
      { id: 'total', basedOn: ['b', 'a'] }, { id: 'part', basedOn: ['a', 'b'] }
    ]);
  });

  it('follows values only after a code has contributed to a derivation', () => {
    const source = base('a');
    const direct: VariableCodingData = { ...derived('direct', 'a'), sourceType: 'COPY_VALUE' };
    const sum: VariableCodingData = { ...derived('sum', 'a'), sourceType: 'SUM_CODE', alias: 'old' };
    const copy: VariableCodingData = { ...derived('copy', 'old'), sourceType: 'COPY_VALUE' };
    const solver: VariableCodingData = { ...derived('solver', 'copy'), sourceType: 'SOLVER' };
    const concat: VariableCodingData = { ...derived('concat', 'solver'), sourceType: 'CONCAT_CODE' };
    const codings = [source, direct, concat, solver, copy, sum];
    expect(codeNumberDependents(source, codings)).toEqual([concat, solver, copy, sum]);
    expect(codeNumberDependents(sum, codings)).toEqual([]);
  });

  it('omits incomplete mappings and their dependents and distinguishes a valid empty result', () => {
    const codings = [base('x', 'dup'), base('y', 'dup'), { id: 's', sourceType: 'BASE_NO_VALUE' } as VariableCodingData,
      derived('empty', 's'), derived('missing', 'x', 'gone'), derived('invalid', 'missing', 's'),
      derived('ambiguous', 'dup'), derived('a', 'x', 'b'), derived('b', 'a'), derived('noRefs'),
      derived('ok', 'empty', 'y')];
    expect(analyzeDerivedSources(codings).derivedVariables).toEqual([
      { id: 'empty', basedOn: [] }, { id: 'ok', basedOn: ['y'] }
    ]);
    const problems = validateCodingScheme([], codings);
    expect(problems).toContain(jasmine.objectContaining({ type: 'AMBIGUOUS_SOURCE', variableId: 'ambiguous' }));
    expect(problems).toContain(jasmine.objectContaining({ type: 'SOURCE_MISSING', variableId: 'missing' }));
    expect(problems).toContain(jasmine.objectContaining({ type: 'CYCLIC_DERIVATION', variableId: 'a' }));
  });

  it('warns once for every dependent even across cycles, missing siblings and aliases', () => {
    const codings = [
      base('a', 'answer'), base('b', 'other'), derived('direct', 'answer', 'a'),
      derived('nested', 'direct', 'gone'), derived('cycle', 'nested', 'cycle'), derived('ok', 'other')
    ];
    expect(dependentCodings(codings, 'a').map(c => c.id)).toEqual(['direct', 'nested', 'cycle']);
    expect(dependentCodings(codings, 'b').map(c => c.id)).toEqual(['ok']);
    expect(dependentCodings(codings, 'gone')).toEqual([]);
  });

  it('reports every overlapping cycle member, including finished branches, but excludes dependents', () => {
    const codings = [
      derived('dependent', 'a', 'ok'), derived('a', 'b', 'c'), { ...derived('b', 'a'), alias: 'branch' },
      derived('c', 'branch', 'ok'), derived('self', 'self'), derived('ok', 'answer'), base('answer')
    ];
    [codings, [...codings].reverse()].forEach(order => {
      expect(analyzeDerivedSources(order).derivedVariables).toEqual([{ id: 'ok', basedOn: ['answer'] }]);
      const problems = validateCodingScheme([{ id: 'answer', type: 'STRING' }], order);
      expect(problems.filter(p => p.type === 'CYCLIC_DERIVATION').map(p => p.variableId).sort())
        .toEqual(['a', 'branch', 'c', 'self']);
    });
  });

  it('rejects malformed imported lists and their dependents without changing other mappings or the input', () => {
    [{}, 17, 'a', ['a', null], { length: -1 }, ['']].forEach(deriveSources => {
      const codings: VariableCodingData[] = JSON.parse(JSON.stringify([
        base('a'), { ...derived('bad'), deriveSources }, derived('dependent', 'bad', 'a'), derived('ok', 'a')
      ]));
      expect(analyzeDerivedSources(codings).derivedVariables).toEqual([{ id: 'ok', basedOn: ['a'] }]);
      const problems = validateCodingScheme([{ id: 'a', type: 'STRING' }], codings);
      expect(problems).toContain(jasmine.objectContaining({ type: 'SOURCE_MISSING', variableId: 'bad' }));
      expect(codings[1].deriveSources as unknown).toEqual(deriveSources);
    });
  });

  it('resolves a legacy alias for reporting without rewriting the scheme passed to coding validation', () => {
    const codings = [base('a', 'alias'), derived('d', 'alias')];
    expect(analyzeDerivedSources(codings).derivedVariables).toEqual([{ id: 'd', basedOn: ['a'] }]);
    validateCodingScheme([{ id: 'a', type: 'STRING' }], codings);
    expect(codings[1].deriveSources).toEqual(['alias']);
  });
});
