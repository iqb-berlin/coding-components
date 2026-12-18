import {
  OnChanges, OnDestroy,
  ChangeDetectorRef,
  Component, EventEmitter, Input, Output
} from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { MatIcon, MatIconRegistry } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatFormField } from '@angular/material/form-field';
import { MatButton, MatIconButton } from '@angular/material/button';
import { CdkTextareaAutosize } from '@angular/cdk/text-field';
import { FormsModule } from '@angular/forms';
import { MatInput } from '@angular/material/input';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatDialog } from '@angular/material/dialog';
import { MatCard, MatCardContent } from '@angular/material/card';
import { MatDivider } from '@angular/material/divider';
import { DomSanitizer } from '@angular/platform-browser';
import { CodingRule, RuleMethod, RuleSet } from '@iqbspecs/coding-scheme/coding-scheme.interface';
import { DialogContext } from '../../services/dialog-context';
import { RuleReferencePipe } from '../../pipes/rule-reference.pipe';
import { SchemerService, UserRoleType } from '../../services/schemer.service';
import {
  SelectCodeRuleReferenceDialogComponent,
  SelectCodeRuleReferenceDialogData
} from '../../dialogs/select-code-rule-reference-dialog.component';

const MATCH_WORD_SVG =
  'M40-199v-200h80v120h720v-120h80v200H40Zm342-161v-34h-3q-13 20-35 31.5T294-351' +
  'q-49 0-77-25.5T189-446q0-42 32.5-68.5T305-541q23 0 42.5 3.5T381-526v-14q0-27' +
  '-18.5-43T312-599q-21 0-39.5 9T241-564l-43-32q19-27 48-41t67-14q62 0 95 29.5' +
  't33 85.5v176h-59Zm-66-134q-32 0-49 12.5T250-446q0 20 15 32.5t39 12.5q32 0 ' +
  '54.5 -22.5T381-478q-14-8-32-12t-33-4Zm185 134v-401h62v113l-3 40h3q3-5 24-25.5' +
  't66-20.5q64 0 101 46t37 106q0 60-36.5 105.5T653-351q-41 0-62.5-18T563-397h-3' +
  'v37h-59Zm143-238q-40 0-62 29.5T560-503q0 37 22 66t62 29q40 0 62.5-29t22.5-66' +
  'q0-37-22.5-66T644-598Z';

const REGULAR_EXPRESSION_SVG =
  'M197-199q-56-57-86.5-130T80-482q0-80 30-153t87-130l57 57q-46 45-70 103.5' +
  'T160-482q0 64 24.5 122.5T254-256l-57 57Zm183-41q-25 0-42.5-17.5T320-300q0-25' +
  ' 17.5 -42.5T380-360q25 0 42.5 17.5T440-300q0 25-17.5 42.5T380-240Zm139-200v-71' +
  'l-61 36-40-70 61-35-61-35 40-70 61 36v-71h80v71l61-36 40 70-61 35 61 35-40 70' +
  '-61-36v71h-80Zm244 241-57-57q46-45 70-103.5T800-482q0-64-24.5-122.5T706-708' +
  'l57-57q56 57 86.5 130T880-482q0 80-30 153t-87 130Z';

const ARROW_RANGE_SVG =
  'M280-280 80-480l200-200 56 56-103 104h494L624-624l56-56 200 200-200 200-56-56 103-104H233l103 104-56 56Z';

const asSvg = (pathData: string):
string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960"><path d="${pathData}"/></svg>`;

@Component({
  selector: 'code-rule-list',
  templateUrl: './code-rule-list.component.html',
  styleUrls: ['./code-rule-list.component.scss'],
  standalone: true,
  imports: [MatTooltipModule, MatIcon, TranslateModule, MatIconButton, CdkTextareaAutosize,
    FormsModule, MatButton, MatFormField, MatInput, RuleReferencePipe, MatButtonToggle, MatButtonToggleGroup,
    MatMenu, MatMenuItem, MatMenuTrigger, MatCard, MatCardContent, MatDivider]
})
export class CodeRuleListComponent implements OnChanges, OnDestroy {
  private readonly dialogContext = new DialogContext(() => [
    this.schemerService.codingScheme, this.schemerService.userRole, this.ruleSet
  ]);

  ngOnChanges(): void {
    this.dialogContext.invalidate();
  }

  ngOnDestroy(): void {
    this.dialogContext.destroy();
  }

