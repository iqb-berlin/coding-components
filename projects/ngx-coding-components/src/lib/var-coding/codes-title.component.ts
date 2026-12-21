import {
  OnChanges, OnDestroy,
  ChangeDetectorRef,
  Component, EventEmitter, Input, Output
} from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { MatIcon } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatRipple } from '@angular/material/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import {
  CodeData,
  ProcessingParameterType,
  VariableCodingData
} from '@iqbspecs/coding-scheme/coding-scheme.interface';
import { countFragments, invalidFragmentReferences, lostSolverFragments } from './fragment-references';
import { getCodeListConflicts } from '../services/schemer-code-ops';
import { DialogContext } from '../services/dialog-context';
import { SchemerService, UserRoleType } from '../services/schemer.service';
import {
  EditProcessingDialogComponent,
  EditProcessingDialogData
} from './dialogs/edit-processing-dialog.component';

@Component({
  selector: 'codes-title',
  template: `
    <div class="codes-header fx-row-space-between-start">
      @if (schemerService.userRole !== 'RO') {
      <div class="fx-row-center-center" style="margin-top:10px">
        <h2>{{ 'code.header' | translate }}</h2>
        <div
          (click)="sortCodes($event)"
          [matTooltip]="'code.prompt.sort' | translate"
          [matTooltipShowDelay]="500"
          class="sort"
          matRipple
          [style.cursor]="'pointer'"
        >
          <mat-icon>swap_vert</mat-icon>
        </div>
        <button
          mat-icon-button
          (click)="pasteRequested.emit()"
          [disabled]="!canPaste"
          [matTooltip]="'varList.paste-code' | translate"
          [matTooltipShowDelay]="500"
        >
          <mat-icon>content_paste</mat-icon>
        </button>
      </div>
      } @else {
      <h2>{{ 'code.header' | translate }}</h2>
      }
      <div class="fx-column-start-center">
        <button
          mat-button
          [matTooltip]="'processing.prompt' | translate"
          [disabled]="schemerService.userRole === 'RO'"
          (click)="editProcessingAndFragments()"
        >
          <mat-icon>edit</mat-icon>
          {{ 'processing.prompt' | translate }}
        </button>
        <div class="fx-column-start-start">
          @for (p of processing; track p) {
          <div class="fx-row-center-center" style="font-size: small">
            <mat-icon style="font-size: small; align-content: center;"
              >check</mat-icon
            >
            <div>{{ 'processing.' + p | translate }}</div>
          </div>
          } @if (fragmenting) {
          <div style="font-size: small">
            {{ 'fragmenting.prompt' | translate }}: "{{ fragmenting }}"
          </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .sort {
        margin-left: 20px;
      }
      .codes-header {
        flex-wrap: wrap;
        gap: 10px;
      }
    `
  ],
  standalone: true,
  imports: [
    MatRipple,
    MatTooltipModule,
    MatIcon,
    TranslateModule,
    MatButton,
    MatIconButton
  ]
})
export class CodesTitleComponent implements OnChanges, OnDestroy {
  private readonly dialogContext = new DialogContext(() => [
    this.schemerService.codingScheme, this.schemerService.userRole, this.codeList, this.processing, this.fragmenting
  ]);

  ngOnChanges(): void {
    this.dialogContext.invalidate();
  }

  ngOnDestroy(): void {
    this.dialogContext.destroy();
  }

  @Output() processingChanged = new EventEmitter<string[]>();
  @Output() fragmentingChanged = new EventEmitter<string>();
  @Output() codeListChanged = new EventEmitter<CodeData[]>();
  @Output() pasteRequested = new EventEmitter<void>();
  @Input() source?: VariableCodingData;
  @Input() codeList: CodeData[] | undefined;
  @Input() userRole: UserRoleType = 'RW_MAXIMAL';
  @Input() fragmenting? = '';
  @Input() processing: ProcessingParameterType[] | undefined;
  @Input() canPaste = false;
  @Input() canSort?: (renumber: boolean) => boolean;

  constructor(
    public schemerService: SchemerService,
    private editProcessingDialog: MatDialog,
    private changeDetector: ChangeDetectorRef
  ) {}

  sortCodes(event: MouseEvent) {
    if (this.codeList && this.schemerService.userRole !== 'RO') {
      if (event.ctrlKey && getCodeListConflicts(this.codeList).hasConflict) return;
      if (this.canSort && !this.canSort(event.ctrlKey)) return;
      this.schemerService.sortCodes(this.codeList, event.ctrlKey);
      this.codeListChanged.emit(this.codeList);
    }
  }

  editProcessingAndFragments() {
    if (this.schemerService.userRole !== 'RO') {
      const affectedSolvers = (count: number) => lostSolverFragments(
        this.source, this.schemerService.codingScheme?.variableCodings ?? [], count
      );
      const dialogRef = this.editProcessingDialog.open(
        EditProcessingDialogComponent,
        {
          data: {
            affectedSolvers,
            codes: this.codeList,
            fragmenting: this.fragmenting,
            processing: this.processing
          }
        }
      );
      this.dialogContext.afterClosed(dialogRef).subscribe(dialogResult => {
        this.changeDetector.markForCheck();
        if (dialogResult && typeof dialogResult === 'object') {
          const dialogResultTyped: EditProcessingDialogData = dialogResult;
          const count = countFragments(dialogResultTyped.fragmenting);
          if (count === undefined || affectedSolvers(count)) return;
          const invalid = invalidFragmentReferences(this.codeList ?? [], count);
          if (invalid.length && !dialogResultTyped.removeInvalidReferences) return;
          invalid.forEach(({ rule }) => { delete rule.fragment; });
          if (this.fragmenting !== dialogResultTyped.fragmenting) {
            this.fragmenting = dialogResultTyped.fragmenting;
            this.fragmentingChanged.emit(this.fragmenting);
          }
          if (this.processing) {
            this.processing.splice(0);
            dialogResultTyped.processing.forEach(p => {
              if (this.processing) this.processing.push(p);
            });
          }
          this.processingChanged.emit(this.processing);
        }
      });
    }
  }
}
