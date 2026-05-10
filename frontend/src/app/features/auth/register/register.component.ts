import { Component, signal, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { APP_CONSTANTS } from '../../../core/constants/app.constants';

/**
 * Register Component
 * Optimized with OnPush change detection
 */
@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RegisterComponent {
  registerForm: FormGroup;
  submitting = signal<boolean>(false);
  serverError = signal<string>('');
  showPassword = signal<boolean>(false);

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {
    this.registerForm = this.fb.group({
      name: ['', [Validators.required]],
      email: ['', [Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  get name() {
    return this.registerForm.get('name');
  }

  get email() {
    return this.registerForm.get('email');
  }

  get password() {
    return this.registerForm.get('password');
  }

  togglePasswordVisibility(): void {
    this.showPassword.update(val => !val);
  }

  onSubmit(): void {
    // Validate form before submission
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    // Prevent multiple submissions
    if (this.submitting()) {
      return;
    }

    this.serverError.set('');
    this.submitting.set(true);
    this.cdr.markForCheck();

    this.authService.register(this.registerForm.value).subscribe({
      next: () => {
        // Show browser-native success alert
        window.alert('Account created successfully! Welcome to ROYAL ESSENCE ✨');
        
        // Redirect to login after user clicks OK
        this.router.navigate([APP_CONSTANTS.ROUTES.LOGIN]);
      },
      error: (error: Error) => {
        // Show browser-native error alert
        window.alert('Registration failed. Please try again.');
        
        // Also show in form for accessibility
        const errorMessage = error.message || 'Registration failed. Please try again.';
        this.serverError.set(errorMessage);
        this.submitting.set(false);
        this.cdr.markForCheck();
      }
    });
  }

  navigateToLogin(): void {
    this.router.navigate([APP_CONSTANTS.ROUTES.LOGIN]);
  }

  navigateToContact(): void {
    this.router.navigate(['/contact']);
  }
}

