import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { OrganizationDto } from '../models/organization.model';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class OrganizationService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly apiBase = environment.apiBaseUrl;

  getUserOrganizations(token?: string): Observable<OrganizationDto[]> {
    const activeToken = token
      || (typeof this.authService.getValidToken === 'function' ? this.authService.getValidToken() : null)
      || (typeof this.authService.token === 'function' ? this.authService.token() : null)
      || (typeof localStorage !== 'undefined' ? localStorage.getItem('gateflow_access_token') : null);

    let headers = new HttpHeaders();
    if (activeToken) {
      headers = headers.set('Authorization', `Bearer ${activeToken}`);
    }

    return this.http.get<OrganizationDto[]>(`${this.apiBase}/api/v1/organizations`, { headers });
  }

  getOrganization(id: string): Observable<OrganizationDto> {
    const activeToken = (typeof this.authService.getValidToken === 'function' ? this.authService.getValidToken() : null)
      || (typeof this.authService.token === 'function' ? this.authService.token() : null)
      || (typeof localStorage !== 'undefined' ? localStorage.getItem('gateflow_access_token') : null);

    let headers = new HttpHeaders();
    if (activeToken) {
      headers = headers.set('Authorization', `Bearer ${activeToken}`);
    }

    return this.http.get<OrganizationDto>(`${this.apiBase}/api/v1/organizations/${id}`, { headers });
  }
}
