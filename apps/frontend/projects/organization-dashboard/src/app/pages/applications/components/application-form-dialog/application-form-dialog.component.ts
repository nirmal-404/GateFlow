import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { HttpErrorResponse } from '@angular/common/http';
import { Application, CreateApplicationPayload, UpdateApplicationPayload } from '../../../../core/models/application.model';
import { ApplicationService } from '../../../../core/services/application.service';

export interface ApplicationDialogData {
  mode: 'create' | 'edit';
  organizationId: string;
  application?: Application;
}

@Component({
  selector: 'app-application-form-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule
  ],
  templateUrl: './application-form-dialog.component.html'
})
export class ApplicationFormDialogComponent {
  readonly dialogRef = inject(MatDialogRef<ApplicationFormDialogComponent>);
  readonly data: ApplicationDialogData = inject(MAT_DIALOG_DATA);
  private readonly fb = inject(FormBuilder);
  private readonly appService = inject(ApplicationService);

  readonly isSubmitting = signal<boolean>(false);
  readonly errorMessage = signal<string>('');
  private isSlugManuallyEdited = false;

  readonly form = this.fb.group({
    name: [
      this.data.application?.name || '',
      [Validators.required, Validators.maxLength(120)]
    ],
    slug: [
      {
        value: this.data.application?.slug || '',
        disabled: this.data.mode === 'edit'
      },
      [
        Validators.required,
        Validators.maxLength(80),
        Validators.pattern('^[a-z0-9]+(?:-[a-z0-9]+)*$')
      ]
    ],
    description: [
      this.data.application?.description || '',
      [Validators.maxLength(500)]
    ],
    status: [
      this.data.application?.status || 'ACTIVE'
    ]
  });

  constructor() {
    if (this.data.mode === 'create') {
      this.form.get('name')?.valueChanges.subscribe(name => {
        if (!this.isSlugManuallyEdited && name) {
          const generated = this.slugify(name);
          this.form.get('slug')?.setValue(generated, { emitEvent: false });
        }
      });
    }
  }

  onSlugInput(): void {
    this.isSlugManuallyEdited = true;
  }

  onSubmit(): void {
    if (this.form.invalid || this.isSubmitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set('');

    const formVal = this.form.getRawValue();

    if (this.data.mode === 'create') {
      const payload: CreateApplicationPayload = {
        name: formVal.name!.trim(),
        slug: formVal.slug!.trim().toLowerCase(),
        description: formVal.description?.trim() || undefined
      };

      this.appService.createApplication(this.data.organizationId, payload).subscribe({
        next: (createdApp) => {
          this.isSubmitting.set(false);
          this.dialogRef.close(createdApp);
        },
        error: (err: HttpErrorResponse) => {
          this.isSubmitting.set(false);
          this.handleError(err);
        }
      });
    } else {
      const payload: UpdateApplicationPayload = {
        name: formVal.name!.trim(),
        description: formVal.description?.trim() || undefined,
        status: formVal.status as any
      };

      this.appService.updateApplication(this.data.organizationId, this.data.application!.id, payload).subscribe({
        next: (updatedApp) => {
          this.isSubmitting.set(false);
          this.dialogRef.close(updatedApp);
        },
        error: (err: HttpErrorResponse) => {
          this.isSubmitting.set(false);
          this.handleError(err);
        }
      });
    }
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  private slugify(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80);
  }

  private handleError(err: HttpErrorResponse): void {
    if (err.status === 409) {
      this.errorMessage.set(err.error?.message || 'An application with this slug already exists in this organization.');
    } else if (err.status === 403) {
      this.errorMessage.set('You do not have permission to manage applications in this organization.');
    } else if (err.status === 400) {
      this.errorMessage.set(err.error?.message || 'Invalid form input. Please check all fields.');
    } else {
      this.errorMessage.set(err.error?.message || 'Failed to save application. Please try again.');
    }
  }
}
