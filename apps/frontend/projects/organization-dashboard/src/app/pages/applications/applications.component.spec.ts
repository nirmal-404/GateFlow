import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { signal } from '@angular/core';
import { ApplicationsComponent } from './applications.component';
import { ApplicationService } from '../../core/services/application.service';
import { NavigationService } from '../../core/services/navigation.service';
import { Application } from '../../core/models/application.model';

describe('ApplicationsComponent', () => {
  let component: ApplicationsComponent;
  let fixture: ComponentFixture<ApplicationsComponent>;
  let appServiceSpy: jasmine.SpyObj<ApplicationService>;
  let navServiceMock: any;
  let openDialogSpy: jasmine.Spy;

  const orgId = 'org-111';
  const mockApps: Application[] = [
    {
      id: 'app-1',
      organizationId: orgId,
      name: 'Web Store',
      slug: 'web-store',
      description: 'E-commerce storefront frontend',
      status: 'ACTIVE',
      createdAt: '2026-11-20T10:00:00Z',
      updatedAt: '2026-11-25T12:00:00Z',
      apiCount: 3,
      apiKeyCount: 2
    },
    {
      id: 'app-2',
      organizationId: orgId,
      name: 'Payment Service',
      slug: 'payment-service',
      description: 'Internal payment gateway',
      status: 'INACTIVE',
      createdAt: '2026-11-22T10:00:00Z',
      updatedAt: '2026-11-25T12:00:00Z',
      apiCount: 1,
      apiKeyCount: 0
    }
  ];

  beforeEach(async () => {
    appServiceSpy = jasmine.createSpyObj('ApplicationService', [
      'getApplications',
      'createApplication',
      'updateApplication',
      'deleteApplication',
      'deactivateApplication',
      'reactivateApplication'
    ]);

    appServiceSpy.getApplications.and.returnValue(of(mockApps));

    navServiceMock = {
      currentOrganization: signal({ id: orgId, name: 'Acme Corp', slug: 'acme-corp', plan: 'Team' }),
      availableOrganizations: signal([{ id: orgId, name: 'Acme Corp', slug: 'acme-corp', plan: 'Team' }]),
      isLoadingOrganizations: signal(false)
    };

    await TestBed.configureTestingModule({
      imports: [ApplicationsComponent],
      providers: [
        provideRouter([]),
        { provide: ApplicationService, useValue: appServiceSpy },
        { provide: NavigationService, useValue: navServiceMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ApplicationsComponent);
    component = fixture.componentInstance;
    openDialogSpy = spyOn((component as any).dialog, 'open').and.returnValue({
      afterClosed: () => of(undefined)
    } as any);
    fixture.detectChanges();
  });

  it('should create component and load applications for current organization', () => {
    expect(component).toBeTruthy();
    expect(appServiceSpy.getApplications).toHaveBeenCalledWith(orgId);
    expect(component.applications().length).toBe(2);
    expect(component.isLoading()).toBeFalse();
    expect(component.totalApps()).toBe(2);
    expect(component.activeApps()).toBe(1);
  });

  it('should filter applications by search query', () => {
    component.searchQuery.set('payment');
    const filtered = component.filteredApplications();
    expect(filtered.length).toBe(1);
    expect(filtered[0].slug).toBe('payment-service');
  });

  it('should filter applications by status', () => {
    component.statusFilter.set('ACTIVE');
    expect(component.filteredApplications().length).toBe(1);
    expect(component.filteredApplications()[0].name).toBe('Web Store');

    component.statusFilter.set('INACTIVE');
    expect(component.filteredApplications().length).toBe(1);
    expect(component.filteredApplications()[0].name).toBe('Payment Service');
  });

  it('should display error message and allow retry when loading fails', () => {
    appServiceSpy.getApplications.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 500, error: { message: 'Server error' } }))
    );

    component.loadApplications(orgId, false);

    expect(component.errorMessage()).toContain('Server error');
    expect(component.isLoading()).toBeFalse();
  });

  it('should handle empty applications list', () => {
    appServiceSpy.getApplications.and.returnValue(of([]));
    component.loadApplications(orgId, false);

    expect(component.applications().length).toBe(0);
    expect(component.filteredApplications().length).toBe(0);
  });

  it('should open create dialog and reload on successful creation', () => {
    const newApp: Application = {
      id: 'app-3',
      organizationId: orgId,
      name: 'Auth Service',
      slug: 'auth-service',
      status: 'ACTIVE',
      createdAt: '2026-11-29T10:00:00Z',
      updatedAt: '2026-11-29T10:00:00Z'
    };
    openDialogSpy.and.returnValue({
      afterClosed: () => of(newApp)
    } as any);

    component.openCreateDialog();

    expect(openDialogSpy).toHaveBeenCalled();
    expect(appServiceSpy.getApplications).toHaveBeenCalledTimes(2);
  });

  it('should toggle application status from ACTIVE to INACTIVE', () => {
    const activeApp = mockApps[0];
    const updatedInactiveApp = { ...activeApp, status: 'INACTIVE' as const };
    appServiceSpy.deactivateApplication.and.returnValue(of(updatedInactiveApp));

    component.toggleStatus(activeApp);

    expect(appServiceSpy.deactivateApplication).toHaveBeenCalledWith(orgId, activeApp.id);
  });

  it('should toggle application status from INACTIVE to ACTIVE', () => {
    const inactiveApp = mockApps[1];
    const updatedActiveApp = { ...inactiveApp, status: 'ACTIVE' as const };
    appServiceSpy.reactivateApplication.and.returnValue(of(updatedActiveApp));

    component.toggleStatus(inactiveApp);

    expect(appServiceSpy.reactivateApplication).toHaveBeenCalledWith(orgId, inactiveApp.id);
  });

  it('should open delete dialog and reload when deleted', () => {
    openDialogSpy.and.returnValue({
      afterClosed: () => of('deleted')
    } as any);

    component.openDeleteDialog(mockApps[0]);

    expect(openDialogSpy).toHaveBeenCalled();
    expect(appServiceSpy.getApplications).toHaveBeenCalledTimes(2);
  });
});
