import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges
} from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { MatDialog } from '@angular/material/dialog';
import { TranslateService, TranslateModule } from '@ngx-translate/core';
import { CodingSchemeProblem, CodingToTextMode } from '@iqb/responses';
import { BehaviorSubject, Subscription } from 'rxjs';
import {
  MatCard,
  MatCardSubtitle,
  MatCardContent
} from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenuTrigger, MatMenu, MatMenuItem } from '@angular/material/menu';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { MatInput } from '@angular/material/input';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import {
  MatButtonToggle,
  MatButtonToggleGroup
} from '@angular/material/button-toggle';
import { MatDivider } from '@angular/material/divider';
import { CodingFactory } from '@iqb/responses/coding-factory';
import {
  VariableCodingData,
  SourceProcessingType,
  CodeData,
  CodeType
} from '@iqbspecs/coding-scheme/coding-scheme.interface';
import type { VariableInfoInput } from '@iqb/responses/variable-info';
import { codeNumberDependents, dependentCodings, sourceIds } from '../services/derived-variable-sources';
import {
  ConfirmDialogComponent,
  ConfirmDialogData
} from '../dialogs/confirm-dialog.component';
import { unsafeFallbackTarget } from '../services/fallback-code-safety';
import { SchemerService, UserRoleType } from '../services/schemer.service';
import { DialogContext } from '../services/dialog-context';
import { sourceProcessingLabelKey } from '../services/source-processing-label';
import {
  createEmptyRuleSet, ensureResidualAutoManualInstruction, getCodeListConflicts, hasCodingRules,
  inferCodeType, isClosingCode, previewCodeTypeChange
} from '../services/schemer-code-ops';
import {
  GenerateCodingDialogComponent,
  GeneratedCodingData
} from './dialogs/generate-coding-dialog.component';
import {
  ShowCodingData,
  ShowCodingDialogComponent
} from '../dialogs/show-coding-dialog.component';
import { RichTextEditDialogComponent } from '../rich-text-editor/rich-text-edit-dialog.component';
import { sanitizeManualInstruction } from '../rich-text-editor/manual-instruction-sanitizer';
import { renderManualInstructionMath } from '../rich-text-editor/manual-instruction-math';
import { CodesTitleComponent } from './codes-title.component';

import {
  MessageDialogComponent,
  MessageDialogData,
  MessageType
} from '../dialogs/message-dialog.component';
import { SingleCodeComponent } from './single-code.component';
import { VariableAliasPipe } from '../pipes/variable-alias.pipe';
import {
  EditSourceParametersDialog,
  EditSourceParametersDialogData
} from './dialogs/edit-source-parameters-dialog.component';
import { validateVariableCodingChange } from '../services/schemer-identifier-validation';

@Component({
  selector: 'var-coding',
  templateUrl: './var-coding.component.html',
  styleUrls: ['./var-coding.component.scss'],
  standalone: true,
  imports: [
    MatFormField,
    MatLabel,
    MatInput,
    ReactiveFormsModule,
    FormsModule,
    MatMenuTrigger,
    MatIcon,
    MatIconButton,
    MatMenu,
    MatMenuItem,
    MatTooltipModule,
    MatCard,
    MatCardSubtitle,
    MatCardContent,
    TranslateModule,
    MatButtonToggleGroup,
    MatButtonToggle,
    MatDivider,
    CodesTitleComponent,
    SingleCodeComponent,
    VariableAliasPipe,
    MatButton
  ]
})
export class VarCodingComponent implements OnInit, OnDestroy, OnChanges {
  @Output() varCodingChanged = new EventEmitter<VariableCodingData | null>();
  @Input() userRole: UserRoleType = 'RW_MAXIMAL';
  _varCoding: VariableCodingData | null = null;
  private readonly dialogContext = new DialogContext(() => [
    this.schemerService.codingScheme, this.schemerService.userRole, this.varCoding
  ]);

  @Input()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  set varCoding(value: VariableCodingData | null) {
    if (value !== this._varCoding) this.dialogContext.invalidate();
    this._varCoding = value;
    this.applySolverResidualAutoInstructionDefault();
    this.updateHasResidualAutoCode();
    this.updateHasIntendedIncompleteAutoCode();
  }

  get varCoding(): VariableCodingData | null {
    return this._varCoding;
  }

  get sources(): string[] {
    return sourceIds(this.varCoding?.deriveSources);
  }

