import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../core/models/user.model';
import { APP_CONSTANTS } from '../../../core/constants/app.constants';

/**
 * Contact Component
 */
@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ContactComponent implements OnInit {
  contactForm: FormGroup;
  submitting = signal<boolean>(false);
  toast = signal<string>('');
  currentUser: User | null = null;

  constructor(
    private fb: FormBuilder,
    private apiService: ApiService,
    private authService: AuthService,
    private route: ActivatedRoute
  ) {
    this.contactForm = this.fb.group({
      email: [''],
      message: ['', [Validators.required]]
    });
  }

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    const emailFromUser = this.currentUser?.email;
    const isBlockedRedirect = this.route.snapshot.queryParamMap.get('blocked') === 'true';
    const emailFromBlocked = isBlockedRedirect
      ? sessionStorage.getItem(APP_CONSTANTS.STORAGE_KEYS.BLOCKED_USER_EMAIL)
      : null;
    const emailToUse = emailFromUser || emailFromBlocked || '';
    if (emailToUse) {
      this.contactForm.patchValue({ email: emailToUse });
    }
  }

  get message() {
    return this.contactForm.get('message');
  }

  onSubmit(): void {
    if (this.contactForm.invalid) {
      this.contactForm.markAllAsTouched();
      if (!this.contactForm.value.message) {
        this.toast.set('Please fill the message field.');
        setTimeout(() => this.toast.set(''), 2000);
      }
      return;
    }

    const user = this.authService.getCurrentUser();
    const emailFromForm = (this.contactForm.value.email || '').trim();

    if (!user && !emailFromForm) {
      this.toast.set('Please enter your email address.');
      setTimeout(() => this.toast.set(''), 2000);
      return;
    }

    this.submitting.set(true);

    this.apiService.createSupportTicket({
      message: this.contactForm.value.message,
      userEmail: user?.email || emailFromForm,
      userName: user?.name || ''
    }).subscribe({
      next: () => {
        this.contactForm.patchValue({ message: '' });
        this.toast.set('Support request submitted.');
        setTimeout(() => this.toast.set(''), 2000);
        this.submitting.set(false);
      },
      error: (error: Error) => {
        this.toast.set(error.message || 'Failed to submit');
        setTimeout(() => this.toast.set(''), 2500);
        this.submitting.set(false);
      }
    });
  }
}

