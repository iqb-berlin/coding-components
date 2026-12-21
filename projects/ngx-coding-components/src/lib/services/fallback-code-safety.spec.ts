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
