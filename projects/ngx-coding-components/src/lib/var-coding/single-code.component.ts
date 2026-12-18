import {
  Component, EventEmitter, Input, OnDestroy, Output
} from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { MatDialog } from '@angular/material/dialog';
import { FormsModule, NgModel, ReactiveFormsModule } from '@angular/forms';
import { MatInput } from '@angular/material/input';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDivider } from '@angular/material/divider';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import {
  CodeData,
  CodeModelType,
  CodeType,
  VariableCodingData
} from '@iqbspecs/coding-scheme/coding-scheme.interface';
import type { VariableInfoInput } from '@iqb/responses/variable-info';
import { SchemerService } from '../services/schemer.service';
import {
  freeCodeNumber, hasCodingRules, isClosingCode, isSafeFallbackSum, previewCodeTypeChange, usesImplicitZero
} from '../services/schemer-code-ops';
import { ConfirmDialogComponent, ConfirmDialogData } from '../dialogs/confirm-dialog.component';
import { MessageDialogComponent, MessageType } from '../dialogs/message-dialog.component';
import { codeNumberDependents } from '../services/derived-variable-sources';
import { DialogContext } from '../services/dialog-context';
import { CodeRulesComponent } from './code-rules/code-rules.component';
import { CodeInstructionComponent } from './code-instruction.component';

@Component({
  selector: 'single-code',
  templateUrl: 'single-code.component.html',
  styles: `
    .code {
      display: grid;
      grid-template-columns: 48px minmax(0, 1fr) 48px 48px;
      gap: 10px;
      margin-bottom: 10px;
    }
    .code.with-instruction {
      grid-template-columns: 48px minmax(0, 3fr) minmax(0, 2fr) 48px 48px;
    }
    .code-content, .side-instruction {
      min-width: 0;
    }
    .code-main-data {
      background-color: whitesmoke;
      flex-wrap: wrap;
    }
    .code-main-data > mat-form-field {
      flex-shrink: 0;
    }
    .hidden-rules {
      padding: 4px 8px;
      background: #fff4d5;
      overflow-wrap: anywhere;
    }
    @container var-coding (max-width: 800px) {
      .code, .code.with-instruction {
        grid-template-columns: 48px minmax(0, 1fr) 48px 48px;
      }
      .code-type {
        grid-column: 1;
        grid-row: 1;
      }
      .copy-code {
        grid-column: 3;
        grid-row: 1;
      }
      .delete-code {
        grid-column: 4;
        grid-row: 1;
      }
      .code-content {
        grid-column: 1 / -1;
        grid-row: 2;
      }
      .side-instruction {
        grid-column: 1 / -1;
        grid-row: 3;
      }
    }
    .not-unique-id {
      border: orange solid 2px;
    }
    .correct {
      border: limegreen solid 2px;
    }
    .unique-id, .not-correct {
      border: transparent solid 2px;
    }
    .type-residual-auto {
      background: bisque;
      padding: 10px 4px;
    }
    .type-no-residual-auto {
      padding-left: 8px;
    }
    .type-intended-incomplete {
      background: bisque;
      padding: 15px 4px;
    }
  `,
  standalone: true,
  imports: [
    MatButton,
    MatIconButton,
    MatTooltipModule,
    MatIcon,
    MatFormField,
    MatLabel,
    MatInput,
    ReactiveFormsModule,
    FormsModule,
    TranslateModule,
    CodeRulesComponent,
    CodeInstructionComponent,
    MatDivider,
    MatMenu,
    MatMenuItem,
    MatMenuTrigger
  ]
})
export class SingleCodeComponent implements OnDestroy {
  @Output() codeDataChanged = new EventEmitter<CodeData>();
  @Output() codeModelChange = new EventEmitter<CodeModelType>();
  @Input() code: CodeData | undefined;
  @Input() variableCoding?: VariableCodingData;
  @Input() allCodes: CodeData[] | undefined;
  @Input() varInfo: VariableInfoInput | undefined;
  @Input() fragmentMode: boolean | undefined;
  @Input() codeIndex: number | undefined;
  @Input() codeModel: CodeModelType | undefined;
  @Input() sourceType: VariableCodingData['sourceType'] | undefined;
  @Input() hasResidualAutoCode = false;
  @Input() hasIntendedIncompleteAutoCode = false;

