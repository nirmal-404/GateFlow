import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Check if this is a public auth endpoint like /api/v1/auth/login or /api/v1/auth/register
  const isAuthRequest = req.url.includes('/api/v1/auth/');

  let authReq = req;
  if (!isAuthRequest) {
    if (!req.headers.has('Authorization')) {
      const token = (typeof authService.getValidToken === 'function' ? authService.getValidToken() : null)
        || (typeof authService.token === 'function' ? authService.token() : null)
        || (typeof localStorage !== 'undefined' ? localStorage.getItem('gateflow_access_token') : null);
      if (token) {
        authReq = req.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`
          }
        });
      }
    }
  }

  return next(authReq).pipe(
    catchError((err: any) => {
      if (err instanceof HttpErrorResponse && err.status === 401 && !isAuthRequest) {
        // Protected request failed with 401: clear expired/invalid credentials
        authService.logout(router.url === '/login' ? '/login' : `/login?returnUrl=${encodeURIComponent(router.url)}`);
      }
      return throwError(() => err);
    })
  );
};
