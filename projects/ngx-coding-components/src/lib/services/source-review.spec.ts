/* eslint-disable no-template-curly-in-string */
import type { VariableCodingData } from '@iqbspecs/coding-scheme/coding-scheme.interface';
import { planSourceReferences, removeSource } from './source-references';
import { SourceReview } from './source-review';

describe('source review', () => {
  const base = (id: string, alias = id): VariableCodingData => ({ id, alias, sourceType: 'BASE' });
  const copy = (id: string, ref: string): VariableCodingData => ({
    id,
    sourceType: 'COPY_VALUE',
    deriveSources: [ref],
    codes: [{ id: 1, ruleSets: [{ rules: [], valueArrayPos: 0 }, { rules: [], valueArrayPos: 'ANY' }] }]
  });

  it('rejects state targets for both source and formula choices, including stale base codings', () => {
    const original: VariableCodingData[] = [
      base('a'), { ...base('state'), sourceType: 'BASE_NO_VALUE' }, base('stale'),
      {
        id: 'calc', sourceType: 'SOLVER', deriveSources: ['New'], sourceParameters: { solverExpression: '${New}' }
      }
    ];
    const plan = planSourceReferences([base('a', 'New'), ...original.slice(1)], original);
    const review = new SourceReview(plan, [
      { id: 'a', type: 'INTEGER' }, { id: 'state', type: 'no-value' }, { id: 'stale', type: 'NO_VALUE' }
    ], original, () => true);
    expect(review.targets.map(t => t.id)).toEqual(['a', 'calc']);
    expect(plan.choices.map(c => c.kind)).toEqual(['source', 'formula']);
    plan.choices.forEach(choice => review.choose(choice, 'a'));
    plan.choices.forEach(choice => {
      expect(review.canSelect(choice, 'state')).toBeFalse();
      expect(review.canSelect(choice, 'stale')).toBeFalse();
      review.choose(choice, 'state');
      expect(review.resolve()).toBeNull();
      review.choose(choice, 'a');
    });
    expect(review.resolve()?.at(-1)?.deriveSources).toEqual(['a']);
  });

  it('distinguishes an omitted list of host variables from an explicitly empty or incomplete list', () => {
    const original = [base('a'), base('b'), copy('copy', 'New')];
    const plan = planSourceReferences([base('a', 'New'), ...original.slice(1)], original);
    const choice = plan.choices[0];
    const omitted = new SourceReview(plan, undefined, original, () => true);
    const empty = new SourceReview(plan, [], original, () => true);
    const subset = new SourceReview(plan, [{ id: 'a', type: 'STRING' }], original, () => true);
    expect(omitted.canSelect(choice, 'a')).toBeTrue();
    expect(omitted.canSelect(choice, 'b')).toBeTrue();
    expect(empty.canSelect(choice, 'a')).toBeFalse();
    expect(subset.canSelect(choice, 'a')).toBeTrue();
    expect(subset.canSelect(choice, 'b')).toBeFalse();
  });

  function setup() {
    const original: VariableCodingData[] = [
      base('multi', 'Old'), base('single'), base('unknown'), copy('copy', 'New'), copy('child', 'copy'),
      copy('other', 'single'), copy('loop', 'loop'), { id: 'sum', sourceType: 'SUM_SCORE', deriveSources: ['multi'] }
    ];
    const plan = planSourceReferences([base('multi', 'New'), ...original.slice(1)], original);
    let editable = true;
    const review = new SourceReview(plan, [
      { id: 'multi', type: 'STRING', multiple: true }, { id: 'single', type: 'STRING', multiple: false },
      { id: 'unknown', type: 'STRING' }
    ], original, () => editable);
    return {
      review, original, choice: plan.choices[0], lock: () => { editable = false; }
    };
  }

  it('removes array positions only on confirmed scalar copies and their dependents', () => {
    ['single', 'sum'].forEach(target => {
      const { review, original, choice } = setup();
      const before = structuredClone(original);
      review.choose(choice, target);
      expect(review.resolve()).toBeNull();
      expect(review.pendingArrayRemoval).toEqual(['copy', 'child']);
      expect(original).toEqual(before);
      const updated = review.resolve(true)!;
      expect(updated[3].deriveSources).toEqual([target]);
      expect(updated[3].codes?.[0].ruleSets).toEqual([{ rules: [] }, { rules: [] }]);
      expect(updated[4].codes).toEqual(updated[3].codes);
      expect(updated.slice(5)).toEqual(before.slice(5));
      expect(original).toEqual(before);
    });
  });

  it('discards confirmation on reselection and preserves rules for multiple, unknown or removed sources', () => {
    ['multi', 'unknown', removeSource].forEach(target => {
      const { review, original, choice } = setup();
      review.choose(choice, 'single');
      expect(review.resolve()).toBeNull();
      review.choose(choice, target);
      expect(review.pendingArrayRemoval).toEqual([]);
      const updated = review.resolve()!;
      expect(updated[3].codes).toEqual(original[3].codes);
      expect(updated[4]).toEqual(original[4]);
    });
  });

  it('checks write access again before removing array positions', () => {
    const { review, choice, lock } = setup();
    review.choose(choice, 'single');
    expect(review.resolve()).toBeNull();
    lock();
    expect(review.resolve(true)).toBeNull();
  });
});
