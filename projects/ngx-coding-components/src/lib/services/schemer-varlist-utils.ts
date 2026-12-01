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
