import {
  Component, OnDestroy, OnInit, signal
} from '@angular/core';
import { Subject, takeUntil } from 'rxjs';

import { createBaseCoding } from '@ngx-coding-components/services/schemer-varlist-utils';
import { MatDialog } from '@angular/material/dialog';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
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
import { PendingSource, syncSolverExpressions } from './host-sources';

@Component({
  selector: 'app-root',
  template: `
    @if (pending().length) {
      <div role="alert" class="source-warning">
        {{ 'derive-processing.review-sources' | translate }}
        @for (entry of pending(); track entry.id) {
          <strong>{{ entry.name }} ({{ entry.references.join(', ') }}){{ $last ? '' : ', ' }}</strong>
        }
      </div>
    }
    <iqb-schemer class="coder-body"
                 [class.standalone]="isStandalone"
                 [varList]="varList()"
                 [codingScheme]="codings()"
                 [userRole]="userRole()"
                 (sourcesConfirmed)="confirmSources($event)"
                 (codingSchemeChanged)="emitCodingSchemeChanged()"
    ></iqb-schemer>
    @if (isStandalone) {
      <schemer-standalone-menu
        [varList]="varList()"
        [userRole]="userRole()"
        [codingScheme]="codings()"
        (userRoleChanged)="setUserRole($event)"
        (varListImported)="setNewVarlist($event)"
        (codingSchemeChanged)="setNewCodingScheme($event)"
        [style.height.px]="0"></schemer-standalone-menu>
    }
  `,
  styles: [
    `
      :host {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
      }

      .source-warning {
        max-height: 25%;
        overflow: auto;
        padding: 8px 16px;
        background: #fff3cd;
        color: #493800;
      }

      .coder-body {
        box-sizing: border-box;
        position: relative;
        flex: 1;
        min-height: 0;
        width: 100%;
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
  imports: [SchemerComponent, SchemerStandaloneMenuComponent, MatTooltipModule, TranslateModule]
})
export class AppComponent implements OnInit, OnDestroy {
  private ngUnsubscribe = new Subject<void>();
  isStandalone: boolean = window === window.parent;
  readonly varList = signal<VariableInfoInput[]>([]);
  readonly codings = signal<CodingScheme | null>(null);
  readonly pending = signal<PendingSource[]>([]);
  readonly userRole = signal<UserRoleType>('RW_MAXIMAL');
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
        const variables = message.variables || [];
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
        const conflicts = analyzeVariableIdentifiers(variables, codings.variableCodings).hasProblems;
        this.pending.set(message.pending);
        const mode = compareVersionResult === 'OK' || message.pending.length ? 'load' : 'edit';
        this.veronaAPIService.sendVosSchemeChangedNotification(codings, mode, message.sources);
        // Conflict recovery needs the original identifiers until the user decides.
        if (conflicts || !variables.length) {
          this.varList.set(variables);
        } else {
          syncSolverExpressions(codings.variableCodings, message.codings);
          codings.variableCodings = message.codings;
          this.varList.set(message.editorVariables);
        }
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

  confirmSources(id: string) {
    this.pending.update(entries => entries.filter(entry => entry.id !== id));
  }

  emitCodingSchemeChanged() {
    if (this.pending().length) {
      // Only a confirmed source selection or deleting the coding clears the ambiguity.
      const ids = new Set(this.codings()?.variableCodings.map(c => c.id));
      this.pending.update(entries => entries.filter(entry => ids.has(entry.id)));
      if (this.pending().length) return;
    }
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
