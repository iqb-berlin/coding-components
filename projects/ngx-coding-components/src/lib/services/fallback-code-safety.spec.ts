import { CodeData, VariableCodingData } from '@iqbspecs/coding-scheme';
import { unsafeFallbackTarget } from './fallback-code-safety';

describe('unsafeFallbackTarget', () => {
  const source: VariableCodingData = { id: 'a', alias: 'item', sourceType: 'BASE' };
  const total = (): VariableCodingData => ({
    id: 'd',
    sourceType: 'SUM_CODE',
    deriveSources: ['item', 'b'],
    codes: [{
      id: 9, score: 4, ruleSets: [{ rules: [{ method: 'NUMERIC_MATCH', parameters: ['4'] }] }]
    }, { id: 0, type: 'RESIDUAL_AUTO', score: 0 }]
  });
  const check = (d: VariableCodingData, codes: CodeData[], id = 3) => !unsafeFallbackTarget(
    source, id, [source, { id: 'b', sourceType: 'BASE', codes }, d]
  );

  it('checks all other IDs, even for an alias, repeated sources and range rules', () => {
    const d = total();
    expect(check(d, [{ id: 2 }, { id: 3 }])).toBeTrue();
    expect(check(d, [{ id: 2 }, { id: 1 }])).toBeFalse();
    d.deriveSources = ['a', 'b', 'a'];
    expect(check(d, [{ id: 1 }, { id: 2 }])).toBeTrue();
    d.codes![0].ruleSets![0].rules = [{ method: 'NUMERIC_MIN', parameters: ['8'] }];
    expect(check(d, [{ id: 1 }, { id: 2 }])).toBeFalse();
  });

  it('includes implicit and partial zero and treats a scored residual as a collision', () => {
    const d = total();
    expect(check(d, [{ id: 2 }], 4)).toBeTrue();
    expect(check(d, [{ id: 2 }, { id: 'INTENDED_INCOMPLETE' }], 4)).toBeFalse();
    d.sourceParameters = { processing: ['TAKE_EMPTY_AS_ZERO_IF_PARTIAL'] };
    expect(check(d, [{ id: 2 }], 4)).toBeFalse();
    d.codes![1].score = -1;
    expect(check(d, [{ id: 2 }])).toBeFalse();
  });

  it('checks sorted and unsorted concatenations with the actual matching rules', () => {
    const d = total();
    d.sourceType = 'CONCAT_CODE';
    const set = d.codes![0].ruleSets![0];
    set.rules = [{ method: 'MATCH', parameters: ['1_2'] }];
    expect(check(d, [{ id: 1 }], 2)).toBeTrue();
    d.sourceParameters = { processing: ['SORT'] };
    expect(check(d, [{ id: 1 }], 2)).toBeFalse();
    d.sourceParameters = {};
    set.rules = [{ method: 'MATCH_REGEX', parameters: ['^[1-9]_[1-9]$'] }];
    expect(check(d, [{ id: 0 }], 2)).toBeTrue();
    expect(check(d, [{ id: 0 }, { id: 1 }], 2)).toBeFalse();
  });

  it('distinguishes partial x from implicit zero in a concatenation', () => {
    const d = total();
    d.sourceType = 'CONCAT_CODE';
    d.sourceParameters = { processing: ['TAKE_EMPTY_AS_ZERO_IF_PARTIAL'] };
    const set = d.codes![0].ruleSets![0];
    set.rules = [{ method: 'MATCH', parameters: ['3_0'] }];
    expect(check(d, [{ id: 1 }])).toBeTrue();
    expect(check(d, [{ id: 'INTENDED_INCOMPLETE' }])).toBeFalse();
    set.rules = [{ method: 'MATCH', parameters: ['3_x'] }];
    expect(check(d, [{ id: 1 }])).toBeFalse();
  });

  it('propagates only reachable zero-score IDs even in reverse dependency order', () => {
    const d = total();
    d.codes![0].score = 0;
    const e: VariableCodingData = {
      ...total(), id: 'e', deriveSources: ['d', 'a'], sourceType: 'CONCAT_CODE'
    };
    e.codes![0].ruleSets![0].rules = [{ method: 'MATCH', parameters: ['9_3'] }];
    const b: VariableCodingData = { id: 'b', sourceType: 'BASE', codes: [{ id: 2 }] };
    const scheme = [e, d, b, source];
    expect(unsafeFallbackTarget(source, 3, scheme)).toBeUndefined();
    b.codes!.push({ id: 1 });
    expect(unsafeFallbackTarget(source, 3, scheme)).toBe(e);
    d.deriveSources!.push('e');
    expect(unsafeFallbackTarget(source, 3, scheme)).toBeDefined();
  });

  it('rejects unknown, ambiguous, incomplete or excessively large combinations', () => {
    const d = total();
    expect(check(d, [])).toBeFalse();
    expect(check(d, [{ id: 1 }], 1.5)).toBeFalse();
    expect(check(d, [{ id: Number.MAX_SAFE_INTEGER }])).toBeFalse();
    expect(check(d, Array.from({ length: 300 }, (_, i) => ({ id: i + 10 })))).toBeFalse();
    expect(unsafeFallbackTarget(source, 3, [source, d, { id: 'b', sourceType: 'BASE', codes: [{ id: 2 }] },
      { id: 'other', alias: 'item', sourceType: 'BASE' }])).toBe(d);
    d.codes!.pop();
    expect(check(d, [{ id: 2 }])).toBeFalse();
  });

  it('keeps a shared answer consistent across aliases and rejects only reachable awards', () => {
    const b: VariableCodingData = {
      id: 'b', alias: 'second', sourceType: 'BASE', codes: [{ id: 1 }, { id: 2 }]
    };
    const d = total();
    d.codes![0].score = 0;
    const e: VariableCodingData = { ...total(), id: 'e', deriveSources: ['second', 'd'] };
    const rule = e.codes![0].ruleSets![0].rules[0];
    // d emits 9 only for b=1. It cannot be paired with b=2.
    rule.parameters = ['11'];
    const scheme = [e, b, d, source];
    expect(unsafeFallbackTarget(source, 3, scheme)).toBeUndefined();
    rule.parameters = ['10'];
    expect(unsafeFallbackTarget(source, 3, scheme)).toBe(e);
    e.sourceType = 'CONCAT_CODE';
    rule.method = 'MATCH';
    rule.parameters = ['2_9'];
    expect(unsafeFallbackTarget(source, 3, scheme)).toBeUndefined();
    rule.parameters = ['1_9'];
    expect(unsafeFallbackTarget(source, 3, scheme)).toBe(e);
  });

  it('distinguishes partial statuses when two sums read the same source', () => {
    const b: VariableCodingData = { id: 'b', sourceType: 'BASE', codes: [{ id: 2 }] };
    const d = total();
    d.codes![0].score = 0;
    d.sourceParameters = { processing: ['TAKE_DISPLAYED_AS_ZERO_IF_PARTIAL'] };
    const e: VariableCodingData = { ...total(), id: 'e', deriveSources: ['d', 'b'] };
    e.codes![0].ruleSets![0].rules[0].parameters = ['9'];
    e.sourceParameters = { processing: ['TAKE_EMPTY_AS_ZERO_IF_PARTIAL'] };
    expect(unsafeFallbackTarget(source, 4, [source, b, d, e])).toBeUndefined();
    e.sourceParameters.processing!.push('TAKE_DISPLAYED_AS_ZERO_IF_PARTIAL');
    expect(unsafeFallbackTarget(source, 4, [source, b, d, e])).toBe(e);
  });

  it('tracks a shared source through an unedited branch without rejecting its own score', () => {
    const b: VariableCodingData = { id: 'b', sourceType: 'BASE', codes: [{ id: 1 }, { id: 2 }] };
    const t: VariableCodingData = { id: 't', sourceType: 'BASE', codes: [{ id: 0 }] };
    const d = total();
    d.codes![0].score = 0;
    const side: VariableCodingData = { ...total(), id: 'side', deriveSources: ['b', 't'] };
    side.codes![0].id = 2;
    side.codes![0].ruleSets![0].rules[0].parameters = ['2'];
    side.codes![1].id = 1;
    const e: VariableCodingData = { ...total(), id: 'e', deriveSources: ['d', 'side'] };
    const scheme = [e, d, b, t, source, side];
    const rule = e.codes![0].ruleSets![0].rules[0];
    rule.parameters = ['11'];
    expect(unsafeFallbackTarget(source, 3, scheme)).toBeUndefined();
    rule.parameters = ['10'];
    expect(unsafeFallbackTarget(source, 3, scheme)).toBe(e);
    // Independent choices in a side branch must still be considered.
    side.deriveSources = ['independent', 't'];
    scheme.push({ ...b, id: 'independent' });
    rule.parameters = ['11'];
    expect(unsafeFallbackTarget(source, 3, scheme)).toBe(e);
  });

  it('joins two branches on the same intermediate result', () => {
    const b: VariableCodingData = { id: 'b', sourceType: 'BASE', codes: [{ id: 1 }, { id: 2 }] };
    const d = total();
    d.codes![0].score = 0;
    const branch = (id: string): VariableCodingData => ({
      id,
      sourceType: 'SUM_CODE',
      deriveSources: ['d'],
      codes: [{ id: 1, score: 0, ruleSets: [{ rules: [{ method: 'NUMERIC_MATCH', parameters: ['9'] }] }] },
        { id: 0, type: 'RESIDUAL_AUTO', score: 0 }]
    });
    const e: VariableCodingData = { ...total(), id: 'e', deriveSources: ['left', 'right'] };
    const scheme = [source, b, e, branch('left'), branch('right'), d];
    const rule = e.codes![0].ruleSets![0].rules[0];
    rule.parameters = ['1'];
    expect(unsafeFallbackTarget(source, 3, scheme)).toBeUndefined();
    rule.parameters = ['2'];
    expect(unsafeFallbackTarget(source, 3, scheme)).toBe(e);
  });

  it('keeps partial contributions when a parallel sum has only displayed sources', () => {
    const b: VariableCodingData = { id: 'b', sourceType: 'BASE', codes: [{ id: 1 }, { id: 2 }] };
    const t: VariableCodingData = { id: 't', sourceType: 'BASE', codes: [{ id: 0 }] };
    const d = total();
    d.codes![0].score = 0;
    d.codes![0].ruleSets![0].rules[0].parameters = ['3'];
    d.sourceParameters = { processing: ['TAKE_DISPLAYED_AS_ZERO_IF_PARTIAL'] };
    const side: VariableCodingData = { ...total(), id: 'side', deriveSources: ['b', 't'] };
    side.codes![1].id = 1;
    const e: VariableCodingData = { ...total(), id: 'e', deriveSources: ['d', 'side'] };
    e.codes![0].ruleSets![0].rules[0].parameters = ['9'];
    const scheme = [source, b, d, side, t, e];
    expect(unsafeFallbackTarget(source, 3, scheme)).toBeUndefined();
    // b and t are both DISPLAYED. Only d has a completed input, so it
    // emits 9 while the side sum stays DISPLAYED and can contribute 0.
    e.sourceParameters = d.sourceParameters;
    expect(unsafeFallbackTarget(source, 3, scheme)).toBe(e);
    // The side sum cannot be NOT_REACHED if b was DISPLAYED. Nor can
    // it be DISPLAYED when b has a regular code and d therefore emits 0.
    e.sourceParameters = { processing: ['TAKE_NOT_REACHED_AS_ZERO_IF_PARTIAL'] };
    expect(unsafeFallbackTarget(source, 3, scheme)).toBeUndefined();
    e.sourceParameters = d.sourceParameters;
    e.codes![0].ruleSets![0].rules[0].parameters = ['0'];
    expect(unsafeFallbackTarget(source, 3, scheme)).toBeUndefined();
    d.sourceParameters = { processing: ['TAKE_NOT_REACHED_AS_ZERO_IF_PARTIAL'] };
    e.sourceParameters = d.sourceParameters;
    e.codes![0].ruleSets![0].rules[0].parameters = ['9'];
    expect(unsafeFallbackTarget(source, 3, scheme)).toBe(e);
  });

  it('evaluates derived values and treats unknown raw operands as unverifiable', () => {
    const b: VariableCodingData = { id: 'b', sourceType: 'BASE', codes: [{ id: 1 }] };
    const d = total();
    d.codes![0].score = 0;
    const copy: VariableCodingData = {
      id: 'c', sourceType: 'COPY_VALUE', deriveSources: ['d'], codes: [{ id: 2, type: 'RESIDUAL_AUTO', score: 0 }]
    };
    const e: VariableCodingData = {
      ...total(),
      id: 'e',
      sourceType: 'SOLVER',
      deriveSources: ['c', 'd'],
      // eslint-disable-next-line no-template-curly-in-string
      sourceParameters: { solverExpression: '${c} + ${d}', processing: [] }
    };
    const scheme = [source, b, d, e, copy];
    // Both operands have value 4, although their codes are 2 and 9.
    expect(unsafeFallbackTarget(source, 3, scheme)).toBeUndefined();
    e.codes![0].ruleSets![0].rules[0].parameters = ['8'];
    expect(unsafeFallbackTarget(source, 3, scheme)).toBe(e);
    e.sourceType = 'UNIQUE_VALUES';
    e.sourceParameters = {};
    e.codes![0].ruleSets![0].rules = [{ method: 'IS_FALSE' }];
    expect(unsafeFallbackTarget(source, 3, scheme)).toBe(e);
    e.codes![0].ruleSets![0].rules = [{ method: 'IS_TRUE' }];
    expect(unsafeFallbackTarget(source, 3, scheme)).toBeUndefined();
    e.deriveSources = ['b', 'd'];
    expect(unsafeFallbackTarget(source, 3, scheme)).toBe(e);
    e.deriveSources = ['a', 'd'];
    expect(unsafeFallbackTarget(source, 3, scheme)).toBe(e);
  });

  it('limits total work even when every individual sum has just one possible value', () => {
    const chain = Array.from({ length: 4097 }, (_, index): VariableCodingData => ({
      id: String(index),
      sourceType: 'SUM_CODE',
      deriveSources: [index ? String(index - 1) : 'a'],
      codes: [{ id: 0, type: 'RESIDUAL_AUTO', score: 0 }]
    }));
    expect(unsafeFallbackTarget(source, 1, [source, ...chain.slice(0, 100).reverse()])).toBeUndefined();
    expect(unsafeFallbackTarget(source, 1, [source, ...chain.reverse()])?.id).toBe('4096');
  });
});
