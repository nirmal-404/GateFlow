import { Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { Application } from '../../../../core/models/application.model';

export interface ApplicationDetailsDialogData {
  application: Application;
}

@Component({
  selector: 'app-application-details-dialog',
  standalone: true,
  imports: [
    MatDialogModule,
    DatePipe
  ],
  templateUrl: './application-details-dialog.component.html'
})
export class ApplicationDetailsDialogComponent {
  readonly dialogRef = inject(MatDialogRef<ApplicationDetailsDialogComponent>);
  readonly data: ApplicationDetailsDialogData = inject(MAT_DIALOG_DATA);
  private readonly router = inject(Router);

  readonly copiedField = signal<string | null>(null);

  copyToClipboard(text: string, fieldName: string): void {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        this.copiedField.set(fieldName);
        setTimeout(() => this.copiedField.set(null), 2000);
      });
    }
  }

  navigateToApis(): void {
    this.dialogRef.close();
    this.router.navigate(['/apis'], {
      queryParams: { applicationId: this.data.application.id }
    });
  }

  navigateToApiKeys(): void {
    this.dialogRef.close();
    this.router.navigate(['/api-keys'], {
      queryParams: { applicationId: this.data.application.id }
    });
  }

  onEdit(): void {
    this.dialogRef.close('edit');
  }

  onClose(): void {
    this.dialogRef.close();
  }
}
