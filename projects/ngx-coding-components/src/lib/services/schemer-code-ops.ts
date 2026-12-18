import {
  CodeData,
  CodeType,
  RuleMethod,
  VariableCodingData,
  RuleSet
} from '@iqbspecs/coding-scheme/coding-scheme.interface';
import type { VariableInfoInput } from '@iqb/responses/variable-info';
import { CodingFactory, normalizeVariableInfoType } from '@iqb/responses';
import { indexCodings, sourceIds } from './derived-variable-sources';

export type UserRoleType = 'RO' | 'RW_MINIMAL' | 'RW_MAXIMAL';

const deepClone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const residualTypes: CodeType[] = [
  'RESIDUAL',
  'RESIDUAL_AUTO',
  'INTENDED_INCOMPLETE'
];

export const isClosingCode = (type?: CodeType): boolean => !!type && residualTypes.includes(type);

// MANUAL_ONLY is a display preference. Responses still evaluates stored rules.
export const hasCodingRules = (code: CodeData): boolean => !!code.ruleSets?.some(set => set.rules?.length);

// CONCAT_CODE receives 0 for an intended status returned by a rule. Automatic
// fallbacks keep their configured ID, and INVALID does not contribute a code.
export function usesImplicitZero(code: CodeData): boolean {
  return code.id === 'INTENDED_INCOMPLETE' &&
    code.type !== 'INTENDED_INCOMPLETE' && code.type !== 'RESIDUAL_AUTO';
}

export function freeCodeNumber(codes: CodeData[], preferred?: number): number {
  const taken = new Set<number>();
  let max = 0;
  codes.forEach(code => {
    if (usesImplicitZero(code)) taken.add(0);
    if (typeof code.id === 'number') {
      taken.add(code.id);
      if (Number.isSafeInteger(code.id)) max = Math.max(max, code.id);
    }
  });
  if (preferred !== undefined && Number.isSafeInteger(preferred) && !taken.has(preferred)) return preferred;
  if (max < Number.MAX_SAFE_INTEGER) return max + 1;
  let id = 1;
  while (taken.has(id)) id += 1;
  return id;
}

// A locally free ID may still reach an award via a different code of another
// source. Check the actual rules, including ranges and residual scores.
export function isSafeFallbackSum(
  target: VariableCodingData,
  edited: VariableCodingData,
  fallbackId: number,
  codings: VariableCodingData[]
): boolean {
  const ids = indexCodings(codings, 'id');
  const aliases = indexCodings(codings, 'alias');
  const partial = target.sourceParameters?.processing?.some(p => p.endsWith('_AS_ZERO_IF_PARTIAL'));
  let sums = new Set([0]);
  let found = false;
  // Bound work on the editor thread. An unverified change must stay unapplied.
  let budget = 4096;
  const complete = sourceIds(target.deriveSources).every(ref => {
    const source = ids.has(ref) ? ids.get(ref) : aliases.get(ref);
    if (!source) return false;
    const values = new Set<number>();
    if (source === edited) {
      found = true;
      values.add(fallbackId);
    } else {
      if (partial) values.add(0);
      if (!source.codes?.every(code => {
        if (usesImplicitZero(code)) values.add(0);
        else if (typeof code.id === 'number' && Number.isSafeInteger(code.id)) values.add(code.id);
        else if (code.id !== 'INVALID') return false;
        return true;
      })) return false;
    }
    budget -= sums.size * values.size;
    if (!values.size || budget < 0) return false;
    const next = new Set<number>();
    sums.forEach(sum => values.forEach(value => next.add(sum + value)));
    sums = next;
    return sums.size <= 256 && [...sums].every(Number.isSafeInteger);
  });
  return complete && found && [...sums].every(value => {
    const result = CodingFactory.code({ id: target.id, status: 'VALUE_CHANGED', value }, target);
    return result.status === 'CODING_COMPLETE' && result.score === 0;
  });
}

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
  // Several rules may intentionally return the same status. Only a separate
  // numeric 0 makes their result indistinguishable from another code.
  const zeroConflict = numericIds.has(0) && codes.some(usesImplicitZero);
  if (zeroConflict) duplicates.add(0);
  const closing = codes.filter(code => isClosingCode(code.type));
  return {
    duplicates, zeroConflict, closing, hasConflict: duplicates.size > 0 || closing.length > 1
  };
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

  if (targetCoding?.codeModel === 'MANUAL_ONLY' && hasCodingRules(copiedCode)) {
    warningKeys.add('code.paste-warning.hidden-rules');
  }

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

