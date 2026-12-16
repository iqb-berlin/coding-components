/* eslint-disable no-template-curly-in-string */
import { CodingFactory } from '@iqb/responses/coding-factory';
import { VariableCodingData } from '@iqbspecs/coding-scheme/coding-scheme.interface';
import { planSourceReferences, removeSource, renameCoding } from './source-references';

describe('source references across name changes', () => {
  const base = (id: string, alias: string) => ({ ...CodingFactory.createCodingVariable(id), alias });
  const formula = (deriveSources: string[], solverExpression: string): VariableCodingData => ({
    ...base('calc', 'Calc'), sourceType: 'SOLVER', deriveSources, sourceParameters: { processing: [], solverExpression }
  });

  it('rejects the entire rename when it would silently bind a missing source or formula', () => {
    [formula(['New'], '${Old}'), formula(['Old'], '${New}')].forEach(unresolved => {
      const target = base('a', 'Old');
      const codings = [target, unresolved];
      const snapshot = structuredClone(codings);
      expect(renameCoding(codings, target, 'New', { label: 'changed' })).toBeFalse();
      expect(codings).toEqual(snapshot);
    });
  });

  it('keeps ID precedence for lists and alias precedence for formulas including fragment policies', () => {
    const target = base('b', 'a');
    const calc = formula(['a', 'b'], '${ a[0]:0:INC }');
    expect(renameCoding([base('a', 'Alpha'), target, calc], target, 'Beta')).toBeTrue();
    expect(calc.deriveSources).toEqual(['a', 'b']);
    expect(calc.sourceParameters?.solverExpression).toBe('${ Beta[0]:0:INC }');
  });

  it('keeps the edited expression in the new namespace and rebinds untouched dependents', () => {
    const calc = { ...formula(['01'], '${01a} + 1'), alias: '01' };
    const child = { ...formula(['calc'], '${01} * 2'), id: 'child', alias: 'Child' };
    const codings = [base('01', '01a'), calc, child];
    expect(renameCoding(codings, calc, 'Total', {
      sourceParameters: { solverExpression: '${01} + 2' }
    })).toBeTrue();
    expect(calc.sourceParameters?.solverExpression).toBe('${01} + 2');
    expect(child.sourceParameters?.solverExpression).toBe('${Total} * 2');
  });

  it('accepts an omitted host base by exact ID and never treats imported text as a removal command', () => {
    const calc = formula(['a', ':remove'], '${a}');
    const plan = planSourceReferences([calc, base('a', 'Alpha')], [calc]);
    expect(plan.choices).toEqual([]);
    expect(plan.preview[0].deriveSources).toEqual(['a', ':remove']);
  });

  it('coalesces chosen sources and their aliases while retaining the original repetition and order', () => {
    const calc = formula(['Current', 'Keep', 'A', 'a', 'A'], '${Current}');
    const original = [base('a', 'A'), base('b', 'Keep'), calc];
    const plan = planSourceReferences([...original, base('c', 'Current')], original);
    plan.choices.forEach(choice => { choice.targetId = 'a'; });
    expect(plan.project().find(c => c.id === 'calc')?.deriveSources).toEqual(['a', 'Keep', 'a', 'a']);
    expect(calc.deriveSources).toEqual(['Current', 'Keep', 'A', 'a', 'A']);
  });

  it('requires one decision per ambiguous token in either order and retries from the original', () => {
    const a = base('a', 'Shared');
    const b = base('b', 'Shared');
    [[a, b], [b, a]].forEach(original => {
      const calc = formula(['Shared'], '${ Shared } + ${Shared[0]}');
      const plan = planSourceReferences([calc, base('a', 'Alpha'), base('b', 'Beta')], [...original, calc]);
      expect(plan.choices.map(c => c.kind)).toEqual(['source', 'formula']);
      plan.choices[0].targetId = removeSource;
      plan.choices[1].targetId = 'a';
      expect(plan.project()[0].deriveSources).toEqual(['a']);
      plan.choices[1].targetId = 'b';
      expect(plan.project()[0].deriveSources).toEqual(['b']);
      expect(plan.project()[0].sourceParameters?.solverExpression).toBe('${ Beta } + ${Beta[0]}');
      expect(calc.deriveSources).toEqual(['Shared']);
    });
  });
});
