import { Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import type { VariableCodingData } from '@iqbspecs/coding-scheme/coding-scheme.interface';
import type { VariableInfoInput } from '@iqb/responses/variable-info';
import { Subject } from 'rxjs';
import { DialogContext } from './dialog-context';
import { SchemerService } from './schemer.service';
import { MessageDialogComponent, MessageType } from '../dialogs/message-dialog.component';
import { ResolveIdentifierConflictsDialogComponent } from '../dialogs/resolve-identifier-conflicts-dialog.component';
import { analyzeVariableIdentifiers } from './schemer-identifier-validation';
import { ResolveOrphanCodingsDialogComponent } from '../dialogs/resolve-orphan-codings-dialog.component';
import { resolveDerivedCodingConflicts } from './derived-coding-conflict-resolution';
import { getOrphanCodingResolutionPlan, OrphanCodingConflict, planOrphanRecovery } from './orphan-coding-resolution';
import { SourcePlan, SourceReview } from './source-review';
import { ResolveSourcesDialogComponent } from '../dialogs/resolve-sources-dialog.component';

@Injectable({
  providedIn: 'root'
})
export class SchemerFacadeService {
  private resolvingIdentifierConflicts = false;
  private dismissedIdentifierConflictSignature: string | null = null;
  // Content snapshots are checked separately so in-place host updates can reopen recovery.
  private readonly dialogContext = new DialogContext(() => []);

  private readonly identifierConflictChanges = new Subject<boolean>();
  readonly identifierConflictChanges$ = this.identifierConflictChanges.asObservable();

  constructor(
    private schemerService: SchemerService,
    private dialog: MatDialog
  ) {}

  setVarList(value: VariableInfoInput[]): void {
    this.schemerService.setVarList(value);
  }

  resetIdentifierConflictResolutionState(): void {
    this.resolvingIdentifierConflicts = false;
    this.dismissedIdentifierConflictSignature = null;
    this.dialogContext.invalidate();
  }

  tryResolveIdentifierConflicts(): boolean {
    const analysis = analyzeVariableIdentifiers(
      this.schemerService.varList,
      this.schemerService.codingScheme?.variableCodings || []
    );

    if (!analysis.hasProblems) {
      if (this.resolvingIdentifierConflicts) {
        this.resetIdentifierConflictResolutionState();
      } else {
        this.dismissedIdentifierConflictSignature = null;
      }
      return false;
    }

    if (this.resolvingIdentifierConflicts) {
      return true;
    }

    if (this.dismissedIdentifierConflictSignature === analysis.signature) {
      return true;
    }

    this.resolvingIdentifierConflicts = true;

    const scheme = this.schemerService.codingScheme;
    const variables = this.schemerService.varList;
    const original = scheme?.variableCodings || [];
    const snapshot = JSON.stringify([variables, scheme?.variableCodings]);
    const canEdit = () => this.schemerService.userRole !== 'RO';
    const isCurrent = () => scheme === this.schemerService.codingScheme &&
      snapshot === JSON.stringify([this.schemerService.varList, scheme?.variableCodings]);

    const finish = (updated?: VariableCodingData[]) => {
      this.resolvingIdentifierConflicts = false;
      if (!isCurrent()) {
        this.dismissedIdentifierConflictSignature = null;
        this.identifierConflictChanges.next(false);
      } else if (scheme && Array.isArray(updated) && canEdit()) {
        scheme.variableCodings = updated;
        this.dismissedIdentifierConflictSignature = null;
        this.identifierConflictChanges.next(true);
      } else {
        this.dismissedIdentifierConflictSignature = analysis.signature;
      }
    };

    const reviewSources = (sources: SourcePlan) => {
      if (!sources.choices.length) {
        finish(sources.preview);
        return;
      }
      const review = new SourceReview(sources, this.schemerService.suppliedVarList, original, canEdit);
      const dialogRef = this.dialog.open<ResolveSourcesDialogComponent, SourceReview, VariableCodingData[]>(
        ResolveSourcesDialogComponent, { width: '650px', maxWidth: '95vw', data: review }
      );
      this.dialogContext.afterClosed(dialogRef).subscribe(finish);
    };

    const recover = (conflicts: OrphanCodingConflict[], codings: VariableCodingData[]) => {
      const dialogRef = this.dialog.open(ResolveOrphanCodingsDialogComponent, {
        width: '850px',
        maxWidth: '95vw',
        maxHeight: '95vh',
        disableClose: true,
        data: { conflicts: structuredClone(conflicts), canEdit }
      });
      this.dialogContext.afterClosed(dialogRef).subscribe(result => {
        if (!scheme || !isCurrent() || !canEdit() ||
          !Array.isArray(result?.decisions) || !Array.isArray(result?.discardedIds)) {
          finish();
          return;
        }
        const sources = planOrphanRecovery(variables, codings, result.decisions, result.discardedIds, original);
        if (sources) {
          reviewSources(sources);
          return;
        }
        finish();
        this.dialog.open(MessageDialogComponent, {
          data: {
            title: 'Kodierungen unverändert',
            content: 'Die Kodierungen lassen sich nicht eindeutig übernehmen. Bitte prüfe das ursprüngliche Schema.',
            type: MessageType.error
          }
        });
      });
    };

    const plan = getOrphanCodingResolutionPlan(variables, original);
    if (plan.conflicts.length && !plan.problems.length) {
      recover(plan.conflicts, original);
      return true;
    }

    const dialogRef = this.dialog.open(ResolveIdentifierConflictsDialogComponent, {
      width: '850px',
      disableClose: true,
      data: {
        analysis,
        variables: structuredClone(variables),
        variableCodings: structuredClone(original),
        canEdit,
        ...(plan.problems.length ? { recoveryProblems: plan.problems } : {})
      }
    });
    this.dialogContext.afterClosed(dialogRef).subscribe(result => {
      if (!scheme || !isCurrent() || !canEdit() || !Array.isArray(result?.derivedChanges)) {
        finish();
        return;
      }
      const derived = resolveDerivedCodingConflicts(variables, original, result.derivedChanges, result.confirmDeletion);
      if (derived.recovery) recover(derived.recovery.conflicts, derived.recovery.codings);
      else if (derived.pending) reviewSources(derived.pending);
      else finish(derived.variableCodings ?? undefined);
    });

    return true;
  }
}