// Even MATCH [''] can award points for whitespace after normalization.
export const createEmptyRuleSet = (multiple = false): RuleSet => ({
  ...(multiple ? { valueArrayPos: 'ANY' as const } : {}),
  ruleOperatorAnd: false,
  rules: []
});

export const createDefaultRuleSet = (multiple = false): RuleSet => ({
  ...createEmptyRuleSet(multiple),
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

  if (isClosingCode(codeType)) {
    if (codeList.some(c => isClosingCode(c.type))) return 'code.error-message.residual-exists';

    const newCode: CodeData = {
      id: freeCodeNumber(codeList, 0),
      type: codeType,
      label: '',
      score: 0,
      ruleSetOperatorAnd: true,
      ruleSets: [],
      manualInstruction: codeType === 'INTENDED_INCOMPLETE' ? '' : DEFAULT_RESIDUAL_MANUAL_INSTRUCTION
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
    const lastId = codeList.reduce((max, c) => (
      c.type === codeType && typeof c.id === 'number' ? Math.max(max, c.id) : max
    ), 0);
    const preferred = lastId > 0 ? lastId + 1 : orderOfCodeTypes.indexOf(codeType) + 1;

    const newCode: CodeData = {
      id: freeCodeNumber(codeList, preferred),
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
    next.ruleSets = [createEmptyRuleSet(multiple)];
    next.ruleSetOperatorAnd = defaults.ruleSetOperatorAnd;
    if (next.manualInstruction === DEFAULT_RESIDUAL_MANUAL_INSTRUCTION) next.manualInstruction = '';
  } else if (code.type === 'NO_CREDIT' && type === 'FULL_CREDIT' && typeof code.id === 'number') {
    next.score = defaults.score;
  }

  // A regular rule can explicitly return either status, regardless of its credit type.
  const keepStatus = (!wasClosing && !closing) || code.type === type ||
    (code.id === 'INVALID' && (type === 'RESIDUAL' || type === 'RESIDUAL_AUTO'));
  if (closing && code.type !== type && code.id === 0) {
    // A legacy manual fallback may carry a 0 already used by a rule.
    // Recheck it before the fallback starts contributing to derived scores.
    next.id = defaults.id;
  } else if (typeof code.id !== 'number' && !keepStatus) {
    // A fallback would pass the status string straight to SUM_CODE, or reuse
    // the former rule's 0 for every unmatched answer. Give it a new number.
    next.id = closing && usesImplicitZero(code) ? freeCodeNumber(codes) : defaults.id;
  }
  return next;
};

// Only infer a type from a classification, never from arbitrary text such as
// "nicht falsch" or "unrichtig". A false match could erase a score and label.
export function inferCodeType(code: CodeData): CodeType | undefined {
  if (code.type && code.type !== 'UNSET') return undefined;
  if (typeof code.label !== 'string') return undefined;
  const label = code.label.trim().toLowerCase();
  if (/^teilw(?:eise|\.)?(?:\s+richtig)?$/.test(label)) return 'PARTIAL_CREDIT';
  if (/^(?:vollständig\s+)?richtig(?:-code)?$/.test(label)) return 'FULL_CREDIT';
  if (/^falsch(?:-code)?$/.test(label)) return 'NO_CREDIT';
  return undefined;
}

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

  const duplicated: CodeData = deepClone(sourceCode);
  duplicated.id = freeCodeNumber(codeList);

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

    // Reserve fixed contributions before assigning numbers to regular codes.
    const reserved = new Set<number>();
    const assignments = new Map<CodeData, number>();
    codeList.forEach(code => {
      if (usesImplicitZero(code)) reserved.add(0);
      if (typeof code.id === 'number' &&
          (isClosingCode(code.type) || !code.type || !orderOfCodeTypes.includes(code.type))) {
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
