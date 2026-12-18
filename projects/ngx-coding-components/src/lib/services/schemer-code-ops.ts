import {
  CodeData,
  CodeType,
  RuleMethod,
  VariableCodingData,
  RuleSet
} from '@iqbspecs/coding-scheme/coding-scheme.interface';
import type { VariableInfoInput } from '@iqb/responses/variable-info';
import { normalizeVariableInfoType } from '@iqb/responses';

export type UserRoleType = 'RO' | 'RW_MINIMAL' | 'RW_MAXIMAL';

const deepClone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const residualTypes: CodeType[] = [
  'RESIDUAL',
  'RESIDUAL_AUTO',
  'INTENDED_INCOMPLETE'
];

export const isClosingCode = (type?: CodeType): boolean => !!type && residualTypes.includes(type);

export const hasCodeTypeConflict = (code: CodeData): boolean => {
  const closing = isClosingCode(code.type);
  const zeroScore = code.type === 'NO_CREDIT' || (closing && code.type !== 'INTENDED_INCOMPLETE');
  return (zeroScore && (code.score ?? 0) !== 0) ||
    (closing && !!code.ruleSets?.length);
};

export function getCodeListConflicts(codes: CodeData[]) {
  const numericIds = new Set<number>();
  const duplicates = new Set<number>();
  codes.forEach(({ id }) => {
    if (typeof id !== 'number') return;
    if (numericIds.has(id)) duplicates.add(id);
    numericIds.add(id);
  });
  const closing = codes.filter(code => isClosingCode(code.type));
  return { duplicates, closing, hasConflict: duplicates.size > 0 || closing.length > 1 };
}

const numericRuleMethods: RuleMethod[] = [
  'NUMERIC_MATCH',
  'NUMERIC_RANGE',
  'NUMERIC_FULL_RANGE',
  'NUMERIC_MIN',
  'NUMERIC_MORE_THAN',
  'NUMERIC_LESS_THAN',
  'NUMERIC_MAX'
];

const booleanRuleMethods: RuleMethod[] = ['IS_TRUE', 'IS_FALSE'];

export const DEFAULT_RESIDUAL_MANUAL_INSTRUCTION =
  '<p style="padding-left: 0; text-indent: 0; margin-bottom: 0; margin-top: 0">Alle anderen Antworten</p>';

export const ensureResidualAutoManualInstruction = (code: CodeData): boolean => {
  if (code.type !== 'RESIDUAL_AUTO' || code.manualInstruction) return false;
  code.manualInstruction = DEFAULT_RESIDUAL_MANUAL_INSTRUCTION;
  return true;
};

export const canEdit = (userRole: UserRoleType): boolean => ['RW_MINIMAL', 'RW_MAXIMAL'].includes(userRole);

export const copySingleCode = (code: CodeData | null | undefined): CodeData | null => {
  if (!code) return null;
  return deepClone(code);
};

export const canPasteSingleCodeInto = (
  copiedCode: CodeData | null,
  codeList: CodeData[],
  userRole: UserRoleType
): boolean => {
  if (!copiedCode) return false;
  if (!canEdit(userRole)) return false;

  const typeToPaste = copiedCode.type as CodeType | undefined;
  if (typeToPaste && residualTypes.includes(typeToPaste)) {
    const firstResidualOrIntendedIncomplete = codeList.find(
      c => c.type && residualTypes.includes(c.type as CodeType)
    );
    if (firstResidualOrIntendedIncomplete) return false;
  }

  return true;
};