  @Output() codeRulesChanged = new EventEmitter<void>();
  @Output() deleteRuleSetRequested = new EventEmitter<void>();
  @Input() ruleSet?: RuleSet;
  @Input() userRole: UserRoleType = 'RW_MAXIMAL';
  @Input() fragmentMode: boolean = false;
  @Input() arrayMode: boolean = false;
  @Input() canDeleteRuleSet: boolean = false;
  showCodeButtonsOf: string = '';
  textRules: RuleMethod[] = ['MATCH', 'MATCH_REGEX'];
  numericRules: RuleMethod[] = [
    'NUMERIC_MATCH',
    'NUMERIC_FULL_RANGE',
    'NUMERIC_MIN',
    'NUMERIC_MORE_THAN',
    'NUMERIC_LESS_THAN',
    'NUMERIC_MAX'
  ];

  booleanRules: RuleMethod[] = ['IS_TRUE', 'IS_FALSE'];
  blankRules: RuleMethod[] = ['IS_EMPTY', 'IS_NULL'];

  constructor(
    public schemerService: SchemerService,
    public editRuleReferenceDialog: MatDialog,
    private iconRegistry: MatIconRegistry,
    private sanitizer: DomSanitizer,
    private changeDetector: ChangeDetectorRef
  ) {
    const icons = [
      { name: 'match-word', svg: asSvg(MATCH_WORD_SVG) },
      { name: 'regular-expression', svg: asSvg(REGULAR_EXPRESSION_SVG) },
      { name: 'arrow-range', svg: asSvg(ARROW_RANGE_SVG) }
    ];

    icons.forEach(icon => {
      iconRegistry.addSvgIconLiteral(icon.name, sanitizer.bypassSecurityTrustHtml(icon.svg));
    });
  }

  setCodeRulesChanged() {
    this.codeRulesChanged.emit();
  }

  addRule(ruleSet: RuleSet | undefined, newRuleMethod: RuleMethod) {
    if (ruleSet) {
      const newRule: CodingRule = {
        method: newRuleMethod
      };
      const paramCount = this.schemerService.ruleMethodParameterCount[newRuleMethod];
      if (paramCount !== 0) {
        newRule.parameters = [''];
        if (paramCount > 1) newRule.parameters.push('');
      }
      ruleSet.rules.push(newRule);
      this.setCodeRulesChanged();
    }
  }

  changeRule(ruleSet:RuleSet, ruleToChangeIndex: number, newRuleMethod: RuleMethod) {
    if (ruleSet && ruleToChangeIndex >= 0) {
      const rule = ruleSet.rules[ruleToChangeIndex];
      const paramCount = this.schemerService.ruleMethodParameterCount[newRuleMethod];
      if (paramCount !== 0) {
        if (
          (this.textRules.includes(rule.method) &&
            (newRuleMethod === 'NUMERIC_MATCH' || this.textRules.includes(newRuleMethod))) ||
          (rule.method === 'NUMERIC_MATCH' && this.textRules.includes(newRuleMethod))) {
          rule.parameters = ruleSet.rules[ruleToChangeIndex].parameters;
        } else {
          rule.parameters = [''];
        }
        if (rule.parameters && paramCount > 1) rule.parameters.push('');
      } else {
        rule.parameters = [];
      }
      rule.method = newRuleMethod;
      this.setCodeRulesChanged();
    }
  }

  deleteRule(ruleSet: RuleSet, ruleToDeleteIndex: number): void {
    if (!ruleSet) {
      return;
    }
    if (!ruleSet.rules || ruleToDeleteIndex < 0 || ruleToDeleteIndex >= ruleSet.rules.length) {
      return;
    }
    ruleSet.rules.splice(ruleToDeleteIndex, 1);
    this.setCodeRulesChanged();
  }

  editFragmentReference(rule: CodingRule) {
    if (rule && this.userRole !== 'RO' && this.schemerService.userRole !== 'RO') {
      const dialogRef = this.editRuleReferenceDialog.open(
        SelectCodeRuleReferenceDialogComponent, {
          width: '400px',
          data: <SelectCodeRuleReferenceDialogData>{
            isFragmentMode: true,
            value: rule.fragment
          },
          autoFocus: false
        });
      this.dialogContext.afterClosed(dialogRef).subscribe(dialogResult => {
        this.changeDetector.markForCheck();
        // ANY is a list keyword. An unrestricted fragment has no index in the scheme.
        if (dialogResult === 'ANY') {
          if (rule.fragment === undefined) return;
          delete rule.fragment;
        } else if (Number.isSafeInteger(dialogResult) && dialogResult >= 0 && dialogResult !== rule.fragment) {
          rule.fragment = dialogResult;
        } else {
          return;
        }
        this.setCodeRulesChanged();
      });
    }
  }
}
