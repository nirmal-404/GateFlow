import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { Organization, OrganizationDto } from '../models/organization.model';
import { OrganizationService } from './organization.service';

export type { Organization } from '../models/organization.model';

export interface NavItem {
  label: string;
  route: string;
  icon: string;
  badge?: string;
}

const SELECTED_ORG_KEY = 'gateflow_selected_org_id';

@Injectable({
  providedIn: 'root'
})
export class NavigationService {
  private readonly orgService = inject(OrganizationService);

  readonly isMobileSidebarOpen = signal<boolean>(false);

  // Dynamic organization state
  readonly availableOrganizations = signal<Organization[]>([]);
  readonly currentOrganization = signal<Organization>({
    id: '',
    name: 'Loading...',
    slug: '',
    plan: 'Team'
  });
  readonly isLoadingOrganizations = signal<boolean>(false);

  readonly navItems: NavItem[] = [
    { label: 'Overview', route: '/overview', icon: 'overview' },
    { label: 'Applications', route: '/applications', icon: 'applications' },
    { label: 'APIs', route: '/apis', icon: 'apis' },
    { label: 'API Keys', route: '/api-keys', icon: 'api-keys' },
    { label: 'Analytics', route: '/analytics', icon: 'analytics' },
    { label: 'Team', route: '/team', icon: 'team' },
    { label: 'Settings', route: '/settings', icon: 'settings' }
  ];

  loadOrganizations(token?: string): Observable<OrganizationDto[]> {
    this.isLoadingOrganizations.set(true);
    return this.orgService.getUserOrganizations(token).pipe(
      tap({
        next: (orgDtos: OrganizationDto[]) => {
          this.isLoadingOrganizations.set(false);
          const orgs: Organization[] = orgDtos.map(dto => ({
            id: dto.id,
            name: dto.name,
            slug: dto.slug,
            plan: 'Team', // Default tier
            description: dto.description
          }));

          this.availableOrganizations.set(orgs);

          if (orgs.length > 0) {
            // Restore previously selected organization if still in the list
            const savedOrgId = typeof localStorage !== 'undefined' ? localStorage.getItem(SELECTED_ORG_KEY) : null;
            const found = savedOrgId ? orgs.find(o => o.id === savedOrgId) : null;
            const selected = found || orgs[0];
            this.currentOrganization.set(selected);
            if (typeof localStorage !== 'undefined') {
              localStorage.setItem(SELECTED_ORG_KEY, selected.id);
            }
          } else {
            this.currentOrganization.set({
              id: '',
              name: 'No Organization',
              slug: '',
              plan: 'Team'
            });
          }
        },
        error: () => {
          this.isLoadingOrganizations.set(false);
        }
      })
    );
  }

  selectOrganization(org: Organization): void {
    this.currentOrganization.set(org);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SELECTED_ORG_KEY, org.id);
    }
  }

  clearOrganizationState(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(SELECTED_ORG_KEY);
    }
    this.availableOrganizations.set([]);
    this.currentOrganization.set({
      id: '',
      name: 'Loading...',
      slug: '',
      plan: 'Team'
    });
  }

  toggleMobileSidebar(): void {
    this.isMobileSidebarOpen.update(open => !open);
  }

  closeMobileSidebar(): void {
    this.isMobileSidebarOpen.set(false);
  }

  openMobileSidebar(): void {
    this.isMobileSidebarOpen.set(true);
  }
}
