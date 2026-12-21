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

// Responses propagates DISPLAYED or NOT_REACHED through a sum or
// concatenation only when all its inputs have that same status. INVALID
// with an empty value can also arise from mixed inputs.
function partialBindings(choices: Choice[], partial: string): Bindings {
  const bindings = new Map<string, string>();
  if (partial !== 'TAKE_EMPTY_AS_ZERO_IF_PARTIAL') {
    choices.forEach(choice => choice.bindings.forEach((_, id) => bindings.set(id, partial)));
  }
  return bindings;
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

function evaluateCombinations(
  target: VariableCodingData,
  sources: VariableCodingData[],
  combinations: Combination[],
  requireZeroScore: boolean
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
    if (result.status !== 'CODING_COMPLETE' || (requireZeroScore && result.score !== 0) ||
        typeof result.code !== 'number' || !Number.isSafeInteger(result.code)) return false;
    outputs.push({ code: result.code, response: result, bindings });
    return true;
  });
  return safe ? outputs : undefined;
}

// An unchanged sum can read the same answer as an affected sum. Trace their
// inputs back to the fork, then include just the paths from shared sources.
// Unrelated branches can still be represented by their available code IDs.
function evaluationPlan(
  affected: Set<VariableCodingData>,
  edited: VariableCodingData,
  resolve: (ref: string) => VariableCodingData | null | undefined
) {
  const candidates = new Set(affected);
  const consumers = new Map<VariableCodingData, VariableCodingData[]>();
  const shared = new Set<VariableCodingData>();
  candidates.forEach(target => {
    sourceIds(target.deriveSources).forEach(ref => {
      const source = resolve(ref);
      if (!source || source === edited) return;
      if (consumers.has(source)) shared.add(source);
      else consumers.set(source, []);
      consumers.get(source)!.push(target);
      if (source.sourceType === 'SUM_CODE' || source.sourceType === 'CONCAT_CODE') candidates.add(source);
    });
  });
  const pending = new Set(affected);
  const paths = new Set(shared);
  paths.forEach(source => {
    consumers.get(source)?.forEach(target => {
      if (affected.has(target)) return;
      pending.add(target);
      paths.add(target);
    });
  });
  return { pending, consumers, shared };
}

// Return the first scoring or unverifiable consumer. Resolve targets in
// dependency order, independent of their position in the editor.
export function unsafeFallbackTarget(
  edited: VariableCodingData,
  fallbackId: number,
  codings: VariableCodingData[]
): VariableCodingData | undefined {
  const affected = new Set(codeNumberDependents(edited, codings));
  if (!affected.size) return undefined;
  const ids = indexCodings(codings, 'id');
  if (affected.has(edited) || ids.get(edited.id) !== edited || !Number.isSafeInteger(fallbackId)) return edited;
  const aliases = indexCodings(codings, 'alias');
  const resolve = (ref: string) => (ids.has(ref) ? ids.get(ref) : aliases.get(ref));
  const outputs = new Map<VariableCodingData, Choice[]>([[edited, [{ code: fallbackId, bindings: new Map() }]]]);
  const { pending, consumers, shared } = evaluationPlan(affected, edited, resolve);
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
      if (byValue && !affected.has(source)) return false;
      let choices = outputs.get(source);
      if (!choices) {
        const numbers = otherCodeIds(source);
        if (!numbers) return false;
        choices = [...numbers].map(code => ({ code, bindings: new Map() }));
      }
      // An unchanged branch may itself be DISPLAYED or NOT_REACHED even
      // when the edited branch has a completed result. Keep its partials
      // local to this target, including when its ordinary codes were computed.
      if (partials.length && source !== edited && !affected.has(source)) {
        const ordinary = choices;
        choices = ordinary.concat(partials.map(partial => ({
          code: concat ? 'x' as const : 0, partial, bindings: partialBindings(ordinary, partial)
        })));
      }
      budget -= combinations.length * choices.length;
      if (!choices.length || budget < 0) return false;
      const next = combine(combinations, choices, shared.has(source) ? source.id : undefined);
      if (!next?.length) return false;
      combinations = next;
      return true;
    });
    return complete ? evaluateCombinations(target, sources, combinations, affected.has(target)) : undefined;
  }

  // Process long chains without recursion or scanning the whole scheme at each step.
  const ready: VariableCodingData[] = [];
  const waiting = new Map<VariableCodingData, Set<VariableCodingData>>();
  pending.forEach(target => {
    const dependencies = new Set<VariableCodingData>();
    sourceIds(target.deriveSources).forEach(ref => {
      const source = resolve(ref);
      if (source && pending.has(source)) dependencies.add(source);
    });
    if (!dependencies.size) ready.push(target);
    waiting.set(target, dependencies);
  });
  while (ready.length) {
    const target = ready.pop()!;
    const result = evaluate(target);
    if (!result) return target;
    outputs.set(target, result);
    pending.delete(target);
    consumers.get(target)?.forEach(consumer => {
      const dependencies = waiting.get(consumer);
      if (dependencies?.delete(target) && !dependencies.size) ready.push(consumer);
    });
  }
  // Any remaining targets are part of a cycle or depend on one.
  return pending.values().next().value;
}
