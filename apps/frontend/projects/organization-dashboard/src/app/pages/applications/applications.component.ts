import { Component, computed, effect, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { HttpErrorResponse } from '@angular/common/http';
import { Application, ApplicationStatus } from '../../core/models/application.model';
import { ApplicationService } from '../../core/services/application.service';
import { NavigationService } from '../../core/services/navigation.service';
import { ApplicationFormDialogComponent } from './components/application-form-dialog/application-form-dialog.component';
import { ApplicationDetailsDialogComponent } from './components/application-details-dialog/application-details-dialog.component';
import { ConfirmDeleteDialogComponent } from './components/confirm-delete-dialog/confirm-delete-dialog.component';

@Component({
  selector: 'app-applications',
  standalone: true,
  imports: [
    FormsModule,
    DatePipe,
    MatDialogModule,
    MatMenuModule,
    MatButtonModule,
    MatTooltipModule
  ],
  templateUrl: './applications.component.html',
  styleUrl: './applications.component.css'
})
export class ApplicationsComponent {
  private readonly appService = inject(ApplicationService);
  readonly navService = inject(NavigationService);
  private readonly dialog = inject(MatDialog);

  readonly currentOrg = this.navService.currentOrganization;

  // State Signals
  readonly applications = signal<Application[]>([]);
  readonly isLoading = signal<boolean>(true);
  readonly isRefreshing = signal<boolean>(false);
  readonly errorMessage = signal<string>('');
  readonly successMessage = signal<string>('');

  // Search & Filter Signals
  readonly searchQuery = signal<string>('');
  readonly statusFilter = signal<'ALL' | ApplicationStatus>('ALL');

  // Filtered Applications Computed Signal
  readonly filteredApplications = computed<Application[]>(() => {
    const list = this.applications();
    const query = this.searchQuery().trim().toLowerCase();
    const status = this.statusFilter();

    return list.filter(app => {
      const matchesStatus = status === 'ALL' || app.status === status;
      const matchesQuery = !query ||
        app.name.toLowerCase().includes(query) ||
        app.slug.toLowerCase().includes(query) ||
        (app.description && app.description.toLowerCase().includes(query));

      return matchesStatus && matchesQuery;
    });
  });

  // Metrics Computed Signals
  readonly totalApps = computed<number>(() => this.applications().length);
  readonly activeApps = computed<number>(() => this.applications().filter(a => a.status === 'ACTIVE').length);

  constructor() {
    effect(() => {
      const org = this.currentOrg();
      if (org?.id) {
        this.loadApplications(org.id, false);
      } else {
        this.applications.set([]);
        this.isLoading.set(false);
      }
    });
  }

  loadApplications(organizationId: string, isRefresh: boolean = false): void {
    if (isRefresh) {
      this.isRefreshing.set(true);
    } else {
      this.isLoading.set(true);
    }
    this.errorMessage.set('');

    this.appService.getApplications(organizationId).subscribe({
      next: (apps) => {
        this.applications.set(apps);
        this.isLoading.set(false);
        this.isRefreshing.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading.set(false);
        this.isRefreshing.set(false);
        if (err.status === 403) {
          this.errorMessage.set('You do not have permission to view applications in this organization.');
        } else if (err.status === 404) {
          this.errorMessage.set('Organization not found.');
        } else {
          this.errorMessage.set(err.error?.message || 'Failed to load applications. Please check your connection.');
        }
      }
    });
  }

  refresh(): void {
    const orgId = this.currentOrg()?.id;
    if (orgId && !this.isRefreshing()) {
      this.loadApplications(orgId, true);
    }
  }

  openCreateDialog(): void {
    const orgId = this.currentOrg()?.id;
    if (!orgId) return;

    const dialogRef = this.dialog.open(ApplicationFormDialogComponent, {
      width: '540px',
      data: {
        mode: 'create',
        organizationId: orgId
      }
    });

    dialogRef.afterClosed().subscribe((result: Application | undefined) => {
      if (result) {
        this.showNotification(`Application "${result.name}" created successfully.`);
        this.loadApplications(orgId, false);
      }
    });
  }

  openEditDialog(application: Application): void {
    const orgId = this.currentOrg()?.id;
    if (!orgId) return;

    const dialogRef = this.dialog.open(ApplicationFormDialogComponent, {
      width: '540px',
      data: {
        mode: 'edit',
        organizationId: orgId,
        application
      }
    });

    dialogRef.afterClosed().subscribe((result: Application | undefined) => {
      if (result) {
        this.showNotification(`Application "${result.name}" updated successfully.`);
        this.loadApplications(orgId, false);
      }
    });
  }

  openDetailsDialog(application: Application): void {
    const dialogRef = this.dialog.open(ApplicationDetailsDialogComponent, {
      width: '560px',
      data: { application }
    });

    dialogRef.afterClosed().subscribe((action) => {
      if (action === 'edit') {
        this.openEditDialog(application);
      }
    });
  }

  openDeleteDialog(application: Application): void {
    const orgId = this.currentOrg()?.id;
    if (!orgId) return;

    const dialogRef = this.dialog.open(ConfirmDeleteDialogComponent, {
      width: '480px',
      data: {
        application,
        organizationId: orgId
      }
    });

    dialogRef.afterClosed().subscribe((result: string | undefined) => {
      if (result === 'deleted') {
        this.showNotification(`Application "${application.name}" has been deleted.`);
        this.loadApplications(orgId, false);
      } else if (result === 'deactivated') {
        this.showNotification(`Application "${application.name}" has been deactivated.`);
        this.loadApplications(orgId, false);
      }
    });
  }

  toggleStatus(application: Application): void {
    const orgId = this.currentOrg()?.id;
    if (!orgId) return;

    const isCurrentlyActive = application.status === 'ACTIVE';
    const action$ = isCurrentlyActive
      ? this.appService.deactivateApplication(orgId, application.id)
      : this.appService.reactivateApplication(orgId, application.id);

    action$.subscribe({
      next: (updatedApp) => {
        const actionVerb = isCurrentlyActive ? 'deactivated' : 'reactivated';
        this.showNotification(`Application "${updatedApp.name}" ${actionVerb}.`);
        this.loadApplications(orgId, false);
      },
      error: (err: HttpErrorResponse) => {
        this.errorMessage.set(err.error?.message || 'Failed to update application status.');
      }
    });
  }

  copySlug(slug: string, event: Event): void {
    event.stopPropagation();
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(slug).then(() => {
        this.showNotification(`Slug "${slug}" copied to clipboard.`);
      });
    }
  }

  private showNotification(msg: string): void {
    this.successMessage.set(msg);
    setTimeout(() => this.successMessage.set(''), 4000);
  }
}
