import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ApplicationDetailsDialogComponent, ApplicationDetailsDialogData } from './application-details-dialog.component';
import { Application } from '../../../../core/models/application.model';

describe('ApplicationDetailsDialogComponent', () => {
  let component: ApplicationDetailsDialogComponent;
  let fixture: ComponentFixture<ApplicationDetailsDialogComponent>;
  let dialogRefSpy: jasmine.SpyObj<MatDialogRef<ApplicationDetailsDialogComponent>>;
  let router: Router;

  const mockApp: Application = {
    id: 'app-1',
    organizationId: 'org-111',
    name: 'Notification Hub',
    slug: 'notification-hub',
    description: 'Central notification delivery service',
    status: 'ACTIVE',
    createdAt: '2026-11-20T10:00:00Z',
    updatedAt: '2026-11-25T12:00:00Z',
    apiCount: 4,
    apiKeyCount: 2
  };

  const dialogData: ApplicationDetailsDialogData = {
    application: mockApp
  };

  beforeEach(async () => {
    dialogRefSpy = jasmine.createSpyObj('MatDialogRef', ['close']);

    await TestBed.configureTestingModule({
      imports: [ApplicationDetailsDialogComponent],
      providers: [
        provideRouter([]),
        { provide: MatDialogRef, useValue: dialogRefSpy },
        { provide: MAT_DIALOG_DATA, useValue: dialogData }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate');

    fixture = TestBed.createComponent(ApplicationDetailsDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should initialize and render application details', () => {
    expect(component).toBeTruthy();
    expect(component.data.application.name).toBe('Notification Hub');
    expect(component.data.application.slug).toBe('notification-hub');
  });

  it('should navigate to /apis with applicationId filter', () => {
    component.navigateToApis();

    expect(dialogRefSpy.close).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/apis'], {
      queryParams: { applicationId: 'app-1' }
    });
  });

  it('should navigate to /api-keys with applicationId filter', () => {
    component.navigateToApiKeys();

    expect(dialogRefSpy.close).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/api-keys'], {
      queryParams: { applicationId: 'app-1' }
    });
  });

  it('should close dialog and pass "edit" action on edit request', () => {
    component.onEdit();
    expect(dialogRefSpy.close).toHaveBeenCalledWith('edit');
  });
});
