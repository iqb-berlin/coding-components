import { VariableCodingData } from '@iqbspecs/coding-scheme/coding-scheme.interface';
import type { VariableInfoInput } from '@iqb/responses/variable-info';
import { planSourceReferences, removeSource, SourceChoice } from './source-references';

export type SourcePlan = ReturnType<typeof planSourceReferences>;

/** Keep choices detached from the active scheme until every reference is resolved. */
export class SourceReview {
  readonly targets: { id: string; alias?: string; previous?: string }[];
  error = '';

  constructor(
    readonly plan: SourcePlan,
    variables: VariableInfoInput[],
    original: VariableCodingData[],
    readonly canEdit: () => boolean
  ) {
    const active = new Set(variables.map(v => v.id));
    const previous = new Map(original.map(c => [c.id, c.alias]));
    this.targets = plan.preview.filter(c => active.has(c.id) ||
      (c.sourceType !== 'BASE' && c.sourceType !== 'BASE_NO_VALUE'))
      .map(({ id, alias }) => ({ id, alias, previous: previous.get(id) }));
  }

  choose(choice: SourceChoice, targetId: string): void {
    choice.targetId = targetId;
    this.error = '';
  }

  canSelect(choice: SourceChoice, id: string): boolean {
    return id !== choice.coding.id && (choice.kind !== 'formula' || !!this.plan.solverName(id));
  }

  canApply(): boolean {
    return this.canEdit() && this.plan.choices.every(choice => (
      (choice.kind === 'source' && choice.targetId === removeSource) ||
      this.targets.some(v => v.id === choice.targetId && this.canSelect(choice, v.id))
    ));
  }

  resolve(): VariableCodingData[] | null {
    if (!this.canApply()) return null;
    const updated = this.plan.project();
    if (this.plan.introducesCycle(updated)) {
      this.error = 'Die Auswahl führt zu einer zyklischen Ableitung. Bitte prüfe die Quellen.';
      return null;
    }
    return updated;
  }
}
