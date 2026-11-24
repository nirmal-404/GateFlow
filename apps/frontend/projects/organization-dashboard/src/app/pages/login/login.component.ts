import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/services/auth.service';
import { NavigationService } from '../../core/services/navigation.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly navService = inject(NavigationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly hidePassword = signal<boolean>(true);
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string>('');

  readonly loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  togglePasswordVisibility(): void {
    this.hidePassword.update(hidden => !hidden);
  }

  onSubmit(): void {
    if (this.loginForm.invalid || this.isLoading()) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    const credentials = {
      email: this.loginForm.value.email!.trim(),
      password: this.loginForm.value.password!
    };

    // Flow: Login -> JWT received -> GET /api/v1/organizations -> Navigate to dashboard
    this.authService.login(credentials).subscribe({
      next: (res) => {
        this.navService.loadOrganizations(res.accessToken).subscribe({
          next: () => {
            this.isLoading.set(false);
            const returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/overview';
            this.router.navigateByUrl(returnUrl);
          },
          error: () => {
            // Even if organization list fetch fails or is empty, allow navigation to dashboard
            this.isLoading.set(false);
            const returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/overview';
            this.router.navigateByUrl(returnUrl);
          }
        });
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading.set(false);
        if (err.status === 400 || err.status === 401) {
          this.errorMessage.set(
            err.error?.message || 'Invalid email or password. Please try again.'
          );
        } else if (err.status === 0) {
          this.errorMessage.set(
            'Cannot reach the GateFlow Management API. Please ensure the backend server is running.'
          );
        } else {
          this.errorMessage.set(
            err.error?.message || 'An error occurred during authentication. Please try again.'
          );
        }
      }
    });
  }
}
