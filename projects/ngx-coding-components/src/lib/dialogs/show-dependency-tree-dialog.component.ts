import { Component, Inject } from '@angular/core';
import {
  MAT_DIALOG_DATA,
  MatDialogTitle,
  MatDialogContent,
  MatDialogActions,
  MatDialogClose
} from '@angular/material/dialog';
import { normalizeVariableInfoType } from '@iqb/responses';
import type { VariableInfoInput } from '@iqb/responses/variable-info';
import { TranslateModule } from '@ngx-translate/core';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import type { VariableCodingData } from '@iqbspecs/coding-scheme';
import { analyzeDerivedSources, sourceIds } from '../services/derived-variable-sources';

interface DependencyData {
  codings: VariableCodingData[];
  variables: VariableInfoInput[];
}

function displayName(coding: VariableCodingData) {
  return coding.alias && coding.alias !== coding.id ? `${coding.alias} (${coding.id})` : coding.id;
}

function dependencyRows({ codings, variables }: DependencyData) {
  const host = new Map(variables.map(v => [v.id, v]));
  const {
    derived, resolve, blocked, cyclic
  } = analyzeDerivedSources(
    codings, host.size ? new Set(host.keys()) : undefined
  );

  return derived.sort((a, b) => a.id.localeCompare(b.id)).map(coding => {
    const cycle = cyclic.has(coding);
    const sources = sourceIds(coding.deriveSources).map(ref => {
      const source = resolve(ref);
      if (!source) return { name: ref, note: source === null ? 'ambiguous' : 'missing' };
      const name = displayName(source);
      if (source.sourceType === 'BASE_NO_VALUE') {
        const info = host.get(source.id);
        const disabled = info && normalizeVariableInfoType(info.type) !== 'NO_VALUE';
        return { name, note: disabled ? 'disabled' : 'state' };
      }
      if (source.id !== ref) return { name, note: 'alias' };
      return { name, note: !cycle && blocked.has(source) ? 'unresolved' : '' };
    });
    return { name: displayName(coding), sources, cycle };
  });
}

@Component({
  template: `
    <h1 mat-dialog-title>{{ 'varList.derived-tree.title' | translate }}</h1>

    <mat-dialog-content>
      @for (row of rows; track row) {
        <div class="fx-row-start-center fx-gap-15 var-row">
          <div>
            @for (source of row.sources; track source) {
              <div>
                {{ source.name }}
                @if (source.note) {
                  <strong>({{ 'varList.derived-tree.' + source.note | translate }})</strong>
                }
              </div>
            } @empty {
              <div>{{ 'varList.derived-tree.no-sources' | translate }}</div>
            }
          </div>
          <mat-icon>chevron_right</mat-icon>
          <div>
            {{ row.name }}
            @if (row.cycle) {
              <strong>({{ 'varList.derived-tree.cycle' | translate }})</strong>
            }
          </div>
        </div>
      }
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-raised-button color="primary" [mat-dialog-close]="false">
        {{ 'dialog-close' | translate }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    '.var-row {padding: 4px; overflow-wrap: anywhere;}',
    '.var-row mat-icon {flex-shrink: 0;}',
    '.var-row:nth-child(even) {background-color: #f1f1f1;}'
  ],
  standalone: true,
  imports: [
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    MatButton,
    MatDialogClose,
    TranslateModule,
    MatIcon
  ]
})
export class ShowDependencyTreeDialogComponent {
  readonly rows: ReturnType<typeof dependencyRows>;

  constructor(@Inject(MAT_DIALOG_DATA) data: DependencyData) {
    this.rows = dependencyRows(data);
  }
}
