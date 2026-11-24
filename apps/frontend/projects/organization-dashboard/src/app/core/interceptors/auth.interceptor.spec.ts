import { TestBed } from '@angular/core/testing';
import { HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from '../services/auth.service';

describe('authInterceptor', () => {
  let httpClient: HttpClient;
  let httpMock: HttpTestingController;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['getValidToken', 'logout']);
    routerSpy = jasmine.createSpyObj('Router', ['navigateByUrl'], { url: '/overview' });

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy }
      ]
    });

    httpClient = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should attach Bearer token to protected API requests when token is present', () => {
    authServiceSpy.getValidToken.and.returnValue('sample-valid-jwt');

    httpClient.get('/api/v1/organizations/test-org/analytics/overview').subscribe();

    const req = httpMock.expectOne('/api/v1/organizations/test-org/analytics/overview');
    expect(req.request.headers.has('Authorization')).toBeTrue();
    expect(req.request.headers.get('Authorization')).toBe('Bearer sample-valid-jwt');
    req.flush({});
  });

  it('should NOT attach Authorization header to public auth requests', () => {
    authServiceSpy.getValidToken.and.returnValue('sample-valid-jwt');

    httpClient.post('/api/v1/auth/login', {}).subscribe();

    const req = httpMock.expectOne('/api/v1/auth/login');
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush({});
  });

  it('should trigger logout and redirect on HTTP 401 response from protected endpoint', () => {
    authServiceSpy.getValidToken.and.returnValue('expired-or-revoked-jwt');

    httpClient.get('/api/v1/organizations/test-org/analytics/overview').subscribe({
      next: () => fail('Should have failed with 401'),
      error: (err: HttpErrorResponse) => {
        expect(err.status).toBe(401);
      }
    });

    const req = httpMock.expectOne('/api/v1/organizations/test-org/analytics/overview');
    req.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    expect(authServiceSpy.logout).toHaveBeenCalledWith('/login?returnUrl=%2Foverview');
  });
});
