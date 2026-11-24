import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { authGuard, guestGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';

describe('AuthGuards', () => {
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let routerSpy: jasmine.SpyObj<Router>;

  const mockRoute = {} as ActivatedRouteSnapshot;
  const createMockState = (url: string): RouterStateSnapshot => ({ url, root: mockRoute });

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['isAuthenticated']);
    routerSpy = jasmine.createSpyObj('Router', ['createUrlTree']);

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy }
      ]
    });
  });

  describe('authGuard', () => {
    it('should allow access when user is authenticated', () => {
      authServiceSpy.isAuthenticated.and.returnValue(true);

      const result = TestBed.runInInjectionContext(() =>
        authGuard(mockRoute, createMockState('/overview'))
      );

      expect(result).toBeTrue();
    });

    it('should redirect unauthenticated user to /login with returnUrl query param', () => {
      authServiceSpy.isAuthenticated.and.returnValue(false);
      const fakeUrlTree = {} as UrlTree;
      routerSpy.createUrlTree.and.returnValue(fakeUrlTree);

      const result = TestBed.runInInjectionContext(() =>
        authGuard(mockRoute, createMockState('/analytics'))
      );

      expect(result).toBe(fakeUrlTree);
      expect(routerSpy.createUrlTree).toHaveBeenCalledWith(['/login'], {
        queryParams: { returnUrl: '/analytics' }
      });
    });
  });

  describe('guestGuard', () => {
    it('should allow guest when unauthenticated', () => {
      authServiceSpy.isAuthenticated.and.returnValue(false);

      const result = TestBed.runInInjectionContext(() =>
        guestGuard(mockRoute, createMockState('/login'))
      );

      expect(result).toBeTrue();
    });

    it('should redirect authenticated user away from /login to /overview', () => {
      authServiceSpy.isAuthenticated.and.returnValue(true);
      const fakeUrlTree = {} as UrlTree;
      routerSpy.createUrlTree.and.returnValue(fakeUrlTree);

      const result = TestBed.runInInjectionContext(() =>
        guestGuard(mockRoute, createMockState('/login'))
      );

      expect(result).toBe(fakeUrlTree);
      expect(routerSpy.createUrlTree).toHaveBeenCalledWith(['/overview']);
    });
  });
});
