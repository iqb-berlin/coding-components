import { VariableCodingData } from '@iqbspecs/coding-scheme/coding-scheme.interface';
import {
  analyzeDerivedSources, indexSources, isSourceList, sourceIds
} from './derived-variable-sources';

type Name = Pick<VariableCodingData, 'id' | 'alias'>;

export const unsafeRename = 'Der Name würde Quell- oder Formelverweise verändern. Bitte wähle einen anderen Namen.';
export const removeSource = ':remove';

export interface SourceChoice {
  coding: VariableCodingData;
  kind: 'source' | 'formula';
  reference: string;
  targetId: string;
}

// Compare both namespaces before committing any edits. A newly unique alias
// alone tells us nothing about the meaning of an imported reference.
export function planSourceReferences(
  codings: VariableCodingData[], original: Name[], namespace: Name[] = codings,
  options: { transfers?: ReadonlyMap<string, string>; editedFormula?: VariableCodingData } = {}
) {
  const { transfers, editedFormula } = options;
  const before = indexSources(original);
  const after = indexSources(namespace);
  const decisions = new Map<string, SourceChoice>();

  function solverName(id: string): string | undefined {
    const target = after.ids.get(id);
    return target ? [target.alias, id].find(name => name && after.solver(name)?.id === id) : undefined;
  }

  function resolve(coding: VariableCodingData, reference: string, kind: SourceChoice['kind']): string | undefined {
    const formula = kind === 'formula';
    let old = formula ? before.solver(reference) : before.lookup(reference);
    const current = formula ? after.solver(reference) : after.lookup(reference);
    if (transfers && formula && old === null) {
      // During orphan recovery several candidates can share a name. Only
      // disambiguate if exactly one of them is a declared technical source.
      const declared = new Set(sourceIds(coding.deriveSources));
      const matches = original.filter(c => c.alias === reference && declared.has(c.id));
      if (matches.length === 1) [old] = matches;
    }
    // A host can supply an omitted base coding by its exact technical ID.
    if (old === undefined && current?.id === reference) return reference;
    if (old === undefined && !current) return reference;
    if (old) {
      const id = transfers?.get(old.id) || old.id;
      if (!formula && transfers?.has(old.id)) return id;
      if (current?.id === id) return reference;
      const replacement = formula ? solverName(id) : after.ids.get(id)?.id;
      if (replacement) return replacement;
      // Starting empty must leave a visibly missing source, even when the
      // replacement base reuses its alias.
      if (transfers && !after.ids.has(id) && !(formula ? after.solver(id) : after.lookup(id))) {
        return current ? id : reference;
      }
    }
    const key = JSON.stringify([coding.id, kind, reference]);
    if (!decisions.has(key)) {
      decisions.set(key, {
        coding, kind, reference, targetId: ''
      });
    }
    const { targetId } = decisions.get(key)!;
    if (!targetId) return reference;
    if (formula) return solverName(targetId);
    return targetId === removeSource ? undefined : targetId;
  }

  function projectSources(coding: VariableCodingData, sources: string[], targets?: Set<string>): string[] {
    if (!transfers && !targets) return sources.flatMap(ref => resolve(coding, ref, 'source') ?? []);
    const originalCounts = new Map<string, number>();
    const resolvedCounts = new Map<string, number>();
    const result: string[] = [];
    sources.forEach(ref => {
      const name = resolve(coding, ref, 'source');
      if (name === undefined) return;
      const id = after.lookup(name)?.id;
      const target = id && targets?.has(id) ? id : name;
      // Preserve existing repetitions. Only different original sources that
      // converge on a target share a slot in its score.
      const originalSource = before.lookup(ref)?.id ?? ref;
      const count = (originalCounts.get(originalSource) || 0) + 1;
      originalCounts.set(originalSource, count);
      if (count > (resolvedCounts.get(target) || 0)) {
        result.push(target);
        resolvedCounts.set(target, count);
      }
    });
    return result;
  }

  // Always project from the input, so a rejected choice or a retry cannot
  // mutate the live scheme or rewrite a previously substituted token.
  function project(): VariableCodingData[] {
    const chosenTargets = new Map<VariableCodingData, Set<string>>();
    decisions.forEach(({ coding, targetId }) => {
      if (!targetId || targetId === removeSource) return;
      const targets = chosenTargets.get(coding) || new Set<string>();
      targets.add(targetId);
      chosenTargets.set(coding, targets);
    });
    const result = codings.map(coding => {
      const updated = { ...coding };
      if (isSourceList(coding.deriveSources)) {
        updated.deriveSources = projectSources(coding, coding.deriveSources, chosenTargets.get(coding));
      }
      const expression = coding.sourceParameters?.solverExpression;
      if (coding !== editedFormula && coding.sourceType === 'SOLVER' && typeof expression === 'string') {
        const solverExpression = expression.replace(/\$\{(\s*)([0-9A-Za-z_,-]+)([^{}]*)\}/g,
          (token, space: string, ref: string, suffix: string) => {
            const name = resolve(coding, ref, 'formula');
            if (!name) throw new Error('Ambiguous SOLVER target');
            return `\u0024{${space}${name}${suffix}}`;
          });
        if (solverExpression !== expression) {
          updated.sourceParameters = { ...coding.sourceParameters, solverExpression };
        }
      }
      return updated;
    });
    if (!decisions.size) return result;
    const byId = new Map(result.map(c => [c.id, c]));
    decisions.forEach(({ coding, kind, targetId }) => {
      if (kind !== 'formula' || !targetId) return;
      const updated = byId.get(coding.id)!;
      const sources = updated.deriveSources ?? [];
      if (!isSourceList(sources)) return;
      if (!sources.includes(targetId)) updated.deriveSources = [...sources, targetId];
    });
    return result;
  }

  function introducesCycle(updated: VariableCodingData[]): boolean {
    const { cycleGroupById } = analyzeDerivedSources(updated);
    return [...decisions.values()].some(({ coding, targetId }) => {
      const group = cycleGroupById.get(coding.id);
      if (group === undefined || group !== cycleGroupById.get(targetId)) return false;
      // Only a new edge within a cyclic component introduces a cycle.
      return !sourceIds(coding.deriveSources).some(ref => before.lookup(ref)?.id === targetId);
    });
  }

  const preview = project();
  return {
    preview, choices: [...decisions.values()], project, solverName, introducesCycle
  };
}

// Editor renames must be atomic, including changes made in the source dialog.
export function renameCoding(
  codings: VariableCodingData[], coding: VariableCodingData, alias: string,
  changes: Partial<VariableCodingData> = {}
): boolean {
  if (coding.alias === alias) {
    Object.assign(coding, changes);
    return true;
  }
  const updated = { ...coding, ...changes, alias };
  const result = codings.map(c => (c === coding ? updated : c));
  // The dialog already tests a newly entered expression with the new alias.
  // Only existing expressions still refer to the old namespace.
  const formulaChanged = updated.sourceType === 'SOLVER' && (coding.sourceType !== 'SOLVER' ||
    updated.sourceParameters?.solverExpression !== coding.sourceParameters?.solverExpression);
  const plan = planSourceReferences(result, codings, result, { editedFormula: formulaChanged ? updated : undefined });
  if (plan.choices.length) return false;
  Object.assign(coding, updated);
  plan.preview.forEach((entry, i) => Object.assign(codings[i], entry));
  return true;
}
