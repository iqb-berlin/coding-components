import { CodeData } from '@iqbspecs/coding-scheme/coding-scheme.interface';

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
