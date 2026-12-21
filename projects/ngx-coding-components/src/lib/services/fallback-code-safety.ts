import type { Response } from '@iqbspecs/response/response.interface';
import { CodingFactory, CodingSchemeFactory } from '@iqb/responses';
import { DeriveConcatDelimiter, deriveMethodsFromValue, VariableCodingData } from '@iqbspecs/coding-scheme';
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

// Keep the choice index for sources used more than once. Two paths reaching
// the same target must agree on every answer they have in common.
type Bindings = ReadonlyMap<string, number | string>;
interface Choice {
  code: number | 'x';
  response?: Response;
  partial?: string;
  bindings: Bindings;
}

function joinBindings(left: Bindings, right: Bindings): Bindings | undefined {
  if (!right.size) return left;
  if (!left.size) return right;
  if ([...right].some(([id, choice]) => left.has(id) && left.get(id) !== choice)) return undefined;
  return new Map([...left, ...right]);
}

type Input = number | string | Response[];
interface Combination {
  input: Input;
  bindings: Bindings;
}

function append(input: Input, choice: Choice): Input | undefined {
  // A base code does not determine the raw answer. Never substitute its ID
  // for a missing operand in a formula, copy or uniqueness check.
  if (Array.isArray(input)) return choice.response && [...input, choice.response];
  if (typeof input === 'string') {
    return input ? input + DeriveConcatDelimiter + choice.code : String(choice.code);
  }
  const sum = input + Number(choice.code);
  return Number.isSafeInteger(sum) ? sum : undefined;
}

function combine(previous: Combination[], choices: Choice[], sharedId?: string): Combination[] | undefined {
  const next = new Map<string, Combination>();
  const valid = choices.every((choice, index) => {
    const assigned = sharedId === undefined ? choice.bindings :
      new Map(choice.bindings).set(sharedId, choice.partial ?? index);
    return previous.every(({ input, bindings }) => {
      const joined = joinBindings(bindings, assigned);
      if (!joined) return true;
      const value = append(input, choice);
      if (value === undefined) return false;
      // Collapse equal sums only when they represent the same shared answers.
      next.set(JSON.stringify([value, ...joined]), { input: value, bindings: joined });
      return next.size <= 256;
    });
  });
  return valid ? [...next.values()] : undefined;
}

function zeroScoreCodes(
  target: VariableCodingData,
  sources: VariableCodingData[],
  combinations: Combination[]
): Choice[] | undefined {
  const outputs: Choice[] = [];
  const sorted = target.sourceParameters?.processing?.includes('SORT');
  const safe = combinations.every(({ input, bindings }) => {
    let derived: Response;
    if (Array.isArray(input)) {
      derived = CodingSchemeFactory.deriveValue(sources, target, input);
      if (derived.status !== 'VALUE_CHANGED') return false;
    } else {
      const value = sorted && typeof input === 'string' ?
        input.split(DeriveConcatDelimiter).sort().join(DeriveConcatDelimiter) : input;
      derived = { id: target.id, status: 'VALUE_CHANGED', value };
    }
    const result = CodingFactory.code(derived, target);
    if (result.status !== 'CODING_COMPLETE' || result.score !== 0 ||
        typeof result.code !== 'number' || !Number.isSafeInteger(result.code)) return false;
    outputs.push({ code: result.code, response: result, bindings });
    return true;
  });
  return safe ? outputs : undefined;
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
  const outputs = new Map<VariableCodingData, Choice[]>([[edited, [{ code: fallbackId, bindings: new Map() }]]]);
  const shared = new Set<VariableCodingData>();
  const seen = new Set<VariableCodingData>();
  // Bound work on the editor thread, including cyclic or oversized imports.
  let budget = 4096;
  function evaluate(target: VariableCodingData) {
    const concat = target.sourceType === 'CONCAT_CODE';
    const partials = target.sourceParameters?.processing?.filter(p => p.endsWith('_AS_ZERO_IF_PARTIAL')) ?? [];
    const byValue = deriveMethodsFromValue.includes(target.sourceType);
    const sources: VariableCodingData[] = [];
    const emptyCodeValue = concat ? '' : 0;
    let combinations: Combination[] = [{ input: byValue ? [] : emptyCodeValue, bindings: new Map() }];
    const refs = sourceIds(target.deriveSources);
    const complete = refs.length && refs.every(ref => {
      const source = resolve(ref);
      if (!source || ids.get(source.id) !== source) return false;
      sources.push(source);
      let choices = outputs.get(source);
      if (!choices) {
        if (byValue) return false;
        const numbers = otherCodeIds(source);
        if (!numbers) return false;
        choices = [...numbers].map(code => ({ code, bindings: new Map() }));
        // An empty answer and an unreached answer cannot occur together.
        choices.push(...partials.map(partial => ({
          code: concat ? 'x' as const : 0, partial, bindings: new Map()
        })));
      }
      budget -= combinations.length * choices.length;
      if (!choices.length || budget < 0) return false;
      const next = combine(combinations, choices, shared.has(source) ? source.id : undefined);
      if (!next?.length) return false;
      combinations = next;
      return true;
    });
    return complete ? zeroScoreCodes(target, sources, combinations) : undefined;
  }

  // Process long chains without recursion or scanning the whole scheme at each step.
  const ready: VariableCodingData[] = [];
  const waiting = new Map<VariableCodingData, Set<VariableCodingData>>();
  const consumers = new Map<VariableCodingData, VariableCodingData[]>();
  pending.forEach(target => {
    const dependencies = new Set<VariableCodingData>();
    sourceIds(target.deriveSources).forEach(ref => {
      const source = resolve(ref);
      if (!source) return;
      if (seen.has(source)) shared.add(source);
      seen.add(source);
      if (pending.has(source)) dependencies.add(source);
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