export const getPasteSingleCodeWarningKeys = (
  copiedCode: CodeData | null,
  targetCoding?: VariableCodingData | null,
  targetVarInfo?: VariableInfoInput
): string[] => {
  if (!copiedCode) return [];

  const warningKeys = new Set<string>();
  const ruleSets = copiedCode.ruleSets || [];
  const rules = ruleSets.flatMap(ruleSet => ruleSet.rules || []);

  const hasArrayReference = ruleSets.some(
    ruleSet => typeof ruleSet.valueArrayPos !== 'undefined'
  );
  if (hasArrayReference && targetVarInfo && !targetVarInfo.multiple) {
    warningKeys.add('code.paste-warning.array-reference');
  }

  const hasFragmentReference = rules.some(rule => typeof rule.fragment !== 'undefined');
  if (hasFragmentReference && targetCoding && !targetCoding.fragmenting) {
    warningKeys.add('code.paste-warning.fragment-reference');
  }

  const hasNumericRule = rules.some(rule => numericRuleMethods.includes(rule.method));
  if (
    hasNumericRule &&
    targetVarInfo &&
    !['INTEGER', 'NUMBER'].includes(normalizeVariableInfoType(targetVarInfo.type))
  ) {
    warningKeys.add('code.paste-warning.numeric-rule');
  }

  const hasBooleanRule = rules.some(rule => booleanRuleMethods.includes(rule.method));
  if (hasBooleanRule && targetVarInfo && normalizeVariableInfoType(targetVarInfo.type) !== 'BOOLEAN') {
    warningKeys.add('code.paste-warning.boolean-rule');
  }

  return Array.from(warningKeys);
};

export const createDefaultRuleSet = (multiple = false): RuleSet => ({
  ...(multiple ? { valueArrayPos: 'ANY' as const } : {}),
  ruleOperatorAnd: false,
  rules: [{ method: 'MATCH', parameters: [''] }]
});

export const addCode = (
  codeList: CodeData[],
  codeType: CodeType,
  userRole: UserRoleType,
  orderOfCodeTypes: CodeType[],
  multiple = false
): CodeData | string => {
  if (!canEdit(userRole)) return 'code.error-message.no-access';

  const maxCode =
    codeList.length > 0 ?
      Math.max(
        ...codeList
          .filter(c => typeof c.id === 'number')
          .map(c => Number(c.id) || 0)
      ) :
      0;

  const hasNullCode = codeList.length > 0 ? !!codeList.find(c => c.id === 0) : false;

  if (['RESIDUAL', 'RESIDUAL_AUTO'].includes(codeType)) {
    const firstResidualOrIntendedIncomplete = codeList.find(
      c => c.type && residualTypes.includes(c.type as CodeType)
    );
    if (firstResidualOrIntendedIncomplete) return 'code.error-message.residual-exists';

    const newCode: CodeData = {
      id: hasNullCode ? maxCode + 1 : 0,
      type: codeType,
      label: '',
      score: 0,
      ruleSetOperatorAnd: true,
      ruleSets: [],
      manualInstruction: DEFAULT_RESIDUAL_MANUAL_INSTRUCTION
    };

    codeList.push(newCode);
    return newCode;
  }

  if (codeType === 'INTENDED_INCOMPLETE') {
    const firstResidualOrIntendedIncomplete = codeList.find(
      c => c.type && residualTypes.includes(c.type as CodeType)
    );
    if (firstResidualOrIntendedIncomplete) return 'code.error-message.residual-exists';

    const newCode: CodeData = {
      id: hasNullCode ? maxCode + 1 : 0,
      type: codeType,
      label: '',
      score: 0,
      ruleSetOperatorAnd: true,
      ruleSets: [],
      manualInstruction: ''
    };

    codeList.push(newCode);
    return newCode;
  }

  if (
    [
      'FULL_CREDIT',
      'PARTIAL_CREDIT',
      'NO_CREDIT',
      'UNSET',
      'TO_CHECK'
    ].includes(codeType)
  ) {
    let newCodeId = -1;
    codeList
      .filter(c => typeof c.id === 'number')
      .forEach(c => {
        if (c.type === codeType && c.id && Number(c.id) > newCodeId) newCodeId = Number(c.id);
      });

    if (newCodeId < 0) {
      newCodeId = orderOfCodeTypes.indexOf(codeType) + 1;
      const alreadyUsed = codeList.find(c => c.id === newCodeId);
      if (alreadyUsed) newCodeId = maxCode + 1;
    } else {
      const newCodeFound = codeList.find(c => c.id === newCodeId + 1);
      newCodeId = newCodeFound ? maxCode + 1 : newCodeId + 1;
    }

    const newCode: CodeData = {
      id: newCodeId,
      type: codeType,
      label: '',
      score: codeType === 'FULL_CREDIT' ? 1 : 0,
      ruleSetOperatorAnd: true,
      ruleSets: [createDefaultRuleSet(multiple)],
      manualInstruction: ''
    };

    const firstFollowerCode =
      codeList.length > 0 ?
        codeList.findIndex(
          c => orderOfCodeTypes.indexOf(c.type as CodeType) > orderOfCodeTypes.indexOf(codeType)
        ) :
        -1;

    if (firstFollowerCode < 0) {
      codeList.push(newCode);
    } else {
      codeList.splice(firstFollowerCode, 0, newCode);
    }

    return newCode;
  }

  return 'code.error-message.type-not-supported';
};

