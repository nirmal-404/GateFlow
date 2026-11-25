import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ConfirmDeleteDialogComponent, ConfirmDeleteDialogData } from './confirm-delete-dialog.component';
import { ApplicationService } from '../../../../core/services/application.service';
import { Application } from '../../../../core/models/application.model';

describe('ConfirmDeleteDialogComponent', () => {
  let component: ConfirmDeleteDialogComponent;
  let fixture: ComponentFixture<ConfirmDeleteDialogComponent>;
  let appServiceSpy: jasmine.SpyObj<ApplicationService>;
  let dialogRefSpy: jasmine.SpyObj<MatDialogRef<ConfirmDeleteDialogComponent>>;

  const orgId = 'org-111';
  const mockApp: Application = {
    id: 'app-1',
    organizationId: orgId,
    name: 'Invoice Generator',
    slug: 'invoice-generator',
    status: 'ACTIVE',
    createdAt: '2026-11-20T10:00:00Z',
    updatedAt: '2026-11-25T12:00:00Z',
    apiCount: 0,
    apiKeyCount: 0
  };

  const dialogData: ConfirmDeleteDialogData = {
    application: mockApp,
    organizationId: orgId
  };

  beforeEach(async () => {
    appServiceSpy = jasmine.createSpyObj('ApplicationService', ['deleteApplication', 'deactivateApplication']);
    dialogRefSpy = jasmine.createSpyObj('MatDialogRef', ['close']);

    await TestBed.configureTestingModule({
      imports: [ConfirmDeleteDialogComponent],
      providers: [
        { provide: ApplicationService, useValue: appServiceSpy },
        { provide: MatDialogRef, useValue: dialogRefSpy },
        { provide: MAT_DIALOG_DATA, useValue: dialogData }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ConfirmDeleteDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should initialize and display application name', () => {
    expect(component).toBeTruthy();
    expect(component.hasAssociatedResources()).toBeFalse();
  });

  it('should delete application and close with "deleted"', () => {
    appServiceSpy.deleteApplication.and.returnValue(of(undefined as any));

    component.onConfirmDelete();

    expect(appServiceSpy.deleteApplication).toHaveBeenCalledWith(orgId, mockApp.id);
    expect(dialogRefSpy.close).toHaveBeenCalledWith('deleted');
  });

  it('should handle 409 conflict when application has associated resources', () => {
    appServiceSpy.deleteApplication.and.returnValue(
      throwError(() => new HttpErrorResponse({
        status: 409,
        error: { message: 'Cannot delete application with active API keys.' }
      }))
    );

    component.onConfirmDelete();

    expect(component.hasAssociatedResources()).toBeTrue();
    expect(component.errorMessage()).toContain('Cannot delete application with active API keys');
    expect(dialogRefSpy.close).not.toHaveBeenCalled();
  });

  it('should allow deactivating application', () => {
    appServiceSpy.deactivateApplication.and.returnValue(of({ ...mockApp, status: 'INACTIVE' }));

    component.onDeactivate();

    expect(appServiceSpy.deactivateApplication).toHaveBeenCalledWith(orgId, mockApp.id);
    expect(dialogRefSpy.close).toHaveBeenCalledWith('deactivated');
  });
});
