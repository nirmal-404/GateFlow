import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { LoginComponent } from './login.component';
import { AuthService } from '../../core/services/auth.service';
import { NavigationService } from '../../core/services/navigation.service';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let navServiceSpy: jasmine.SpyObj<NavigationService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['login']);
    navServiceSpy = jasmine.createSpyObj('NavigationService', ['loadOrganizations']);
    navServiceSpy.loadOrganizations.and.returnValue(of([]));
    routerSpy = jasmine.createSpyObj('Router', ['navigateByUrl']);

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: NavigationService, useValue: navServiceSpy },
        { provide: Router, useValue: routerSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParams: { returnUrl: '/settings' }
            }
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should validate email and password as required', () => {
    expect(component.loginForm.valid).toBeFalse();

    component.loginForm.controls.email.setValue('invalid-email');
    expect(component.loginForm.controls.email.hasError('email')).toBeTrue();

    component.loginForm.controls.email.setValue('alex@gateflow.io');
    component.loginForm.controls.password.setValue('password123');
    expect(component.loginForm.valid).toBeTrue();
  });

  it('should toggle password visibility signal', () => {
    expect(component.hidePassword()).toBeTrue();
    component.togglePasswordVisibility();
    expect(component.hidePassword()).toBeFalse();
    component.togglePasswordVisibility();
    expect(component.hidePassword()).toBeTrue();
  });

  it('should submit valid credentials and redirect to returnUrl', () => {
    authServiceSpy.login.and.returnValue(of({
      accessToken: 'jwt-token',
      tokenType: 'Bearer',
      expiresIn: 900,
      userId: 'user-id-1',
      email: 'alex@gateflow.io',
      fullName: 'Alex River'
    }));

    component.loginForm.setValue({
      email: 'alex@gateflow.io',
      password: 'password123'
    });

    component.onSubmit();

    expect(authServiceSpy.login).toHaveBeenCalledWith({
      email: 'alex@gateflow.io',
      password: 'password123'
    });
    expect(routerSpy.navigateByUrl).toHaveBeenCalledWith('/settings');
    expect(component.isLoading()).toBeFalse();
  });

  it('should display error message on invalid credentials', () => {
    authServiceSpy.login.and.returnValue(
      throwError(() => new HttpErrorResponse({
        status: 400,
        error: { message: 'Invalid email or password' }
      }))
    );

    component.loginForm.setValue({
      email: 'alex@gateflow.io',
      password: 'wrongpassword'
    });

    component.onSubmit();

    expect(component.errorMessage()).toBe('Invalid email or password');
    expect(component.isLoading()).toBeFalse();
  });
});
