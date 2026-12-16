import {
  Component, computed, OnDestroy, OnInit, signal
} from '@angular/core';
import { Subject, takeUntil } from 'rxjs';

import { SourceReview } from '@ngx-coding-components/services/source-review';
import { SourceChoicesComponent } from '@ngx-coding-components/dialogs/source-choices.component';
import { createBaseCoding, planHostSourceReferences } from '@ngx-coding-components/services/schemer-varlist-utils';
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
      .source-review details { margin-top: 1rem; }
      .source-review summary { cursor: pointer; }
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
  imports: [SchemerComponent, SchemerStandaloneMenuComponent, MatTooltipModule, SourceChoicesComponent]
})
export class AppComponent implements OnInit, OnDestroy {
  private ngUnsubscribe = new Subject<void>();
  isStandalone: boolean = window === window.parent;
  readonly hostVariables = signal<VariableInfoInput[] | undefined>(undefined);
  readonly varList = computed(() => this.hostVariables() ?? []);
  readonly codings = signal<CodingScheme | null>(null);
  readonly userRole = signal<UserRoleType>('RW_MAXIMAL');
  readonly pending = signal<{ review: SourceReview; readOnlyScheme: CodingScheme } | null>(null);
  readonly showPreview = signal(false);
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
        this.hostVariables.set(message.variables);
        const variables = this.varList();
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
        const original = codings.variableCodings;
        const identifiers = analyzeVariableIdentifiers(variables, original);
        const plan = planHostSourceReferences(original, variables);
        const mappingCodings = plan?.preview ?? original;
        if (plan && !identifiers.hasProblems) {
          codings.variableCodings = plan.preview;
          if (plan.choices.length) {
            this.pending.set({
              review: new SourceReview(plan, message.variables, original, () => this.userRole() !== 'RO'),
              readOnlyScheme: new CodingScheme(structuredClone(plan.preview))
            });
          }
        }
        const blockedIds = new Set(plan?.choices.map(choice => choice.coding.id));
        mappingCodings.forEach(c => {
          if (identifiers.duplicateIds.has(c.id.toUpperCase())) blockedIds.add(c.id);
        });
        // A conversion must also wait for identifier recovery and its follow-up choices.
        const mode = identifiers.hasProblems || this.pending() || compareVersionResult === 'OK' ? 'load' : 'edit';
        this.veronaAPIService.sendVosSchemeChangedNotification(codings, mode, { codings: mappingCodings, blockedIds });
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

  applyChoices(updated: CodingScheme['variableCodings'] | null) {
    const scheme = this.codings();
    if (!scheme || !updated || !this.pending()?.review.canApply()) return;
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
      this.hostVariables.set(varList);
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
