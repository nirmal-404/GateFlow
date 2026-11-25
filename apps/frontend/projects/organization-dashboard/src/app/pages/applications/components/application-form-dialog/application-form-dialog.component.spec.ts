import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ApplicationFormDialogComponent, ApplicationDialogData } from './application-form-dialog.component';
import { ApplicationService } from '../../../../core/services/application.service';
import { Application } from '../../../../core/models/application.model';

describe('ApplicationFormDialogComponent', () => {
  let component: ApplicationFormDialogComponent;
  let fixture: ComponentFixture<ApplicationFormDialogComponent>;
  let appServiceSpy: jasmine.SpyObj<ApplicationService>;
  let dialogRefSpy: jasmine.SpyObj<MatDialogRef<ApplicationFormDialogComponent>>;

  const orgId = 'org-111';
  const mockApp: Application = {
    id: 'app-1',
    organizationId: orgId,
    name: 'Customer Portal',
    slug: 'customer-portal',
    description: 'Self-service portal',
    status: 'ACTIVE',
    createdAt: '2026-11-20T10:00:00Z',
    updatedAt: '2026-11-25T12:00:00Z'
  };

  const createData: ApplicationDialogData = {
    mode: 'create',
    organizationId: orgId
  };

  beforeEach(async () => {
    appServiceSpy = jasmine.createSpyObj('ApplicationService', ['createApplication', 'updateApplication']);
    dialogRefSpy = jasmine.createSpyObj('MatDialogRef', ['close']);

    await TestBed.configureTestingModule({
      imports: [ApplicationFormDialogComponent],
      providers: [
        { provide: ApplicationService, useValue: appServiceSpy },
        { provide: MatDialogRef, useValue: dialogRefSpy },
        { provide: MAT_DIALOG_DATA, useValue: createData }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ApplicationFormDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should initialize empty form in create mode and auto-generate slug', () => {
    expect(component.form.valid).toBeFalse();

    component.form.get('name')?.setValue('Analytics Engine');
    fixture.detectChanges();

    expect(component.form.get('slug')?.value).toBe('analytics-engine');
    expect(component.form.valid).toBeTrue();
  });

  it('should submit valid payload when creating application', () => {
    component.form.setValue({
      name: 'Order API',
      slug: 'order-api',
      description: 'Order processing API',
      status: 'ACTIVE'
    });

    const createdApp: Application = {
      id: 'app-99',
      organizationId: orgId,
      name: 'Order API',
      slug: 'order-api',
      description: 'Order processing API',
      status: 'ACTIVE',
      createdAt: '2026-11-29T10:00:00Z',
      updatedAt: '2026-11-29T10:00:00Z'
    };
    appServiceSpy.createApplication.and.returnValue(of(createdApp));

    component.onSubmit();

    expect(appServiceSpy.createApplication).toHaveBeenCalledWith(orgId, {
      name: 'Order API',
      slug: 'order-api',
      description: 'Order processing API'
    });
    expect(dialogRefSpy.close).toHaveBeenCalledWith(createdApp);
  });

  it('should display error message on backend 409 conflict', () => {
    component.form.setValue({
      name: 'Order API',
      slug: 'order-api',
      description: 'Desc',
      status: 'ACTIVE'
    });

    appServiceSpy.createApplication.and.returnValue(
      throwError(() => new HttpErrorResponse({
        status: 409,
        error: { message: 'Application slug already exists in this organization: order-api' }
      }))
    );

    component.onSubmit();

    expect(component.errorMessage()).toContain('already exists');
    expect(dialogRefSpy.close).not.toHaveBeenCalled();
  });
});

describe('ApplicationFormDialogComponent - Edit Mode', () => {
  let component: ApplicationFormDialogComponent;
  let fixture: ComponentFixture<ApplicationFormDialogComponent>;
  let appServiceSpy: jasmine.SpyObj<ApplicationService>;
  let dialogRefSpy: jasmine.SpyObj<MatDialogRef<ApplicationFormDialogComponent>>;

  const orgId = 'org-111';
  const mockApp: Application = {
    id: 'app-1',
    organizationId: orgId,
    name: 'Customer Portal',
    slug: 'customer-portal',
    description: 'Self-service portal',
    status: 'ACTIVE',
    createdAt: '2026-11-20T10:00:00Z',
    updatedAt: '2026-11-25T12:00:00Z'
  };

  const editData: ApplicationDialogData = {
    mode: 'edit',
    organizationId: orgId,
    application: mockApp
  };

  beforeEach(async () => {
    appServiceSpy = jasmine.createSpyObj('ApplicationService', ['updateApplication']);
    dialogRefSpy = jasmine.createSpyObj('MatDialogRef', ['close']);

    await TestBed.configureTestingModule({
      imports: [ApplicationFormDialogComponent],
      providers: [
        { provide: ApplicationService, useValue: appServiceSpy },
        { provide: MatDialogRef, useValue: dialogRefSpy },
        { provide: MAT_DIALOG_DATA, useValue: editData }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ApplicationFormDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should populate form in edit mode and disable slug', () => {
    expect(component.form.get('name')?.value).toBe('Customer Portal');
    expect(component.form.get('slug')?.value).toBe('customer-portal');
    expect(component.form.get('slug')?.disabled).toBeTrue();
  });

  it('should submit update application payload', () => {
    component.form.patchValue({
      name: 'Updated Customer Portal',
      description: 'New description'
    });

    const updatedApp = { ...mockApp, name: 'Updated Customer Portal' };
    appServiceSpy.updateApplication.and.returnValue(of(updatedApp));

    component.onSubmit();

    expect(appServiceSpy.updateApplication).toHaveBeenCalledWith(orgId, mockApp.id, {
      name: 'Updated Customer Portal',
      description: 'New description',
      status: 'ACTIVE'
    });
    expect(dialogRefSpy.close).toHaveBeenCalledWith(updatedApp);
  });
});
