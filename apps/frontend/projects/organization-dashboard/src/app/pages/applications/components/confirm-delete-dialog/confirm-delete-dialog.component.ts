import { Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { HttpErrorResponse } from '@angular/common/http';
import { Application } from '../../../../core/models/application.model';
import { ApplicationService } from '../../../../core/services/application.service';

export interface ConfirmDeleteDialogData {
  application: Application;
  organizationId: string;
}

@Component({
  selector: 'app-confirm-delete-dialog',
  standalone: true,
  imports: [
    MatDialogModule
  ],
  templateUrl: './confirm-delete-dialog.component.html'
})
export class ConfirmDeleteDialogComponent {
  readonly dialogRef = inject(MatDialogRef<ConfirmDeleteDialogComponent>);
  readonly data: ConfirmDeleteDialogData = inject(MAT_DIALOG_DATA);
  private readonly appService = inject(ApplicationService);

  readonly isDeleting = signal<boolean>(false);
  readonly isDeactivating = signal<boolean>(false);
  readonly errorMessage = signal<string>('');
  readonly hasAssociatedResources = signal<boolean>(
    (this.data.application.apiCount ?? 0) > 0 || (this.data.application.apiKeyCount ?? 0) > 0
  );

  onConfirmDelete(): void {
    this.isDeleting.set(true);
    this.errorMessage.set('');

    this.appService.deleteApplication(this.data.organizationId, this.data.application.id).subscribe({
      next: () => {
        this.isDeleting.set(false);
        this.dialogRef.close('deleted');
      },
      error: (err: HttpErrorResponse) => {
        this.isDeleting.set(false);
        if (err.status === 409) {
          this.hasAssociatedResources.set(true);
          this.errorMessage.set(
            err.error?.message ||
            'Cannot delete application because it has associated API keys or subscriptions. Please deactivate it instead.'
          );
        } else if (err.status === 403) {
          this.errorMessage.set('You do not have permission to delete applications in this organization.');
        } else {
          this.errorMessage.set(err.error?.message || 'Failed to delete application. Please try again.');
        }
      }
    });
  }

  onDeactivate(): void {
    this.isDeactivating.set(true);
    this.errorMessage.set('');

    this.appService.deactivateApplication(this.data.organizationId, this.data.application.id).subscribe({
      next: () => {
        this.isDeactivating.set(false);
        this.dialogRef.close('deactivated');
      },
      error: (err: HttpErrorResponse) => {
        this.isDeactivating.set(false);
        this.errorMessage.set(err.error?.message || 'Failed to deactivate application.');
      }
    });
  }

  onCancel(): void {
    this.dialogRef.close();
  }
}
