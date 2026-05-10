import { Component, signal, ChangeDetectionStrategy, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { SnackbarService } from '../../../core/services/snackbar.service';
import { APP_CONSTANTS } from '../../../core/constants/app.constants';

/**
 * Login Component
 * Handles user authentication
 * Optimized with OnPush change detection
 */
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  submitting = signal<boolean>(false);
  serverError = signal<string>('');
  private returnUrl: string = APP_CONSTANTS.ROUTES.HOME;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private snackbarService: SnackbarService,
    private cdr: ChangeDetectorRef
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  ngOnInit(): void {
    // Get returnUrl from query params, default to homepage
    this.route.queryParams.subscribe(params => {
      this.returnUrl = params['returnUrl'] || APP_CONSTANTS.ROUTES.HOME;
      
      // Show welcome message if coming from registration
      if (params['registered'] === 'true') {
        setTimeout(() => {
          this.snackbarService.showSuccess('Account created successfully! Please log in to continue.', 4000);
        }, 300);
      }
    });
  }

  get email() {
    return this.loginForm.get('email');
  }

  get password() {
    return this.loginForm.get('password');
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.serverError.set('');
    this.submitting.set(true);

    this.authService.login(this.loginForm.value).subscribe({
      next: () => {
        const user = this.authService.getUser();
        
        // Redirect based on user role and returnUrl
        if (user?.isAdmin) {
          this.router.navigate([APP_CONSTANTS.ROUTES.ADMIN]);
        } else {
          // Navigate to returnUrl or homepage
          this.router.navigateByUrl(this.returnUrl);
        }
      },
      error: (error: Error) => {
        const errorMessage = error.message || 'Invalid email or password';
        
        // Handle blocked user - show alert, clear storage, redirect to contact
        if (errorMessage === 'BLOCKED_USER' || errorMessage.toLowerCase().includes('blocked') || errorMessage.includes('blocked by admin')) {
          alert('Your account has been blocked, please contact customer support for assistance');
          
          const blockedEmail = this.loginForm.value.email || '';
          try {
            sessionStorage.clear();
            if (blockedEmail) {
              sessionStorage.setItem(APP_CONSTANTS.STORAGE_KEYS.BLOCKED_USER_EMAIL, blockedEmail);
            }
          } catch {
            // ignore storage errors
          }
          
          // Redirect to customer support page (blocked=true so contact form pre-fills email)
          this.router.navigate(['/contact'], { queryParams: { blocked: 'true' } });
          this.submitting.set(false);
          return;
        }
        
        // Handle other errors
        this.serverError.set(errorMessage);
        this.submitting.set(false);
      }
    });
  }

  navigateToRegister(): void {
    this.router.navigate(['/register']);
  }

  navigateToContact(): void {
    this.router.navigate(['/contact']);
  }
}