  private readonly dialogContext = new DialogContext(() => [
    this.schemerService.codingScheme, this.schemerService.userRole, this.variableCoding,
    this.code, this.allCodes, this.codeModel
  ]);

  constructor(
    public schemerService: SchemerService,
    private dialog: MatDialog,
    private translate: TranslateService
  ) {}

  ngOnDestroy() {
    this.dialogContext.destroy();
  }

  canCopySingleCode(): boolean {
    if (this.schemerService.userRole === 'RO') {
      return false;
    }
    return !!this.code;
  }

  copySingleCode() {
    if (!this.code) {
      return;
    }
    this.schemerService.copySingleCode(this.code);
  }

  private numberEdit?: { code: CodeData; initial: CodeData['id'] };

  get codeNumberModel() {
    // Keep the text being typed independent of the last value sent to the host.
    return this.numberEdit && this.numberEdit.code === this.code ? this.numberEdit.initial : this.code?.id;
  }

  codeNumberProblem(id: number | null): string | null {
    if (id === null || id === undefined) return null;
    if (!Number.isSafeInteger(id)) return 'code.invalid-number';
    if (id === 0 && this.allCodes?.some(usesImplicitZero)) return 'coding-problem.IMPLICIT_ZERO_CONFLICT';
    return this.allCodes?.some((other, index) => index !== this.codeIndex && other !== this.code && other.id === id) ?
      'coding-problem.DUPLICATE_CODE_ID' : null;
  }

  setCodeNumber(id: number | null) {
    if (!this.code || !this.canEditScoring) return;
    if (this.numberEdit?.code !== this.code) this.numberEdit = { code: this.code, initial: this.code.id };
    // A conflicting multi-digit edit must not leave the first digit as the saved ID.
    const next = id !== null && !this.codeNumberProblem(id) ? id : this.numberEdit.initial;
    if (this.code.id === next) return;
    this.code.id = next;
    this.setCodeChanged();
  }

  restoreCodeNumber(field: NgModel) {
    this.numberEdit = undefined;
    if (this.code && field.value !== this.code.id) {
      field.control.setValue(this.code.id, { emitViewToModelChange: false });
    }
  }

  get hasHiddenRules(): boolean {
    return this.codeModel === 'MANUAL_ONLY' && !!this.code && hasCodingRules(this.code);
  }

  get canEditScoring(): boolean {
    return this.schemerService.userRole !== 'RO' && !this.hasHiddenRules;
  }

  showRules() {
    if (!this.hasHiddenRules || this.schemerService.userRole === 'RO') return;
    this.codeModel = 'MANUAL_AND_RULES';
    this.codeModelChange.emit(this.codeModel);
  }

  deleteCode(codeIndex?: number) {
    if (this.canEditScoring && this.allCodes && typeof codeIndex !== 'undefined') {
      this.schemerService.deleteCode(this.allCodes, codeIndex);
      this.setCodeChanged();
    }
  }

  setCodeChanged() {
    if (this.schemerService.userRole !== 'RO') this.codeDataChanged.emit(this.code);
  }

  canChangeType(type: CodeType): boolean {
    return this.canEditScoring &&
      (!isClosingCode(type) || !this.allCodes?.some(other => other !== this.code && isClosingCode(other.type)));
  }

  private codeConsumers(): VariableCodingData[] {
    const scheme = this.schemerService.codingScheme;
    if (!scheme || !this.variableCoding) return [];
    return codeNumberDependents(this.variableCoding, scheme.variableCodings);
  }

  private allowFallbackId(id: number): boolean {
    const source = this.variableCoding;
    const scheme = this.schemerService.codingScheme;
    if (!source || !scheme) return true;
    const unsafe = this.codeConsumers().filter(target => target.sourceType === 'SUM_CODE' &&
      !isSafeFallbackSum(target, source, id, scheme.variableCodings));
    if (!unsafe.length) return true;
    const dialog = this.dialog.open(MessageDialogComponent, {
      data: {
        type: MessageType.warning,
        content: this.translate.instant('code.change-type.unsafe-sum', {
          id, targets: unsafe.map(target => `${target.alias || target.id} (SUM_CODE)`).join(', ')
        })
      }
    });
    this.dialogContext.afterClosed(dialog).subscribe();
    return false;
  }

