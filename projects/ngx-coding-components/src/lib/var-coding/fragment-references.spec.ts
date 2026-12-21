import { VariableCodingData } from '@iqbspecs/coding-scheme/coding-scheme.interface';
import { lostSolverFragments } from './fragment-references';

describe('lostSolverFragments', () => {
  const source: VariableCodingData = {
    id: 'a', alias: 'length', sourceType: 'BASE', fragmenting: '(a)(b)'
  };
  const solver = (id: string, solverExpression: string): VariableCodingData => ({
    id, sourceType: 'SOLVER', deriveSources: ['a'], sourceParameters: { processing: [], solverExpression }
  });

  it('reports affected formulas once, including aliases, ID references and fallback policies', () => {
    const codings = [
      // eslint-disable-next-line no-template-curly-in-string -- literal SOLVER tokens
      source, solver('strict', '${a[0]}'),
      // eslint-disable-next-line no-template-curly-in-string -- literal SOLVER tokens
      { ...solver('d', '${ length[ 1 ]:0:INC} + ${a[1]}'), alias: 'sum' },
      // eslint-disable-next-line no-template-curly-in-string -- literal SOLVER tokens
      solver('scalar', '${a}'), solver('unrelated', '${aa[1]}'), solver('alreadyMissing', '${a[2]}')
    ];
    expect(lostSolverFragments(source, codings, 2)).toBe('');
    expect(lostSolverFragments(source, codings, 1)).toBe('sum');
    expect(lostSolverFragments(source, codings, 0)).toBe('strict, sum');
  });

  it('resolves a shadowed ID to the alias used by Responses', () => {
    const other = { ...source, id: 'b', alias: 'a' };
    // eslint-disable-next-line no-template-curly-in-string -- literal SOLVER tokens
    const codings = [source, other, solver('d', '${a[0]}')];
    expect(lostSolverFragments(source, codings, 0)).toBe('');
    expect(lostSolverFragments(other, codings, 0)).toBe('d');
  });
});
