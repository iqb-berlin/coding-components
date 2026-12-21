import { CodingFactory } from '@iqb/responses';
import { DeriveConcatDelimiter, VariableCodingData } from '@iqbspecs/coding-scheme';
import { codeNumberDependents, indexCodings, sourceIds } from './derived-variable-sources';
import { usesImplicitZero } from './schemer-code-ops';

function otherCodeIds(source: VariableCodingData): Set<number> | undefined {
  const ids = new Set<number>();
  const known = source.codes?.every(code => {
    if (usesImplicitZero(code)) ids.add(0);
    else if (typeof code.id === 'number' && Number.isSafeInteger(code.id)) ids.add(code.id);
    else if (code.id !== 'INVALID') return false;
    return true;
  });
  return known ? ids : undefined;
}

// Evaluate the actual target rules. Even a zero-score result can supply a
// nonzero code number to the next derivation.
function zeroScoreCodes(target: VariableCodingData, values: Set<number | string>): Set<number> | undefined {
  const codes = new Set<number>();
  const sorted = target.sourceParameters?.processing?.includes('SORT');
  const safe = [...values].every(input => {
    const value = sorted && typeof input === 'string' ?
      input.split(DeriveConcatDelimiter).sort().join(DeriveConcatDelimiter) : input;
    const result = CodingFactory.code({ id: target.id, status: 'VALUE_CHANGED', value }, target);
    if (result.status !== 'CODING_COMPLETE' || result.score !== 0 ||
        typeof result.code !== 'number' || !Number.isSafeInteger(result.code)) return false;
    codes.add(result.code);
    return true;
  });
  return safe ? codes : undefined;
}

// Return the first scoring or unverifiable consumer. Resolve targets in
// dependency order, independent of their position in the editor.
export function unsafeFallbackTarget(
  edited: VariableCodingData,
  fallbackId: number,
  codings: VariableCodingData[]
): VariableCodingData | undefined {
  const pending = new Set(codeNumberDependents(edited, codings));
  if (!pending.size) return undefined;
  const ids = indexCodings(codings, 'id');
  if (pending.has(edited) || ids.get(edited.id) !== edited || !Number.isSafeInteger(fallbackId)) return edited;
  const aliases = indexCodings(codings, 'alias');
  const resolve = (ref: string) => (ids.has(ref) ? ids.get(ref) : aliases.get(ref));
  const outputs = new Map([[edited, new Set([fallbackId])]]);
  // Bound work on the editor thread, including cyclic or oversized imports.
  let budget = 4096;
  function evaluate(target: VariableCodingData) {
    const concat = target.sourceType === 'CONCAT_CODE';
    const partial = target.sourceParameters?.processing?.some(p => p.endsWith('_AS_ZERO_IF_PARTIAL'));
    let values = new Set<number | string>([concat ? '' : 0]);
    const refs = sourceIds(target.deriveSources);
    const complete = refs.length && refs.every(ref => {
      const source = resolve(ref);
      if (!source) return false;
      const affected = outputs.get(source);
      const numbers = affected ?? otherCodeIds(source);
      if (!numbers) return false;
      const choices = new Set<number | string>(numbers);
      if (partial && !affected) choices.add(concat ? 'x' : 0);
      budget -= values.size * choices.size;
      if (!choices.size || budget < 0) return false;
      const next = new Set<number | string>();
      values.forEach(prefix => choices.forEach(choice => {
        if (typeof prefix === 'string') {
          next.add(prefix ? prefix + DeriveConcatDelimiter + choice : String(choice));
        } else {
          next.add(prefix + Number(choice));
        }
      }));
      values = next;
      return values.size <= 256 && (concat || [...values].every(Number.isSafeInteger));
    });
    return complete ? zeroScoreCodes(target, values) : undefined;
  }

  // Process long chains without recursion or scanning the whole scheme at each step.
  const ready: VariableCodingData[] = [];
  const waiting = new Map<VariableCodingData, Set<VariableCodingData>>();
  const consumers = new Map<VariableCodingData, VariableCodingData[]>();
  pending.forEach(target => {
    const dependencies = new Set<VariableCodingData>();
    sourceIds(target.deriveSources).forEach(ref => {
      const source = resolve(ref);
      if (source && pending.has(source)) dependencies.add(source);
    });
    if (!dependencies.size) ready.push(target);
    waiting.set(target, dependencies);
    dependencies.forEach(source => {
      if (!consumers.has(source)) consumers.set(source, []);
      consumers.get(source)?.push(target);
    });
  });
  while (ready.length) {
    const target = ready.pop()!;
    const result = evaluate(target);
    if (!result) return target;
    outputs.set(target, result);
    pending.delete(target);
    consumers.get(target)?.forEach(consumer => {
      const dependencies = waiting.get(consumer)!;
      dependencies.delete(target);
      if (!dependencies.size) ready.push(consumer);
    });
  }
  // Any remaining targets are part of a cycle or depend on one.
  return pending.values().next().value;
}
