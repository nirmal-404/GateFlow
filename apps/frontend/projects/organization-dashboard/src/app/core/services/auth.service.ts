import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthUser, LoginRequest, LoginResponse } from '../models/auth.model';
import { decodeJwtPayload, isJwtExpired } from '../utils/jwt.util';

export const ACCESS_TOKEN_KEY = 'gateflow_access_token';
export const AUTH_USER_KEY = 'gateflow_auth_user';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiBase = environment.apiBaseUrl;

  private readonly tokenSignal = signal<string | null>(null);
  private readonly currentUserSignal = signal<AuthUser | null>(null);

  readonly token = this.tokenSignal.asReadonly();
  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly isAuthenticated = computed<boolean>(() => {
    const t = this.tokenSignal();
    return !!t && !isJwtExpired(t);
  });

  constructor() {
    this.restoreSession();
  }

  /**
   * Attempts to restore existing session on app initialization.
   * Validates token format and expiration. If expired or corrupted, clears session.
   */
  restoreSession(): boolean {
    if (typeof localStorage === 'undefined') {
      return false;
    }

    const storedToken = localStorage.getItem(ACCESS_TOKEN_KEY);
    const storedUserJson = localStorage.getItem(AUTH_USER_KEY);

    if (!storedToken) {
      this.clearSession();
      return false;
    }

    if (isJwtExpired(storedToken)) {
      this.clearSession();
      return false;
    }

    // Token exists and is not expired
    this.tokenSignal.set(storedToken);

    if (storedUserJson) {
      try {
        const user = JSON.parse(storedUserJson) as AuthUser;
        this.currentUserSignal.set(user);
      } catch {
        // Fallback: extract user from JWT sub claim
        const payload = decodeJwtPayload(storedToken);
        if (payload?.sub) {
          this.currentUserSignal.set({
            userId: payload.sub,
            email: 'user@gateflow.io',
            fullName: 'User'
          });
        }
      }
    } else {
      const payload = decodeJwtPayload(storedToken);
      if (payload?.sub) {
        this.currentUserSignal.set({
          userId: payload.sub,
          email: 'user@gateflow.io',
          fullName: 'User'
        });
      }
    }

    return true;
  }

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.apiBase}/api/v1/auth/login`, credentials)
      .pipe(
        tap(response => {
          this.persistSession(response);
        })
      );
  }

  logout(redirectUrl: string = '/login'): void {
    this.clearSession();
    this.router.navigateByUrl(redirectUrl);
  }

  getValidToken(): string | null {
    const t = this.tokenSignal();
    if (!t) return null;
    if (isJwtExpired(t)) {
      this.clearSession();
      return null;
    }
    return t;
  }

  private persistSession(response: LoginResponse): void {
    const token = response.accessToken;
    const user: AuthUser = {
      userId: response.userId,
      email: response.email,
      fullName: response.fullName
    };

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ACCESS_TOKEN_KEY, token);
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
    }

    this.tokenSignal.set(token);
    this.currentUserSignal.set(user);
  }

  private clearSession(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(AUTH_USER_KEY);
    }
    this.tokenSignal.set(null);
    this.currentUserSignal.set(null);
  }
}
