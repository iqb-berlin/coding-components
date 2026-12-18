import { CodingSchemeFactory, CodingSchemeProblem } from '@iqb/responses';
import { VariableCodingData } from '@iqbspecs/coding-scheme/coding-scheme.interface';
import {
  CYCLIC_DERIVATION_PROBLEM_TYPE,
  getCyclicDerivationProblems,
  validateCodingScheme
} from './coding-scheme-validation';

describe('coding scheme validation', () => {
  const derivedCoding = (
    id: string,
    deriveSources: string[],
    alias?: string
  ): VariableCodingData => ({
    id,
    alias,
    sourceType: 'SUM_SCORE',
    deriveSources
  } as VariableCodingData);

  it('flags hidden rules and locked scores in existing schemes without rewriting them', () => {
    const coding: VariableCodingData = {
      id: 'a',
      sourceType: 'BASE',
      codes: [
        { id: 1, type: 'NO_CREDIT', score: 1 },
        {
          id: 2, type: 'NO_CREDIT', score: 0, ruleSets: [{ rules: [{ method: 'IS_TRUE' }] }]
        },
        {
          id: 0, type: 'RESIDUAL', score: 0, ruleSets: [{ rules: [{ method: 'IS_FALSE' }] }]
        }
      ]
    };
    const original = JSON.stringify(coding);
    const problems = validateCodingScheme([{ id: 'a', type: 'boolean' }], [coding]);
    const conflicts = problems.filter(p => p.type === 'CODE_TYPE_CONFLICT');
    expect(conflicts.map(p => p.code)).toEqual(['1', '0']);
    expect(conflicts.every(p => !p.breaking)).toBeTrue();
    expect(JSON.stringify(coding)).toBe(original);
  });

  it('accepts a scored intended fallback and reports ambiguous imported codes by ID', () => {
    const coding: VariableCodingData = {
      id: 'a', sourceType: 'BASE', codes: [{ id: 11, type: 'INTENDED_INCOMPLETE', score: 2 }]
    };
    const validate = () => validateCodingScheme([{ id: 'a', type: 'boolean' }], [coding]);
    expect(validate().some(p => p.type === 'CODE_TYPE_CONFLICT')).toBeFalse();
    coding.codes = [
      { id: 'INVALID', type: 'RESIDUAL_AUTO' }, { id: 2, type: 'RESIDUAL_AUTO' },
      { id: 2, type: 'FULL_CREDIT' }, { id: 'INVALID', type: 'NO_CREDIT' }
    ];
    expect(validate().filter(p => p.type === 'DUPLICATE_CODE_ID').map(p => p.code)).toEqual(['2']);
    expect(validate()).toContain(jasmine.objectContaining({
      type: 'MULTIPLE_CLOSING_CODES', code: 'INVALID, 2', breaking: true
    }));
  });

  it('distinguishes an implicit zero conflict from a legacy text fallback without modifying imports', () => {
    const coding: VariableCodingData = {
      id: 'a',
      sourceType: 'BASE',
      codes: [
        { id: 0, type: 'NO_CREDIT' },
        { id: 'INTENDED_INCOMPLETE', type: 'FULL_CREDIT', ruleSets: [{ rules: [{ method: 'IS_TRUE' }] }] }
      ]
    };
    const validate = () => validateCodingScheme([{ id: 'a', type: 'boolean' }], [coding]);
    const original = JSON.stringify(coding);
    expect(validate()).toContain(jasmine.objectContaining({
      type: 'IMPLICIT_ZERO_CONFLICT', code: '0', breaking: true
    }));
    expect(JSON.stringify(coding)).toBe(original);
    coding.codes![1] = { id: 'INTENDED_INCOMPLETE', type: 'INTENDED_INCOMPLETE' };
    expect(validate().some(p => p.type === 'IMPLICIT_ZERO_CONFLICT')).toBeFalse();
  });

  it('should append cyclic derivation problems to factory validation problems', () => {
    const existingProblems: CodingSchemeProblem[] = [
      {
        type: 'SOURCE_MISSING',
        breaking: true,
        variableId: 'missing',
        variableLabel: ''
      }
    ];
    spyOn(CodingSchemeFactory, 'validate').and.returnValue(existingProblems);

    const problems = validateCodingScheme([], [
      derivedCoding('A', ['A'], 'AliasA')
    ]);

    expect(problems).toEqual([
      ...existingProblems,
      {
        type: CYCLIC_DERIVATION_PROBLEM_TYPE,
        breaking: true,
        variableId: 'AliasA',
        variableLabel: ''
      }
    ]);
  });

  it('should detect direct cyclic derivations', () => {
    const problems = getCyclicDerivationProblems([
      derivedCoding('A', ['A'])
    ]);

    expect(problems).toEqual([
      {
        type: CYCLIC_DERIVATION_PROBLEM_TYPE,
        breaking: true,
        variableId: 'A',
        variableLabel: ''
      }
    ]);
  });

  it('should detect all variables in an indirect cyclic derivation', () => {
    const problems = getCyclicDerivationProblems([
      { id: 'base', sourceType: 'BASE' } as VariableCodingData,
      derivedCoding('A', ['B']),
      derivedCoding('B', ['C']),
      derivedCoding('C', ['A']),
      derivedCoding('D', ['A'])
    ]);

    expect(problems.map(problem => problem.variableId)).toEqual([
      'A',
      'B',
      'C'
    ]);
    expect(problems.every(problem => problem.breaking)).toBeTrue();
    expect(problems.every(
      problem => problem.type === CYCLIC_DERIVATION_PROBLEM_TYPE
    )).toBeTrue();
  });

  it('should resolve unique aliases in derivation sources', () => {
    const problems = getCyclicDerivationProblems([
      derivedCoding('idA', ['AliasB'], 'AliasA'),
      derivedCoding('idB', ['AliasA'], 'AliasB')
    ]);

    expect(problems.map(problem => problem.variableId)).toEqual([
      'AliasA',
      'AliasB'
    ]);
  });

  it('should not report acyclic derivations', () => {
    const problems = getCyclicDerivationProblems([
      { id: 'base', sourceType: 'BASE' } as VariableCodingData,
      derivedCoding('A', ['base']),
      derivedCoding('B', ['A'])
    ]);

    expect(problems).toEqual([]);
  });
});
