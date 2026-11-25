import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ApplicationService } from './application.service';
import { Application } from '../models/application.model';

describe('ApplicationService', () => {
  let service: ApplicationService;
  let httpMock: HttpTestingController;

  const orgId = '11111111-1111-1111-1111-111111111111';
  const appId = '22222222-2222-2222-2222-222222222222';

  const mockApp: Application = {
    id: appId,
    organizationId: orgId,
    name: 'Payment Service',
    slug: 'payment-service',
    description: 'Handles credit card processing',
    status: 'ACTIVE',
    createdAt: '2026-11-20T10:00:00Z',
    updatedAt: '2026-11-25T12:00:00Z',
    apiCount: 2,
    apiKeyCount: 3
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ApplicationService,
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(ApplicationService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch applications by organization', () => {
    service.getApplications(orgId).subscribe(apps => {
      expect(apps.length).toBe(1);
      expect(apps[0].name).toBe('Payment Service');
      expect(apps[0].slug).toBe('payment-service');
    });

    const req = httpMock.expectOne(`http://localhost:8081/api/v1/organizations/${orgId}/applications`);
    expect(req.request.method).toBe('GET');
    req.flush([mockApp]);
  });

  it('should fetch single application by id', () => {
    service.getApplication(orgId, appId).subscribe(app => {
      expect(app.id).toBe(appId);
      expect(app.name).toBe('Payment Service');
    });

    const req = httpMock.expectOne(`http://localhost:8081/api/v1/organizations/${orgId}/applications/${appId}`);
    expect(req.request.method).toBe('GET');
    req.flush(mockApp);
  });

  it('should create an application', () => {
    const payload = {
      name: 'Order Service',
      slug: 'order-service',
      description: 'Manages customer orders'
    };

    service.createApplication(orgId, payload).subscribe(app => {
      expect(app.name).toBe('Order Service');
    });

    const req = httpMock.expectOne(`http://localhost:8081/api/v1/organizations/${orgId}/applications`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush({ ...mockApp, name: 'Order Service', slug: 'order-service' });
  });

  it('should update an application', () => {
    const payload = {
      name: 'Updated Payment Service',
      description: 'Updated desc',
      status: 'INACTIVE' as const
    };

    service.updateApplication(orgId, appId, payload).subscribe(app => {
      expect(app.name).toBe('Updated Payment Service');
      expect(app.status).toBe('INACTIVE');
    });

    const req = httpMock.expectOne(`http://localhost:8081/api/v1/organizations/${orgId}/applications/${appId}`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(payload);
    req.flush({ ...mockApp, ...payload });
  });

  it('should delete an application', () => {
    service.deleteApplication(orgId, appId).subscribe();

    const req = httpMock.expectOne(`http://localhost:8081/api/v1/organizations/${orgId}/applications/${appId}`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });

  it('should deactivate an application', () => {
    service.deactivateApplication(orgId, appId).subscribe(app => {
      expect(app.status).toBe('INACTIVE');
    });

    const req = httpMock.expectOne(`http://localhost:8081/api/v1/organizations/${orgId}/applications/${appId}/deactivate`);
    expect(req.request.method).toBe('PATCH');
    req.flush({ ...mockApp, status: 'INACTIVE' });
  });

  it('should reactivate an application', () => {
    service.reactivateApplication(orgId, appId).subscribe(app => {
      expect(app.status).toBe('ACTIVE');
    });

    const req = httpMock.expectOne(`http://localhost:8081/api/v1/organizations/${orgId}/applications/${appId}/reactivate`);
    expect(req.request.method).toBe('PATCH');
    req.flush({ ...mockApp, status: 'ACTIVE' });
  });
});
