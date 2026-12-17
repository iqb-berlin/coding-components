import type { VariableInfoInput } from '@iqb/responses/variable-info';
import type { VariableCodingData } from '@iqbspecs/coding-scheme/coding-scheme.interface';
import { indexSources, sourceIds } from '@ngx-coding-components/services/derived-variable-sources';
import { remapSolverExpression } from '@ngx-coding-components/services/orphan-coding-resolution';
import { createBaseCoding } from '@ngx-coding-components/services/schemer-varlist-utils';

export interface PendingSource {
  id: string;
  name: string;
  references: string[];
}

export function prepareHostSources(stored: VariableCodingData[], variables: VariableInfoInput[]) {
  const pending: PendingSource[] = [];
  if (!variables.length) {
    return {
      editorVariables: variables, codings: stored, sources: stored, pending
    };
  }
  const before = indexSources(stored);
  const hostIds = new Set(variables.map(v => v.id));
  const unresolved = new Set<string>();
  const bases = new Set<string>();
  const current = stored.map(coding => {
    if (coding.sourceType === 'BASE' || coding.sourceType === 'BASE_NO_VALUE') bases.add(coding.id);
    const refs = sourceIds(coding.deriveSources);
    if (!refs.length) return coding;
    // Resolve in the stored scheme before a new host ID or alias can shadow an old alias.
    const deriveSources = refs.map(ref => {
      const source = before.lookup(ref);
      if (source) return source.id;
      // Only a genuinely absent base can be supplied by an exact host ID.
      if (source === null || !hostIds.has(ref)) unresolved.add(ref);
      return ref;
    });
    return { ...coding, deriveSources };
  });

  // Keep the existing ID fallback for a reused alias, provided it will not
  // introduce a duplicate display name and prevent the editor from opening.
  const names = new Set(variables.map(v => String(v.alias || v.id).toUpperCase()));
  stored.filter(c => !bases.has(c.id) || !hostIds.has(c.id))
    .forEach(c => names.add(String(c.alias || c.id).toUpperCase()));
  const editorVariables = unresolved.size ? variables.map(v => (
    v.alias && unresolved.has(v.alias) && !names.has(v.id.toUpperCase()) ? { ...v, alias: v.id } : v
  )) : variables;
  const aliases = new Map(editorVariables.map(v => [v.id, v.alias || v.id]));
  const codings = current.map(coding => {
    if (coding.sourceType !== 'BASE' && coding.sourceType !== 'BASE_NO_VALUE') return coding;
    const alias = aliases.get(coding.id);
    return alias && alias !== coding.alias ? { ...coding, alias } : coding;
  });
  // Match each stored base once, retaining activated types and exposing duplicate IDs.
  editorVariables.filter(v => !bases.delete(v.id)).forEach(v => codings.push(createBaseCoding(v)));

  const after = indexSources(codings);
  const sources = codings.map(coding => {
    // An ambiguous alias can become unique when a base is renamed. Its original
    // meaning is still unknown. Omit the whole branch until the sources are reviewed.
    const references = sourceIds(coding.deriveSources).filter(ref => unresolved.has(ref) && after.lookup(ref));
    if (references.length) {
      pending.push({ id: coding.id, name: coding.alias || coding.id, references: [...new Set(references)] });
      return { ...coding, deriveSources: [] };
    }
    return coding;
  });
  return {
    editorVariables, codings, sources, pending
  };
}

export function syncSolverExpressions(stored: VariableCodingData[], codings: VariableCodingData[]) {
  // SOLVER uses aliases before IDs, unlike deriveSources.
  codings.forEach(coding => {
    const params = coding.sourceParameters;
    if (coding.sourceType !== 'SOLVER' || typeof params?.solverExpression !== 'string') return;
    const expression = remapSolverExpression(params.solverExpression, stored, codings);
    if (expression !== null) coding.sourceParameters = { ...params, solverExpression: expression };
  });
}
