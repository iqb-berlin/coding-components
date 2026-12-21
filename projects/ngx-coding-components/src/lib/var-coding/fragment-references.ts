import { CodeData, VariableCodingData } from '@iqbspecs/coding-scheme/coding-scheme.interface';
import { getSolverSourceId } from '../services/orphan-coding-resolution';

export function countFragments(pattern?: string): number | undefined {
  if (!pattern) return 0;
  try {
    // Match the empty alternative to count capture groups without running the pattern.
    return (new RegExp(`|${pattern}`).exec('')?.length ?? 1) - 1;
  } catch {
    return undefined;
  }
}

export function invalidFragmentReferences(codes: readonly CodeData[], count: number) {
  return codes.flatMap((code, index) => (code.ruleSets ?? []).flatMap(set => (set.rules ?? [])
    .filter(({ fragment }) => fragment !== undefined &&
      (!count || !Number.isInteger(fragment) || fragment < -1 || fragment >= count))
    .map(rule => ({ codeId: code.id ?? `#${index + 1}`, rule }))));
}

// Check only newly lost groups so that already broken references can be repaired incrementally.
export function lostSolverFragments(
  source: VariableCodingData | undefined, codings: readonly VariableCodingData[], count: number
): string {
  const previous = countFragments(source?.fragmenting);
  if (!source || !previous || count >= previous) return '';
  return codings.filter(coding => {
    if (coding.sourceType !== 'SOLVER') return false;
    const expression = coding.sourceParameters?.solverExpression;
    if (typeof expression !== 'string') return false;
    return Array.from(expression.matchAll(/\$\{([^{}]+)\}/g)).some(([, token]) => {
      // The policies following ':' can silently replace a lost fragment with a fallback value.
      const match = token.split(':')[0].trim().match(/^(.+)\[\s*(\d+)\s*\]$/);
      if (!match) return false;
      const index = Number(match[2]);
      return index >= count && index < previous && getSolverSourceId(match[1].trim(), codings) === source.id;
    });
  }).map(coding => coding.alias || coding.id).join(', ');
}
