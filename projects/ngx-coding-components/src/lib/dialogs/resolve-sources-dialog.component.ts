import { Component, Inject } from '@angular/core';
import {
  MAT_DIALOG_DATA, MatDialogActions, MatDialogClose, MatDialogContent, MatDialogRef, MatDialogTitle
} from '@angular/material/dialog';
import { MatButton } from '@angular/material/button';
import { VariableCodingData } from '@iqbspecs/coding-scheme/coding-scheme.interface';
import { SourceReview } from '../services/source-review';
import { SourceChoicesComponent } from './source-choices.component';

@Component({
  standalone: true,
  imports: [MatDialogTitle, MatDialogContent, MatDialogActions, MatDialogClose, MatButton, SourceChoicesComponent],
  template: `
    <h1 mat-dialog-title>Quellverweise klären</h1>
    <mat-dialog-content>
      <p>Abbrechen verwirft auch die vorherige Konfliktlösung.</p>
      <iqb-source-choices [review]="review" (apply)="apply()"></iqb-source-choices>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Abbrechen</button>
    </mat-dialog-actions>
  `
})
export class ResolveSourcesDialogComponent {
  constructor(
    @Inject(MAT_DIALOG_DATA) public review: SourceReview,
    private dialog: MatDialogRef<ResolveSourcesDialogComponent, VariableCodingData[]>
  ) {}

  apply(): void {
    const updated = this.review.resolve();
    if (updated) this.dialog.close(updated);
  }
}