  get missingSources(): string[] {
    const scheme = this.schemerService.codingScheme;
    if (!this.varCoding || !scheme || this.varCoding.sourceType === 'BASE' ||
      this.varCoding.sourceType === 'BASE_NO_VALUE') return [];
    const availableIds = new Set(scheme.variableCodings.map(coding => coding.id));
    return this.sources.filter(source => !availableIds.has(source));
  }

  private static hasManualInstructionContent(html: string): boolean {
    const template = document.createElement('template');
    template.innerHTML = sanitizeManualInstruction(html);
    return Boolean(
      template.content.textContent?.replace(/[\s\u200B-\u200D\uFEFF]/g, '') ||
      template.content.querySelector('img, .iqb-math-formula, math')
    );
  }

  lastChangeFrom$ = new BehaviorSubject<string>('init');
  lastChangeFromSubscription: Subscription | null = null;
  varInfo: VariableInfoInput | undefined;
  hasResidualAutoCode = false;
  hasIntendedIncompleteAutoCode = false;

  constructor(
    public schemerService: SchemerService,
    private sanitizer: DomSanitizer,
    private translateService: TranslateService,
    private editTextDialog: MatDialog,
    private showCodingDialog: MatDialog,
    private confirmDialog: MatDialog,
    private generateCodingDialog: MatDialog,
    private messageDialog: MatDialog,
    private editSourceParametersDialog: MatDialog,
    private changeDetector: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.lastChangeFromSubscription = this.lastChangeFrom$
      .subscribe(source => {
        this.changeDetector.markForCheck();
        if (source !== 'init') {
          this.updateHasResidualAutoCode();
          this.updateHasIntendedIncompleteAutoCode();
          this.varCodingChanged.emit(this.varCoding);
        }
      });
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['userRole']) this.dialogContext.invalidate();
    this.updateVarInfo();
  }

  updateVarInfo() {
    this.varInfo = this.varCoding ?
      this.schemerService.getVarInfoByCoding(this.varCoding) :
      undefined;
  }

  updateHasResidualAutoCode() {
    this.hasResidualAutoCode = this.varCoding ?
      !!(this.varCoding.codes || []).find(c => c.type === 'RESIDUAL_AUTO') :
      false;
  }

  updateHasIntendedIncompleteAutoCode() {
    this.hasIntendedIncompleteAutoCode = this.varCoding ?
      !!(this.varCoding.codes || []).find(
        c => c.type === 'INTENDED_INCOMPLETE'
      ) :
      false;
  }

  applySolverResidualAutoInstructionDefault() {
    if (this.varCoding?.sourceType === 'SOLVER') {
      (this.varCoding.codes || []).forEach(ensureResidualAutoManualInstruction);
    }
  }

  getSanitizedText(text: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(
      renderManualInstructionMath(text)
    );
  }

  editTextDialog_manualInstruction(): void {
    if (this.varCoding) {
      const dialogRef = this.editTextDialog.open(RichTextEditDialogComponent, {
        width: '1100px',
        data: {
          title: this.translateService.instant(
            'manual-instruction.coding.prompt-edit'
          ),
          content: this.varCoding.manualInstruction || '',
          defaultFontSize: 20,
          editorHeightPx: 400
        },
        autoFocus: false
      });
      this.dialogContext.afterClosed(dialogRef).subscribe(dialogResult => {
        this.changeDetector.markForCheck();
        if (typeof dialogResult === 'string' && this.varCoding) {
          this.varCoding.manualInstruction = dialogResult;
          this.varCodingChanged.emit(this.varCoding);
        }
      });
    }
  }

  wipeInstructions() {
    if (this.varCoding && this.schemerService.userRole !== 'RO') {
      this.varCoding.manualInstruction = '';
      this.varCodingChanged.emit(this.varCoding);
    }
  }

  codingAsText() {
    if (this.varCoding) {
      const deriveSourcesAliases = this.sources.map(
        ds => this.schemerService.getVariableAliasById(ds)
      );
      const dialogRef = this.showCodingDialog.open(ShowCodingDialogComponent, {
        width: '1000px',
        data: <ShowCodingData>{
          varCoding: { ...this.varCoding, deriveSources: deriveSourcesAliases },
          mode: this.schemerService.codingToTextMode
        }
      });
      this.dialogContext.afterClosed(dialogRef).subscribe(dialogResult => {
        this.changeDetector.markForCheck();
        if (typeof dialogResult === 'string') {
          this.schemerService.setCodingToTextMode(
            dialogResult as CodingToTextMode
          );
        }
      });
    }
  }

  deactivateBaseVar() {
    if (this.schemerService.codingScheme && this.varCoding?.sourceType === 'BASE') {
      if (
        this.schemerService.codingScheme.variableCodings.filter(
          c => c.sourceType === 'BASE'
        ).length > 1
      ) {
        const dependents = dependentCodings(this.schemerService.codingScheme.variableCodings, this.varCoding.id);
        const prompt = this.translateService.instant('schemer.deactivate-base.prompt');
        const warning = dependents.length ? this.translateService.instant('schemer.deactivate-base.dependents', {
          variables: dependents.map(c => c.alias || c.id).join(', ')
        }) : '';
        const dialogRef = this.confirmDialog.open(ConfirmDialogComponent, {
          width: '400px',
          data: <ConfirmDialogData>{
            title: this.translateService.instant('schemer.deactivate-base.title', {
              variable: this.varCoding.alias || this.varCoding.id
            }),
            content: [prompt, warning].filter(Boolean).join(' '),
            confirmButtonLabel: this.translateService.instant('schemer.deactivate-base.confirm'),
            showCancel: true
          }
        });
        this.dialogContext.afterClosed(dialogRef).subscribe(result => {
          this.changeDetector.markForCheck();
          if (result === true && this.schemerService.codingScheme) {
            if (this.varCoding && this.varCoding.sourceType === 'BASE') {
              this.schemerService.codingScheme.variableCodings =
                this.schemerService.codingScheme.variableCodings.filter(
                  c => c.id !== this.varCoding?.id
                );
              const noValueVarCoding = CodingFactory.createBaseCodingVariable(
                this.varCoding.id,
                'BASE_NO_VALUE'
              );
              if (this.varCoding.alias) noValueVarCoding.alias = this.varCoding.alias;
              this.schemerService.codingScheme.variableCodings.push(
                noValueVarCoding
              );
              this.varCodingChanged.emit(noValueVarCoding);
              this.varCoding = null;
            }
          }
        });
      }
    }
  }

  private showWarning(title: string, content: string) {
    const ref = this.messageDialog.open(MessageDialogComponent, {
      width: '500px',
      data: <MessageDialogData>{
        type: MessageType.warning,
        title: this.translateService.instant(title),
        content
      }
    });
    this.dialogContext.afterClosed(ref).subscribe();
  }

  readonly canSortCodes = (renumber: boolean): boolean => {
    const coding = this.varCoding;
    const scheme = this.schemerService.codingScheme;
    if (!coding?.codes || this.schemerService.userRole === 'RO') return false;

    if (coding.codeModel === 'MANUAL_ONLY' && coding.codes.some(hasCodingRules)) {
      this.showWarning('code.prompt.sort', this.translateService.instant('code.sort-hidden-rules'));
      return false;
    }

    // Both Ctrl shortcuts must check dependencies before changing any labels, types or IDs.
    if (renumber) {
      if (!scheme) {
        this.showWarning('code.renumber-blocked', this.translateService.instant('code.missing-scheme'));
        return false;
      }
      const targets = codeNumberDependents(coding, scheme.variableCodings);
      if (targets.length) {
        this.showWarning('code.renumber-blocked', this.translateService.instant('code.number-dependents', {
          targets: targets.map(c => `${c.alias || c.id} (${c.sourceType})`).join(', ')
        }));
        return false;
      }
    }
    return true;
  };

  private inferAndSortCodes() {
    const coding = this.varCoding;
    const codes = coding?.codes;
    if (!coding || !codes?.length || getCodeListConflicts(codes).hasConflict || !this.canSortCodes(true)) return;

    // Sorting also changes IDs. Keep both the original order and the original
    // objects untouched until the entire operation has been accepted.
    const preview = codes.map(code => {
      const type = inferCodeType(code);
      const next = type && previewCodeTypeChange(
        code, codes, type, this.schemerService.userRole, this.schemerService.orderOfCodeTypes
      );
      return next ? { ...next, label: '' } : { ...code };
    });
    const sorted = preview.slice();
    this.schemerService.sortCodes(sorted, true);
    const apply = () => {
      coding.codes = sorted;
      this.varCodingChanged.emit(coding);
    };
    const changes = preview.flatMap((next, index) => {
      const code = codes[index];
      if (code.id === next.id && code.type === next.type && code.label === next.label &&
          (code.score ?? 0) === (next.score ?? 0)) return [];
      return [this.translateService.instant('code.infer.change', {
        id: code.id,
        newId: next.id,
        type: this.translateService.instant(`code.prompt.add-${code.type || 'UNSET'}`),
        newType: this.translateService.instant(`code.prompt.add-${next.type || 'UNSET'}`),
        label: code.label || '–',
        newLabel: next.label || '–',
        from: code.score ?? 0,
        to: next.score ?? 0
      })];
    });
    if (!changes.length && sorted.every((code, index) => code === preview[index])) return;

    const original = JSON.stringify(codes);
    const model = coding.codeModel;
    const dialog = this.confirmDialog.open(ConfirmDialogComponent, {
      width: '540px',
      data: {
        title: this.translateService.instant(changes.length ? 'code.infer.title' : 'code.infer.sort'),
        content: [...changes, this.translateService.instant('code.infer.effects')].join('\n'),
        confirmButtonLabel: this.translateService.instant('code.infer.confirm'),
        showCancel: true
      } satisfies ConfirmDialogData
    });
    this.dialogContext.afterClosed(dialog).subscribe(confirmed => {
      if (confirmed === true && coding.codes === codes && coding.codeModel === model &&
          JSON.stringify(codes) === original && this.canSortCodes(true)) apply();
    });
  }

  private canGenerateCoding(coding: VariableCodingData): boolean {
    if (!coding.codes?.length) return true;
    const scheme = this.schemerService.codingScheme;
    if (!scheme) {
      this.showWarning('code.generate-blocked', this.translateService.instant('code.generate-missing-scheme'));
      return false;
    }
    // Even reusing the same set of IDs can assign a different answer to an existing number.
    const targets = codeNumberDependents(coding, scheme.variableCodings);
    if (!targets.length) return true;
    this.showWarning('code.generate-blocked', this.translateService.instant('code.generate-dependents', {
      targets: targets.map(c => `${c.alias || c.id} (${c.sourceType})`).join(', ')
    }));
    return false;
  }

  smartSchemer(event: MouseEvent) {
    if (this.varCoding && this.schemerService.userRole !== 'RO') {
      // On macOS a Ctrl-click with the primary button can produce only
      // contextmenu. Never commit a change directly from a context menu.
      const contextMenu = event.type === 'contextmenu';
      if (contextMenu) {
        if (!event.ctrlKey || event.button !== 0) return;
        event.preventDefault();
      }
      if (event.ctrlKey) {
        this.inferAndSortCodes();
      } else {
        const dialogRef = this.generateCodingDialog.open(
          GenerateCodingDialogComponent,
          {
            width: '1000px',
            data: this.varInfo
          }
        );
        this.dialogContext.afterClosed(dialogRef).subscribe(dialogResult => {
          this.changeDetector.markForCheck();
          if (
            typeof dialogResult !== 'undefined' &&
            dialogResult !== false &&
            dialogResult !== null &&
            this.varCoding && this.canGenerateCoding(this.varCoding)
          ) {
            const newCoding = dialogResult as GeneratedCodingData;

            Object.assign(this.varCoding, {
              processing: newCoding.processing,
              fragmenting: newCoding.fragmenting,
              manualInstruction: VarCodingComponent.hasManualInstructionContent(
                this.varCoding.manualInstruction || ''
              ) ? this.varCoding.manualInstruction :
                newCoding.manualInstruction || '',
              codeModel: newCoding.codeModel,
              codes: newCoding.codes
            });

            this.applySolverResidualAutoInstructionDefault();
            this.updateHasResidualAutoCode();
            this.updateHasIntendedIncompleteAutoCode();
            this.varCodingChanged.emit(this.varCoding);
          }
        });
      }
    }
  }

  private allowNewCode(source: VariableCodingData, code: CodeData): boolean {
    const scheme = this.schemerService.codingScheme;
    if (!scheme || !isClosingCode(code.type) || typeof code.id !== 'number') return true;
    const unsafe = unsafeFallbackTarget(source, code.id, scheme.variableCodings);
    if (!unsafe) return true;
    this.showWarning('code.prompt.add', this.translateService.instant('code.change-type.unsafe-fallback', {
      id: code.id, targets: `${unsafe.alias || unsafe.id} (${unsafe.sourceType})`
    }));
    return false;
  }

  addCode(codeType: CodeType) {
    if (this.varCoding && this.varCoding.codes) {
      const nextCodes = this.varCoding.codes.slice();
      const addResult = this.schemerService.addCode(
        nextCodes,
        codeType,
        this.varInfo?.multiple || false
      );
      if (typeof addResult === 'string') {
        this.messageDialog.open(MessageDialogComponent, {
          width: '400px',
          data: <MessageDialogData>{
            title: this.translateService.instant('code.prompt.add'),
            content: this.translateService.instant(addResult),
            type: MessageType.error
          }
        });
      } else if (this.allowNewCode(this.varCoding, addResult)) {
        this.varCoding.codes = nextCodes;
        if (this.varCoding.codeModel === 'MANUAL_ONLY' && !isClosingCode(addResult.type)) {
          addResult.ruleSets = [createEmptyRuleSet(this.varInfo?.multiple)];
        }
        this.applySolverResidualAutoInstructionDefault();
        this.updateHasResidualAutoCode();
        this.updateHasIntendedIncompleteAutoCode();
        this.varCodingChanged.emit(this.varCoding);
      }
    }
  }

  canPasteSingleCode(): boolean {
    if (!this.varCoding || !this.varCoding.codes) {
      return false;
    }
    return this.schemerService.canPasteSingleCodeInto(this.varCoding.codes);
  }

  pasteSingleCode() {
    if (!this.varCoding || !this.varCoding.codes) {
      return;
    }
    const warningKeys = this.schemerService.getPasteSingleCodeWarningKeys(
      this.varCoding,
      this.varInfo
    );
    if (warningKeys.length > 0) {
      const warningContent = [
        this.translateService.instant('code.paste-warning.content'),
        ...warningKeys.map(key => this.translateService.instant(key))
      ].join(' ');
      const dialogRef = this.confirmDialog.open(ConfirmDialogComponent, {
        width: '500px',
        data: <ConfirmDialogData>{
          title: this.translateService.instant('code.paste-warning.title'),
          content: warningContent,
          confirmButtonLabel: this.translateService.instant('code.paste-warning.confirm'),
          showCancel: true
        }
      });
      this.dialogContext.afterClosed(dialogRef).subscribe(result => {
        this.changeDetector.markForCheck();
        if (result === true) this.performPasteSingleCode();
      });
      return;
    }
    this.performPasteSingleCode();
  }

  private performPasteSingleCode() {
    if (!this.varCoding || !this.varCoding.codes) {
      return;
    }
    const problemsBeforePaste = this.schemerService.getCodingProblemsForVarCoding(
      this.varCoding
    );
    const nextCodes = this.varCoding.codes.slice();
    const pasteResult = this.schemerService.pasteSingleCode(nextCodes);
    if (typeof pasteResult === 'string') {
      this.messageDialog.open(MessageDialogComponent, {
        width: '400px',
        data: <MessageDialogData>{
          title: this.translateService.instant('code.prompt.add'),
          content: this.translateService.instant(pasteResult),
          type: MessageType.error
        }
      });
    } else if (this.allowNewCode(this.varCoding, pasteResult)) {
      this.varCoding.codes = nextCodes;
      if (this.varCoding.codeModel === 'MANUAL_ONLY' && hasCodingRules(pasteResult)) {
        this.varCoding.codeModel = 'MANUAL_AND_RULES';
      }
      this.applySolverResidualAutoInstructionDefault();
      this.updateHasResidualAutoCode();
      this.updateHasIntendedIncompleteAutoCode();
      this.varCodingChanged.emit(this.varCoding);
      const newProblems = VarCodingComponent.getNewCodingProblems(
        problemsBeforePaste,
        this.schemerService.getCodingProblemsForVarCoding(this.varCoding)
      );
      if (newProblems.length > 0) this.showPasteValidationWarning(newProblems);
    }
  }

  private static getNewCodingProblems(
    beforeProblems: CodingSchemeProblem[],
    afterProblems: CodingSchemeProblem[]
  ): CodingSchemeProblem[] {
    const beforeProblemKeys = new Set(beforeProblems.map(problem => (
      VarCodingComponent.getCodingProblemKey(problem)
    )));
    return afterProblems.filter(problem => (
      !beforeProblemKeys.has(VarCodingComponent.getCodingProblemKey(problem))
    ));
  }

  private static getCodingProblemKey(problem: CodingSchemeProblem): string {
    return [
      problem.variableId,
      problem.type,
      problem.breaking ? 'breaking' : 'warning',
      problem.code || ''
    ].join('|');
  }

  private showPasteValidationWarning(problems: CodingSchemeProblem[]): void {
    const problemDescriptions = Array.from(
      new Set(problems.map(problem => this.translateService.instant(
        `coding-problem.${problem.type}`
      )))
    );
    this.messageDialog.open(MessageDialogComponent, {
      width: '500px',
      data: <MessageDialogData>{
        title: this.translateService.instant('code.post-paste-validation.title'),
        content: [
          this.translateService.instant('code.post-paste-validation.content'),
          ...problemDescriptions
        ].join(' '),
        type: problems.some(problem => problem.breaking) ?
          MessageType.error :
          MessageType.warning
      }
    });
  }

  processingLabelKey(processingId: SourceProcessingType): string {
    return sourceProcessingLabelKey(processingId, this.varCoding?.sourceType);
  }

  editSourceParameters() {
    if (this.schemerService.userRole !== 'RO' && this.varCoding) {
      const dialogRef = this.editSourceParametersDialog.open(
        EditSourceParametersDialog,
        {
          width: '600px',
          minHeight: '400px',
          data: <EditSourceParametersDialogData>{
            selfId: this.varCoding.id,
            selfAlias: this.varCoding.alias || this.varCoding.id,
            sourceType: this.varCoding.sourceType,
            sourceParameters: this.varCoding.sourceParameters,
            deriveSources: this.sources
          }
        }
      );
      this.dialogContext.afterClosed(dialogRef).subscribe(dialogResult => {
        this.changeDetector.markForCheck();
        if (
          dialogResult && typeof dialogResult === 'object' &&
          this.varCoding
        ) {
          const {
            selfAlias, sourceType, sourceParameters, deriveSources
          } =
            dialogResult as EditSourceParametersDialogData;

          const prospectiveCoding: VariableCodingData = {
            ...this.varCoding,
            alias: selfAlias,
            sourceType,
            sourceParameters,
            deriveSources
          };
          const hasCodingScheme = !!this.schemerService.codingScheme;
          const variableCodings =
            this.schemerService.codingScheme?.variableCodings ||
            [this.varCoding];
          const identifierAnalysis = validateVariableCodingChange(
            hasCodingScheme ? this.schemerService.varList : [],
            variableCodings,
            {
              coding: prospectiveCoding,
              replacedCodingId: this.varCoding.id
            }
          );
          if (identifierAnalysis.hasProblems) {
            this.messageDialog.open(MessageDialogComponent, {
              width: '400px',
              data: <MessageDialogData>{
                title: this.translateService.instant('schemer.rename.error.title'),
                content: this.translateService.instant('data-error.variable-id.double'),
                type: MessageType.error
              }
            });
            return;
          }

          this.applySourceParameters(prospectiveCoding);
        }
      });
    }
  }

  private applySourceParameters(prospectiveCoding: VariableCodingData): void {
    const current = this.varCoding;
    if (!current) return;
    const save = () => {
      const {
        alias, sourceType, sourceParameters, deriveSources
      } = prospectiveCoding;
      Object.assign(current, {
        alias, sourceType, sourceParameters, deriveSources
      });
      this.applySolverResidualAutoInstructionDefault();
      this.updateVarInfo();
      this.varCodingChanged.emit(current);
    };
    const arrayRuleSets = this.varInfo?.multiple ?
      (current.codes || []).flatMap(code => code.ruleSets || [])
        .filter(set => set.valueArrayPos !== undefined) : [];
    if (!arrayRuleSets.length || this.schemerService.getVarInfoByCoding(prospectiveCoding)?.multiple !== false) {
      save();
      return;
    }

    const confirmation = this.confirmDialog.open(ConfirmDialogComponent, {
      width: '500px',
      autoFocus: false,
      data: <ConfirmDialogData>{
        title: this.translateService.instant('derive-processing.remove-array-references.title'),
        content: this.translateService.instant('derive-processing.remove-array-references.content'),
        confirmButtonLabel: this.translateService.instant('derive-processing.remove-array-references.confirm'),
        showCancel: true
      }
    });
    this.dialogContext.afterClosed(confirmation).subscribe(confirmed => {
      this.changeDetector.markForCheck();
      if (confirmed !== true) return;
      arrayRuleSets.forEach(set => { delete set.valueArrayPos; });
      save();
    });
  }

  ngOnDestroy(): void {
    this.dialogContext.destroy();
    if (this.lastChangeFromSubscription !== null) this.lastChangeFromSubscription.unsubscribe();
  }
}
