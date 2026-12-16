import { VariableCodingData } from '@iqbspecs/coding-scheme/coding-scheme.interface';
import { normalizeVariableInfoType } from '@iqb/responses';
import type { VariableInfoInput } from '@iqb/responses/variable-info';
import { arrayRuleSets, scalarCopiesWithArrayRules } from './array-references';
import { planSourceReferences, removeSource, SourceChoice } from './source-references';

export type SourcePlan = ReturnType<typeof planSourceReferences>;

/** Keep choices detached from the active scheme until every reference is resolved. */
export class SourceReview {
  readonly targets: { id: string; alias?: string; previous?: string }[];
  private readonly targetIds: ReadonlySet<string>;
  error = '';
  pendingArrayRemoval: string[] = [];

  constructor(
    readonly plan: SourcePlan,
    private readonly variables: VariableInfoInput[] | undefined,
    original: VariableCodingData[],
    readonly canEdit: () => boolean
  ) {
    // Only an explicitly supplied list restricts the bases available in the scheme.
    const active = variables && new Set(variables
      .filter(v => normalizeVariableInfoType(v.type) !== 'NO_VALUE').map(v => v.id));
    const previous = new Map(original.map(c => [c.id, c.alias]));
    this.targets = plan.preview.filter(c => c.sourceType !== 'BASE_NO_VALUE' &&
      (c.sourceType !== 'BASE' || !active || active.has(c.id)))
      .map(({ id, alias }) => ({ id, alias, previous: previous.get(id) }));
    this.targetIds = new Set(this.targets.map(t => t.id));
  }

  choose(choice: SourceChoice, targetId: string): void {
    this.pendingArrayRemoval = [];
    choice.targetId = targetId;
    this.error = '';
  }

  canSelect(choice: SourceChoice, id: string): boolean {
    return this.targetIds.has(id) && id !== choice.coding.id &&
      (choice.kind !== 'formula' || !!this.plan.solverName(id));
  }

  canApply(): boolean {
    return this.canEdit() && this.plan.choices.every(choice => (
      (choice.kind === 'source' && choice.targetId === removeSource) ||
      this.canSelect(choice, choice.targetId)
    ));
  }

  resolve(confirmRemoval = false): VariableCodingData[] | null {
    if (!this.canApply()) return null;
    const updated = this.plan.project();
    if (this.plan.introducesCycle(updated)) {
      this.error = 'Die Auswahl führt zu einer zyklischen Ableitung. Bitte prüfe die Quellen.';
      return null;
    }
    const changedCopies = this.plan.choices.filter(({ coding, reference }) => (
      coding.sourceType === 'COPY_VALUE' && coding.deriveSources?.[0] === reference
    ));
    if (!changedCopies.length) return updated;
    const affected = scalarCopiesWithArrayRules(updated, this.variables ?? [], changedCopies.map(c => c.coding.id));
    if (affected.length && (!confirmRemoval || !this.pendingArrayRemoval.length)) {
      this.pendingArrayRemoval = affected.map(c => c.alias || c.id);
      return null;
    }
    affected.forEach(coding => {
      // Projections share unedited nested objects with the original scheme.
      coding.codes = structuredClone(coding.codes);
      arrayRuleSets(coding).forEach(set => { delete set.valueArrayPos; });
    });
    this.pendingArrayRemoval = [];
    return updated;
  }
}
