import { CodingSchemeFactory, CodingSchemeProblem } from '@iqb/responses';
import { VariableCodingData } from '@iqbspecs/coding-scheme/coding-scheme.interface';
import type { VariableInfoInput } from '@iqb/responses/variable-info';

import { analyzeDerivedSources } from './derived-variable-sources';

export const CYCLIC_DERIVATION_PROBLEM_TYPE = 'CYCLIC_DERIVATION';

export type CodingSchemeValidationProblemType =
  CodingSchemeProblem['type'] | typeof CYCLIC_DERIVATION_PROBLEM_TYPE | 'AMBIGUOUS_SOURCE';

export interface CodingSchemeValidationProblem extends
  Omit<CodingSchemeProblem, 'type'> {
  type: CodingSchemeValidationProblemType;
}

function problem(coding: VariableCodingData, type: CodingSchemeValidationProblemType): CodingSchemeValidationProblem {
  return {
    type, breaking: true, variableId: coding.alias || coding.id, variableLabel: coding.label || ''
  };
}

export const getCyclicDerivationProblems = (codings: VariableCodingData[]): CodingSchemeValidationProblem[] => {
  const { cyclic } = analyzeDerivedSources(codings);
  return codings.filter(c => cyclic.has(c)).map(c => problem(c, CYCLIC_DERIVATION_PROBLEM_TYPE));
};

export function validateCodingScheme(baseVariables: VariableInfoInput[], codings: VariableCodingData[]) {
  const { cyclic, ambiguous, missing } = analyzeDerivedSources(codings, new Set(baseVariables.map(v => v.id)));
  // Preserve the coding engine's diagnostics on the schema that will actually be executed.
  const problems: CodingSchemeValidationProblem[] = [...CodingSchemeFactory.validate(baseVariables, codings)];
  codings.forEach(c => {
    if (cyclic.has(c)) problems.push(problem(c, CYCLIC_DERIVATION_PROBLEM_TYPE));
    if (ambiguous.has(c)) problems.push(problem(c, 'AMBIGUOUS_SOURCE'));
    if (missing.has(c) && !problems.some(p => p.type === 'SOURCE_MISSING' && p.variableId === (c.alias || c.id))) {
      problems.push(problem(c, 'SOURCE_MISSING'));
    }
  });
  return problems;
}
