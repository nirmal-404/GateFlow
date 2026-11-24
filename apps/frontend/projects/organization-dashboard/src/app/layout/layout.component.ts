import { Component, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from './sidebar/sidebar.component';
import { HeaderComponent } from './header/header.component';
import { NavigationService } from '../core/services/navigation.service';

@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, SidebarComponent, HeaderComponent],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.css'
})
export class LayoutComponent implements OnInit {
  readonly navService = inject(NavigationService);

  ngOnInit(): void {
    // If organizations have not been loaded yet (e.g. page reload with existing JWT session), fetch them
    if (this.navService.availableOrganizations().length === 0) {
      this.navService.loadOrganizations().subscribe();
    }
  }
}
