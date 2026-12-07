import {
  Component, OnDestroy, OnInit, signal
} from '@angular/core';
import { Subject, takeUntil } from 'rxjs';

import { analyzeDerivedSources } from '@ngx-coding-components/services/derived-variable-sources';
import { planSourceReferences, removeSource, SourceChoice } from '@ngx-coding-components/services/source-references';
import { createBaseCoding } from '@ngx-coding-components/services/schemer-varlist-utils';
import { MatDialog } from '@angular/material/dialog';
import { TranslateService } from '@ngx-translate/core';
import {
  SchemerStandaloneMenuComponent
} from '@ngx-coding-components/schemer-standalone-menu.component';
import { UserRoleType } from '@ngx-coding-components/services/schemer.service';
import { analyzeVariableIdentifiers } from '@ngx-coding-components/services/schemer-identifier-validation';
import {
  MessageDialogComponent,
  MessageDialogData, MessageType
} from '@ngx-coding-components/dialogs/message-dialog.component';
import { SchemerComponent } from '@ngx-coding-components/schemer/schemer.component';
import { MatTooltipModule } from '@angular/material/tooltip';
import type { VariableInfoInput } from '@iqb/responses/variable-info';
import { CodingScheme, CodingSchemeVersionMajor, CodingSchemeVersionMinor } from '@iqbspecs/coding-scheme';
import { VeronaAPIService } from './verona-api.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styles: [
    `
      .source-review {
        max-width: 46rem;
        margin: auto;
        padding: 1rem;
        overflow: auto;
        height: 100vh;
        box-sizing: border-box;
        overflow-wrap: anywhere;
      }
      .source-review label, .source-review code, .source-review select { display: block; }
      .source-review label, .source-review button, .source-review details { margin-top: 1rem; }
      .source-review select, .source-review button { font: inherit; padding: .4rem; max-width: 100%; }
      .source-review select { width: 100%; min-height: 44px; margin-top: .25rem; }
      .source-review button { min-height: 44px; }
      .source-review summary { cursor: pointer; }
      .source-review code { margin-top: .25rem; }
      .source-review details iqb-schemer { display: flex; position: relative; height: 70vh; }
      .coder-body {
        box-sizing: border-box;
        position: absolute;
        width: 100%;
        height: 100%;
        top: 0;
        bottom: 0;
        padding: 0;
        margin: 0;
        flex-direction: row;
        justify-content: space-between;
        align-items: stretch;
      }

      .coder-body.standalone {
        padding-top: 64px;
      }
    `
  ],
  standalone: true,
  imports: [SchemerComponent, SchemerStandaloneMenuComponent, MatTooltipModule]
})
export class AppComponent implements OnInit, OnDestroy {
  private ngUnsubscribe = new Subject<void>();
  isStandalone: boolean = window === window.parent;
  readonly varList = signal<VariableInfoInput[]>([]);
  readonly codings = signal<CodingScheme | null>(null);
  readonly userRole = signal<UserRoleType>('RW_MAXIMAL');
  readonly pending = signal<(ReturnType<typeof planSourceReferences> & {
    targets: { id: string; alias?: string; previous?: string }[];
    readOnlyScheme: CodingScheme;
  }) | null>(null);

  readonly removeSource = removeSource;
  readonly showPreview = signal(false);
  readonly choiceError = signal('');
  title = 'schemer';
  constructor(
    private veronaAPIService: VeronaAPIService,
    private messageDialog: MatDialog,
    private translate: TranslateService
  ) { }

