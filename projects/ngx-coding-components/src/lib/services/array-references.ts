import { normalizeVariableInfoType } from '@iqb/responses';
import type { VariableInfoInput } from '@iqb/responses/variable-info';
import type { VariableCodingData } from '@iqbspecs/coding-scheme/coding-scheme.interface';
import { indexSources, sourceIds } from './derived-variable-sources';

export function arrayRuleSets(coding: VariableCodingData) {
  return (coding.codes || []).flatMap(code => code.ruleSets || []).filter(set => set.valueArrayPos !== undefined);
}

// COPY_VALUE inherits the shape of its first source. Propagate known scalar
// shapes forward so even long chains and unresolved cycles are safe to inspect.
export function scalarCopiesWithArrayRules(
  codings: VariableCodingData[], variables: VariableInfoInput[], changedIds: string[]
) {
  const changed = new Set(changedIds);
  const { lookup } = indexSources(codings);
  const scalarBases = new Set(variables.filter(v => v.multiple === false &&
    normalizeVariableInfoType(v.type) !== 'NO_VALUE').map(v => v.id));
  const scalar = new Set<VariableCodingData>();
  const copies = new Map<string, VariableCodingData[]>();
  codings.forEach(coding => {
    if (coding.sourceType === 'COPY_VALUE') {
      const source = lookup(sourceIds(coding.deriveSources)[0]);
      if (!source) return;
      const children = copies.get(source.id) || [];
      children.push(coding);
      copies.set(source.id, children);
    } else if ((coding.sourceType === 'BASE' && scalarBases.has(coding.id)) ||
      ['CONCAT_CODE', 'SUM_CODE', 'SUM_SCORE', 'SOLVER', 'UNIQUE_VALUES'].includes(coding.sourceType)) {
      scalar.add(coding);
    }
  });

  const affected: VariableCodingData[] = [];
  scalar.forEach(source => {
    copies.get(source.id)?.forEach(copy => {
      scalar.add(copy);
      if (changed.has(source.id)) changed.add(copy.id);
      if (changed.has(copy.id) && arrayRuleSets(copy).length) affected.push(copy);
    });
  });
  return affected;
}
