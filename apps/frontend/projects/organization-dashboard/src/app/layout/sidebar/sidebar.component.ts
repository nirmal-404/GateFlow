import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { NavigationService, Organization } from '../../core/services/navigation.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, MatMenuModule, MatButtonModule],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css'
})
export class SidebarComponent {
  readonly navService = inject(NavigationService);
  readonly authService = inject(AuthService);

  readonly currentOrg = this.navService.currentOrganization;
  readonly availableOrgs = this.navService.availableOrganizations;
  readonly navItems = this.navService.navItems;

  readonly currentUser = this.authService.currentUser;
  readonly userInitials = computed<string>(() => {
    const user = this.currentUser();
    if (!user?.fullName) return 'U';
    const parts = user.fullName.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return user.fullName.slice(0, 2).toUpperCase();
  });

  switchOrg(org: Organization): void {
    this.navService.selectOrganization(org);
  }

  onNavigate(): void {
    this.navService.closeMobileSidebar();
  }

  logout(): void {
    this.authService.logout();
  }
}
