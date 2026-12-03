import { CodingFactory, normalizeVariableInfoType } from '@iqb/responses';
import { VariableCodingData } from '@iqbspecs/coding-scheme/coding-scheme.interface';
import type { VariableInfoInput } from '@iqb/responses/variable-info';

export const parseVarListInput = (value: unknown): VariableInfoInput[] => {
  if (!value) return [];

  if (typeof value === 'string') {
    if (!value) return [];
    try {
      return JSON.parse(value) as VariableInfoInput[];
    } catch {
      return [];
    }
  }

  return value as VariableInfoInput[];
};

export const createBaseCoding = (variable: VariableInfoInput): VariableCodingData => {
  const coding = normalizeVariableInfoType(variable.type) === 'NO_VALUE' ?
    CodingFactory.createBaseCodingVariable(variable.id, 'BASE_NO_VALUE') :
    CodingFactory.createCodingVariable(variable.id);
  if (variable.alias) coding.alias = variable.alias;
  return coding;
};

// Existing mutable hosts observe activation edits in place. Frozen, sealed or
// getter-backed host data needs an editor-owned copy before any edits begin.
function isWritableRecord(value: object): boolean {
  const prototype = Object.getPrototypeOf(value);
  return (prototype === Array.prototype || prototype === Object.prototype || prototype === null) &&
    Object.isExtensible(value) &&
    Object.values(Object.getOwnPropertyDescriptors(value)).every(property => property.writable === true);
}

export function activateBaseVariableInfos(
  variables: VariableInfoInput[], targets: VariableCodingData[]
): VariableInfoInput[] {
  const targetIds = new Set(targets.map(coding => coding.id));
  const canEditInPlace = isWritableRecord(variables) &&
    variables.every(variable => !targetIds.has(variable.id) || isWritableRecord(variable));
  const result = canEditInPlace ? variables : [...variables];

  targets.forEach(coding => {
    const index = result.findIndex(variable => variable.id === coding.id);
    const existing = result[index];
    if (existing && normalizeVariableInfoType(existing.type) !== 'NO_VALUE') return;

    const referenceType = existing?.type || result[0]?.type;
    const activated: VariableInfoInput = {
      id: coding.id,
      alias: coding.alias || coding.id,
      type: referenceType && referenceType === referenceType.toUpperCase() ? 'STRING' : 'string',
      format: '',
      multiple: true,
      nullable: true,
      values: [],
      valuePositionLabels: []
    };
    if (!existing) result.push(activated);
    else if (canEditInPlace) Object.assign(existing, activated);
    else result[index] = { ...existing, ...activated };
  });
  return result;
}