// Build a preview without touching the live list. Use the same defaults and
// collision checks as adding a code, excluding the code being replaced.
export const previewCodeTypeChange = (
  code: CodeData,
  codes: CodeData[],
  type: CodeType,
  userRole: UserRoleType,
  order: CodeType[],
  multiple = false
): CodeData | null => {
  if (code.type === type && !hasCodeTypeConflict(code)) return null;
  const defaults = addCode(codes.filter(other => other !== code), type, userRole, order, multiple);
  if (typeof defaults === 'string') return null;

  const next = { ...code, type };
  const closing = isClosingCode(type);
  const wasClosing = isClosingCode(code.type);
  // A configured score on an intended fallback is meaningful, even during rule cleanup.
  const keepIntendedScore = type === 'INTENDED_INCOMPLETE' && code.type === type;
  if ((closing && !keepIntendedScore) || type === 'NO_CREDIT') next.score = 0;
  if (closing) {
    next.ruleSets = [];
    next.ruleSetOperatorAnd = true;
    if (!next.manualInstruction) next.manualInstruction = defaults.manualInstruction;
  } else if (wasClosing) {
    next.score = defaults.score;
    // Even MATCH [''] can award points for whitespace after normalization.
    next.ruleSets = [{ ...createDefaultRuleSet(multiple), rules: [] }];
    next.ruleSetOperatorAnd = defaults.ruleSetOperatorAnd;
    if (next.manualInstruction === DEFAULT_RESIDUAL_MANUAL_INSTRUCTION) next.manualInstruction = '';
  } else if (code.type === 'NO_CREDIT' && type === 'FULL_CREDIT' && typeof code.id === 'number') {
    next.score = defaults.score;
  }

  // A regular rule can explicitly return either status, regardless of its credit type.
  const keepStatus = (!wasClosing && !closing) || code.type === type ||
    (code.id === 'INVALID' && (type === 'RESIDUAL' || type === 'RESIDUAL_AUTO')) ||
    (code.id === 'INTENDED_INCOMPLETE' && type === 'INTENDED_INCOMPLETE');
  if (typeof code.id !== 'number' && !keepStatus) {
    next.id = defaults.id;
  }
  return next;
};

export const pasteSingleCode = (
  copiedCode: CodeData | null,
  codeList: CodeData[],
  userRole: UserRoleType,
  orderOfCodeTypes: CodeType[]
): CodeData | string => {
  if (!copiedCode) return 'code.error-message.nothing-to-paste';
  if (!canEdit(userRole)) return 'code.error-message.no-access';
  if (!codeList) return 'code.error-message.fatal-error';

  const typeToPaste = copiedCode.type as CodeType | undefined;

  if (typeToPaste && residualTypes.includes(typeToPaste)) {
    const firstResidualOrIntendedIncomplete = codeList.find(
      c => c.type && residualTypes.includes(c.type as CodeType)
    );
    if (firstResidualOrIntendedIncomplete) return 'code.error-message.residual-exists';
  }

  const addResult = typeToPaste ?
    addCode(codeList, typeToPaste, userRole, orderOfCodeTypes) :
    'code.error-message.fatal-error';
  if (typeof addResult === 'string') return addResult;

  const created = addResult as CodeData;
  const payload = deepClone(copiedCode);

  const { id, type } = created;
  Object.assign(created, payload);
  created.id = id;
  created.type = type;

  return created;
};

