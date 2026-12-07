import { VariableCodingData } from '@iqbspecs/coding-scheme/coding-scheme.interface';
import { indexSources, isSourceList } from './derived-variable-sources';

type Name = Pick<VariableCodingData, 'id' | 'alias'>;

// SOLVER resolves aliases first, then falls back to the technical ID.
const solverSourceId = (reference: string, codings: Name[]): string => (
  codings.find(coding => coding.alias === reference)?.id || reference
);

// Keep references bound across a rename. Interactive conflict repair also checks
// the flags to reject a proposed name that would bind a previously unresolved source.
export function preserveSourceReferences(result: VariableCodingData[], original: Name[], namespace: Name[] = result) {
  const { lookup: before } = indexSources(original);
  const { lookup: after } = indexSources(namespace);
  let derivationSourcesPreserved = true;
  result.forEach(coding => {
    if (!isSourceList(coding.deriveSources)) return;
    coding.deriveSources = coding.deriveSources.map(reference => {
      const sourceId = before(reference)?.id;
      if (after(reference)?.id === sourceId) return reference;
      if (sourceId && after(sourceId)?.id === sourceId) return sourceId;
      derivationSourcesPreserved = false;
      return reference;
    });
  });
  let referencesPreserved = true;
  result.forEach(coding => {
    if (coding.sourceType !== 'SOLVER' || typeof coding.sourceParameters?.solverExpression !== 'string') return;
    coding.sourceParameters.solverExpression = coding.sourceParameters.solverExpression
      .replace(/\$\{(\s*)([0-9A-Za-z_,-]+)([^{}]*)\}/g, (token, leading: string, reference: string, suffix: string) => {
        const sourceId = solverSourceId(reference, original);
        if (solverSourceId(reference, namespace) === sourceId) return token;
        const source = namespace.find(candidate => candidate.id === sourceId);
        const replacement = source && [source.alias, source.id].find(candidate => (
          candidate && solverSourceId(candidate, namespace) === sourceId
        ));
        if (!replacement) {
          referencesPreserved = false;
          return token;
        }
        return `\u0024{${leading}${replacement}${suffix}}`;
      });
  });
  return { derivationSourcesPreserved, referencesPreserved };
}

export function renameCoding(codings: VariableCodingData[], coding: VariableCodingData, alias: string) {
  if (coding.alias === alias) return;
  const original = codings.map(c => ({ id: c.id, alias: c.alias }));
  coding.alias = alias;
  preserveSourceReferences(codings, original);
}