  ngOnInit(): void {
    this.veronaAPIService.sendVosReadyNotification(this.veronaAPIService.metadata);
    this.veronaAPIService.vosStartCommand
      .pipe(takeUntil(this.ngUnsubscribe))
      .subscribe(message => {
        this.pending.set(null);
        this.showPreview.set(false);
        this.choiceError.set('');
        const variables = message.variables || [];
        this.varList.set(variables);
        const { scheme: codings, versionStatus: compareVersionResult } = message;
        this.codings.set(codings);
        if (compareVersionResult !== 'OK') {
          let messageTextKey = 'schemer.version-mismatch.major-less';
          if (compareVersionResult === 'MINOR_GREATER') {
            messageTextKey = 'schemer.version-mismatch.minor-greater';
          } else if (compareVersionResult === 'MAJOR_GREATER') {
            messageTextKey = 'schemer.version-mismatch.major-greater';
          }
          this.messageDialog.open(MessageDialogComponent, {
            width: '400px',
            data: <MessageDialogData>{
              title: this.translate.instant('schemer.version-mismatch.title'),
              content: this.translate.instant('schemer.version-mismatch.content', {
                mismatch: this.translate.instant(messageTextKey),
                major: CodingSchemeVersionMajor,
                minor: CodingSchemeVersionMinor
              }),
              closeButtonLabel: this.translate.instant('close'),
              type: MessageType.warning
            }
          });
        }
        // Recovery needs the original alias namespace to identify each SOLVER source.
        // The conflict resolution applies the host variables after the user's decision.
        if (!analyzeVariableIdentifiers(variables, codings.variableCodings).hasProblems) {
          const current = codings.variableCodings;
          const originalNames = current.map(({ id, alias }) => ({ id, alias }));
          const byId = new Map(current.map(c => [c.id, c]));
          variables.forEach(vi => {
            const base = byId.get(vi.id);
            if (base) base.alias = vi.alias || vi.id;
            else current.push(createBaseCoding(vi));
          });
          if (current.length !== originalNames.length || current.some((c, i) => c.alias !== originalNames[i].alias)) {
            const plan = planSourceReferences(current, originalNames);
            codings.variableCodings = plan.preview;
            if (plan.choices.length) {
              const active = new Set(variables.map(v => v.id));
              const previous = new Map(originalNames.map(c => [c.id, c.alias]));
              const targets = current.filter(c => active.has(c.id) ||
                (c.sourceType !== 'BASE' && c.sourceType !== 'BASE_NO_VALUE'))
                .map(({ id, alias }) => ({ id, alias, previous: previous.get(id) }));
              this.pending.set({ ...plan, targets, readOnlyScheme: new CodingScheme(structuredClone(plan.preview)) });
            }
          }
        }
        const choices = this.pending()?.choices;
        const mode = choices || compareVersionResult === 'OK' ? 'load' : 'edit';
        const blocked = choices && new Set(choices.map(choice => choice.coding.id));
        this.veronaAPIService.sendVosSchemeChangedNotification(codings, mode, blocked);
        const role = message.schemerConfig?.role;
        if (role) {
          let userRole: UserRoleType = 'RW_MAXIMAL';
          if (role !== 'super') {
            userRole = ['guest', 'commenter'].includes(role) ? 'RO' : 'RW_MINIMAL';
          }
          this.userRole.set(userRole);
        }
      });
  }

  choose(choice: SourceChoice, targetId: string) {
    choice.targetId = targetId;
    this.choiceError.set('');
  }

  canApply(): boolean {
    const plan = this.pending();
    return !!plan && this.userRole() !== 'RO' && plan.choices.every(choice => (
      (choice.kind === 'source' && choice.targetId === removeSource) ||
      (plan.targets.some(v => v.id === choice.targetId && v.id !== choice.coding.id) &&
        (choice.kind !== 'formula' || !!plan.solverName(choice.targetId)))
    ));
  }

  applyChoices() {
    const plan = this.pending();
    const scheme = this.codings();
    if (!plan || !scheme || !this.canApply()) return;
    const updated = plan.project();
    const { cyclic } = analyzeDerivedSources(updated);
    const changed = new Set(plan.choices.map(choice => choice.coding.id));
    if ([...cyclic].some(c => changed.has(c.id))) {
      this.choiceError.set('Die Auswahl führt zu einer zyklischen Ableitung. Bitte prüfe die Quellen.');
      return;
    }
    scheme.variableCodings = updated;
    this.pending.set(null);
    this.emitCodingSchemeChanged();
  }

  emitCodingSchemeChanged() {
    if (this.pending()) return;
    this.veronaAPIService.sendVosSchemeChangedNotification(this.codings());
  }

  setNewVarlist(varList: VariableInfoInput[] | null) {
    if (varList) {
      this.varList.set(varList);
      const variableCodings = varList.map(createBaseCoding);
      this.codings.set(new CodingScheme(variableCodings));
    }
  }

  setNewCodingScheme(codings: CodingScheme | null) {
    if (codings) this.codings.set(codings);
  }

  setUserRole(newRole: UserRoleType) {
    this.userRole.set(newRole);
  }

  ngOnDestroy(): void {
    this.ngUnsubscribe.next();
    this.ngUnsubscribe.complete();
  }
}