  setCodeType(type: CodeType) {
    const code = this.code;
    if (!code || !this.canChangeType(type)) return;
    const next = previewCodeTypeChange(
      code,
      this.allCodes ?? [],
      type,
      this.schemerService.userRole,
      this.schemerService.orderOfCodeTypes,
      this.varInfo?.multiple
    );
    if (!next) return;

    const consumers = this.codeConsumers();
    // A former rule ID must not start matching every other answer in a
    // concatenation or sum. Reserve it as well as all remaining IDs.
    if (consumers.length && isClosingCode(type) && code.type !== type &&
        (!isClosingCode(code.type) || code.type === 'RESIDUAL') &&
        typeof next.id === 'number' && next.id === code.id) {
      next.id = freeCodeNumber(this.allCodes ?? [code]);
    }

    const checkSum = () => !isClosingCode(type) || typeof next.id !== 'number' ||
      (isClosingCode(code.type) && code.type !== 'RESIDUAL' && code.id === next.id) ||
      this.allowFallbackId(next.id);
    if (!checkSum()) return;
    const apply = () => {
      Object.assign(code, next);
      this.setCodeChanged();
    };
    const changes: string[] = [];
    if ((code.score ?? 0) !== (next.score ?? 0)) {
      changes.push(this.translate.instant('code.change-type.score', { from: code.score ?? 0, to: next.score }));
      if (hasCodingRules(code) && next.ruleSets === code.ruleSets) {
        changes.push(this.translate.instant('code.change-type.keep-rules'));
      }
    }
    if (code.ruleSets?.length && next.ruleSets !== code.ruleSets) {
      changes.push(this.translate.instant('code.change-type.rules'));
    }
    if (code.manualInstruction && code.manualInstruction !== next.manualInstruction) {
      changes.push(this.translate.instant('code.change-type.instruction'));
    }
    if (code.id !== next.id) {
      changes.push(this.translate.instant('code.change-type.id', { from: code.id, to: next.id }));
    }
    if (consumers.length && (changes.length || isClosingCode(type) || isClosingCode(code.type))) {
      changes.push(this.translate.instant('code.change-type.dependents', {
        targets: consumers.map(target => `${target.alias || target.id} (${target.sourceType})`).join(', '), id: next.id
      }));
    }
    if (!changes.length) {
      apply();
      return;
    }

    const snapshot = () => JSON.stringify([this.allCodes, code, this.codeConsumers()]);
    const original = snapshot();
    const dialog = this.dialog.open(ConfirmDialogComponent, {
      width: '500px',
      data: {
        title: this.translate.instant('code.change-type.title', {
          type: this.translate.instant(`code.prompt.add-${type}`)
        }),
        content: changes.join(' '),
        confirmButtonLabel: this.translate.instant('code.change-type.confirm'),
        showCancel: true
      } satisfies ConfirmDialogData
    });
    this.dialogContext.afterClosed(dialog).subscribe(confirmed => {
      if (confirmed === true && this.canChangeType(type) && snapshot() === original && checkSum()) apply();
    });
  }

  showResidualAutoManualInstruction(): boolean {
    return this.sourceType === 'SOLVER';
  }

  showManualOnlyInstruction(): boolean {
    if (!this.code) return false;
    if (this.code.type === 'RESIDUAL_AUTO') return this.showResidualAutoManualInstruction();
    return this.code.type !== 'INTENDED_INCOMPLETE';
  }

  showSideInstruction(): boolean {
    if (!this.code) return false;
    if (this.code.type === 'RESIDUAL_AUTO') return this.showResidualAutoManualInstruction();
    if (this.code.type === 'INTENDED_INCOMPLETE') return !!this.code.manualInstruction;
    return true;
  }

  suppressResidualAutoWarning(): boolean {
    return this.showResidualAutoManualInstruction();
  }

  setCodeInvalid() {
    if (this.canEditScoring && this.code) {
      this.code.id = 'INVALID';
      this.setCodeChanged();
    }
  }

  setCodeValid() {
    if (this.canEditScoring && this.code && this.allCodes) {
      const id = freeCodeNumber(this.allCodes, 0);
      if (isClosingCode(this.code.type) && !this.allowFallbackId(id)) return;
      this.code.id = id;
      this.setCodeChanged();
    }
  }
}
