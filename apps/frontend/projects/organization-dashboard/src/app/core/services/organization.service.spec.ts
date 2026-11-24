import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { OrganizationService } from './organization.service';
import { OrganizationDto } from '../models/organization.model';

describe('OrganizationService', () => {
  let service: OrganizationService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        OrganizationService,
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(OrganizationService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch user organizations from GET /api/v1/organizations', () => {
    const mockOrgs: OrganizationDto[] = [
      {
        id: 'org-1',
        name: 'Acme Corp',
        slug: 'acme-corp',
        status: 'ACTIVE'
      }
    ];

    service.getUserOrganizations().subscribe(orgs => {
      expect(orgs.length).toBe(1);
      expect(orgs[0].name).toBe('Acme Corp');
    });

    const req = httpMock.expectOne('http://localhost:8081/api/v1/organizations');
    expect(req.request.method).toBe('GET');
    req.flush(mockOrgs);
  });
});
