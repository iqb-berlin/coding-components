import {
  Component, EventEmitter, Input, OnChanges, OnDestroy, Output
} from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { TranslateService } from '@ngx-translate/core';
import type { VariableCodingData } from '@iqbspecs/coding-scheme/coding-scheme.interface';
import { ConfirmDialogComponent, ConfirmDialogData } from './confirm-dialog.component';
import { DialogContext } from '../services/dialog-context';
import { SourceReview } from '../services/source-review';
import { removeSource } from '../services/source-references';

@Component({
  selector: 'iqb-source-choices',
  standalone: true,
  template: `
    <p>Nach einer Änderung der Variablen ist unklar, welche Quellen gemeint sind.
      Bis zur Klärung wird kein geändertes Schema übertragen.</p>
    @if (!review.canEdit()) {
      <p>Zum Ändern der Zuordnung brauchst du Schreibzugriff.</p>
    } @else {
      <p>Wähle für jeden Verweis die passende Variable. In Klammern steht ihre technische ID.
        Eine gewählte Formelvariable wird auch als Quelle eingetragen.</p>
    }
    @for (choice of review.plan.choices; track choice) {
      <label>
        {{ choice.coding.alias || choice.coding.id }} – {{ choice.kind === 'formula' ? 'Formel' : 'Quelle' }}
        „{{ choice.reference }}“
        <select #target [disabled]="!review.canEdit()" [value]="choice.targetId"
                (change)="review.choose(choice, target.value)">
          <option value="">Bitte auswählen</option>
          @for (variable of review.targets; track variable.id) {
            @if (review.canSelect(choice, variable.id)) {
              <option [value]="variable.id">
                {{ variable.alias || variable.id }} ({{ variable.id }})
                {{ variable.previous && variable.previous !== variable.alias ? ' · bisher ' + variable.previous : '' }}
              </option>
            }
          }
          @if (choice.kind === 'source') {
            <option [value]="removeSource">Verweis entfernen</option>
          }
        </select>
      </label>
      @if (choice.kind === 'formula') {
        <code>{{ choice.coding.sourceParameters?.solverExpression }}</code>
      }
    }
    @if (review.error) { <p role="alert">{{ review.error }}</p> }
    <button type="button" [disabled]="!review.canApply()" (click)="submit()">Quellen übernehmen</button>
  `,
  styles: [`
    :host, label, code, select { display: block; overflow-wrap: anywhere; }
    label, button { margin-top: 1rem; }
    select, button { font: inherit; padding: .4rem; max-width: 100%; min-height: 44px; }
    select { width: 100%; margin-top: .25rem; }
    code { margin-top: .25rem; }
  `]
})
export class SourceChoicesComponent implements OnChanges, OnDestroy {
  @Input({ required: true }) review!: SourceReview;
  @Output() apply = new EventEmitter<VariableCodingData[]>();
  readonly removeSource = removeSource;
  private readonly dialogContext = new DialogContext(() => [this.review, this.review.pendingArrayRemoval]);

  constructor(private dialog: MatDialog, private translate: TranslateService) {}

  ngOnChanges(): void {
    this.dialogContext.invalidate();
  }

  ngOnDestroy(): void {
    this.dialogContext.destroy();
  }

  submit(): void {
    const updated = this.review.resolve();
    if (updated) {
      this.apply.emit(updated);
      return;
    }
    const affected = this.review.pendingArrayRemoval;
    if (!affected.length || !this.review.canApply()) return;
    const key = 'derive-processing.remove-array-references';
    const confirmation = this.dialog.open(ConfirmDialogComponent, {
      width: '500px',
      autoFocus: false,
      data: <ConfirmDialogData>{
        title: this.translate.instant(`${key}.title`),
        content: this.translate.instant(`${key}.sources-content`, { variables: affected.join(', ') }),
        confirmButtonLabel: this.translate.instant(`${key}.confirm`),
        showCancel: true
      }
    });
    this.dialogContext.afterClosed(confirmation).subscribe(confirmed => {
      if (confirmed !== true) return;
      const result = this.review.resolve(true);
      if (result) this.apply.emit(result);
    });
  }
}