export const deleteCode = (
  codeList: CodeData[],
  codeIndex: number,
  userRole: UserRoleType
): boolean => {
  if (!canEdit(userRole)) return false;
  if (codeIndex < codeList.length) {
    codeList.splice(codeIndex, 1);
    return true;
  }
  return false;
};

export const duplicateCode = (
  codeList: CodeData[],
  codeIndex: number,
  userRole: UserRoleType
): CodeData | string => {
  if (!canEdit(userRole)) return 'code.error-message.no-access';
  if (codeIndex < 0 || codeIndex >= codeList.length) return 'code.error-message.invalid-index';

  const sourceCode = codeList[codeIndex];
  if (residualTypes.includes(sourceCode.type as CodeType)) {
    return 'code.error-message.type-not-supported';
  }

  const maxCode =
    codeList.length > 0 ?
      Math.max(
        ...codeList
          .filter(c => typeof c.id === 'number')
          .map(c => Number(c.id) || 0)
      ) :
      0;

  const duplicated: CodeData = deepClone(sourceCode);
  duplicated.id = maxCode + 1;

  codeList.splice(codeIndex + 1, 0, duplicated);
  return duplicated;
};

export const sortCodes = (
  codeList: CodeData[],
  orderOfCodeTypes: CodeType[],
  normaliseCodeIds = false
): void => {
  if (codeList.length <= 1) return;

  if (normaliseCodeIds) {
    if (getCodeListConflicts(codeList).hasConflict) return;

    // Plan all numbers before writing. Legacy codes without a known type keep their ID.
    const reserved = new Set<number>();
    const assignments = new Map<CodeData, number>();
    codeList.forEach(code => {
      if (typeof code.id === 'number' && (!code.type || !orderOfCodeTypes.includes(code.type))) {
        reserved.add(code.id);
      }
    });
    const assign = (code: CodeData, preferred: number) => {
      let id = preferred;
      while (reserved.has(id)) id += 1;
      assignments.set(code, id);
      reserved.add(id);
    };
    orderOfCodeTypes.forEach((type, typeIndex) => {
      if (isClosingCode(type)) return;
      const group = codeList.filter(code => code.type === type && typeof code.id === 'number');
      const first = group.length === 1 ? typeIndex + 1 : (typeIndex + 1) * (group.length > 9 ? 100 : 10) + 1;
      group.forEach((code, index) => assign(code, first + index));
    });
    const fallback = codeList.find(
      code => code.type && orderOfCodeTypes.includes(code.type) && isClosingCode(code.type)
    );
    if (fallback && typeof fallback.id === 'number') {
      // Preserve a configured intended ID unless it would collide with a regular code.
      const keep = fallback.type === 'INTENDED_INCOMPLETE' && !reserved.has(fallback.id);
      assign(fallback, keep ? fallback.id : 0);
    }
    assignments.forEach((id, code) => {
      code.id = id;
    });
  }

  codeList.sort((a: CodeData, b: CodeData) => {
    const getTypeOrder = (type: CodeType): number => orderOfCodeTypes.indexOf(type);

    if (a.type === b.type) {
      if (a.id === b.id) return 0;
      if (a.id === null) return -1;
      if (b.id === null) return 1;
      return (a.id as number) < (b.id as number) ? -1 : 1;
    }

    return getTypeOrder(a.type as CodeType) - getTypeOrder(b.type as CodeType);
  });
};
