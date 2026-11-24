import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { ACCESS_TOKEN_KEY, AUTH_USER_KEY, AuthService } from './auth.service';
import { LoginResponse } from '../models/auth.model';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let routerSpy: jasmine.SpyObj<Router>;

  function createTestJwt(expSecondsFromNow: number): string {
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const body = btoa(JSON.stringify({
      sub: '00000000-0000-0000-0000-000000000001',
      exp: Math.floor(Date.now() / 1000) + expSecondsFromNow
    }));
    return `${header}.${body}.fakesig`;
  }

  beforeEach(() => {
    localStorage.clear();
    routerSpy = jasmine.createSpyObj('Router', ['navigateByUrl']);

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: routerSpy }
      ]
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should initialize with unauthenticated state when localStorage is empty', () => {
    expect(service.isAuthenticated()).toBeFalse();
    expect(service.token()).toBeNull();
    expect(service.currentUser()).toBeNull();
  });

  it('should restore session from valid non-expired localStorage token', () => {
    const validToken = createTestJwt(3600);
    localStorage.setItem(ACCESS_TOKEN_KEY, validToken);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify({
      userId: '00000000-0000-0000-0000-000000000001',
      email: 'alex@gateflow.io',
      fullName: 'Alex River'
    }));

    const restored = service.restoreSession();
    expect(restored).toBeTrue();
    expect(service.isAuthenticated()).toBeTrue();
    expect(service.token()).toBe(validToken);
    expect(service.currentUser()?.fullName).toBe('Alex River');
  });

  it('should clear expired token on session restoration attempt', () => {
    const expiredToken = createTestJwt(-100);
    localStorage.setItem(ACCESS_TOKEN_KEY, expiredToken);

    const restored = service.restoreSession();
    expect(restored).toBeFalse();
    expect(service.isAuthenticated()).toBeFalse();
    expect(service.token()).toBeNull();
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBeNull();
  });

  it('should authenticate through login endpoint and persist session', () => {
    const token = createTestJwt(900);
    const mockResponse: LoginResponse = {
      accessToken: token,
      tokenType: 'Bearer',
      expiresIn: 900,
      userId: '00000000-0000-0000-0000-000000000001',
      email: 'alex@gateflow.io',
      fullName: 'Alex River'
    };

    service.login({ email: 'alex@gateflow.io', password: 'password123' }).subscribe(res => {
      expect(res.accessToken).toBe(token);
    });

    const req = httpMock.expectOne('http://localhost:8081/api/v1/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'alex@gateflow.io', password: 'password123' });
    req.flush(mockResponse);

    expect(service.isAuthenticated()).toBeTrue();
    expect(service.token()).toBe(token);
    expect(service.currentUser()?.email).toBe('alex@gateflow.io');
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe(token);
  });

  it('should clear state and navigate to /login on logout', () => {
    const token = createTestJwt(900);
    localStorage.setItem(ACCESS_TOKEN_KEY, token);
    service.restoreSession();
    expect(service.isAuthenticated()).toBeTrue();

    service.logout('/login?reason=manual');

    expect(service.isAuthenticated()).toBeFalse();
    expect(service.token()).toBeNull();
    expect(service.currentUser()).toBeNull();
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBeNull();
    expect(routerSpy.navigateByUrl).toHaveBeenCalledWith('/login?reason=manual');
  });
});
