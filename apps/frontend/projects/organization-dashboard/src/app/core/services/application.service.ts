import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Application,
  CreateApplicationPayload,
  UpdateApplicationPayload
} from '../models/application.model';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class ApplicationService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly apiBase = environment.apiBaseUrl;

  private getAuthHeaders(token?: string): HttpHeaders {
    const activeToken = token
      || (typeof this.authService.getValidToken === 'function' ? this.authService.getValidToken() : null)
      || (typeof this.authService.token === 'function' ? this.authService.token() : null)
      || (typeof localStorage !== 'undefined' ? localStorage.getItem('gateflow_access_token') : null);

    let headers = new HttpHeaders();
    if (activeToken) {
      headers = headers.set('Authorization', `Bearer ${activeToken}`);
    }
    return headers;
  }

  getApplications(organizationId: string): Observable<Application[]> {
    return this.http.get<Application[]>(
      `${this.apiBase}/api/v1/organizations/${organizationId}/applications`,
      { headers: this.getAuthHeaders() }
    );
  }

  getApplication(organizationId: string, applicationId: string): Observable<Application> {
    return this.http.get<Application>(
      `${this.apiBase}/api/v1/organizations/${organizationId}/applications/${applicationId}`,
      { headers: this.getAuthHeaders() }
    );
  }

  createApplication(organizationId: string, payload: CreateApplicationPayload): Observable<Application> {
    return this.http.post<Application>(
      `${this.apiBase}/api/v1/organizations/${organizationId}/applications`,
      payload,
      { headers: this.getAuthHeaders() }
    );
  }

  updateApplication(
    organizationId: string,
    applicationId: string,
    payload: UpdateApplicationPayload
  ): Observable<Application> {
    return this.http.put<Application>(
      `${this.apiBase}/api/v1/organizations/${organizationId}/applications/${applicationId}`,
      payload,
      { headers: this.getAuthHeaders() }
    );
  }

  deleteApplication(organizationId: string, applicationId: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiBase}/api/v1/organizations/${organizationId}/applications/${applicationId}`,
      { headers: this.getAuthHeaders() }
    );
  }

  deactivateApplication(organizationId: string, applicationId: string): Observable<Application> {
    return this.http.patch<Application>(
      `${this.apiBase}/api/v1/organizations/${organizationId}/applications/${applicationId}/deactivate`,
      {},
      { headers: this.getAuthHeaders() }
    );
  }

  reactivateApplication(organizationId: string, applicationId: string): Observable<Application> {
    return this.http.patch<Application>(
      `${this.apiBase}/api/v1/organizations/${organizationId}/applications/${applicationId}/reactivate`,
      {},
      { headers: this.getAuthHeaders() }
    );
  }
}
