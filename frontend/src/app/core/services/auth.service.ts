import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable } from 'rxjs';
import { User } from '../models/user.model';
import { APP_CONSTANTS } from '../constants/app.constants';
import { AuthApiService, LoginPayload, RegisterPayload } from './auth-api.service';
import { LoggerService } from './logger.service';

/**
 * Authentication Service
 * - Manages authentication state per browser tab
 * - Uses sessionStorage (not localStorage) so tabs are independent
 * - Uses BehaviorSubject for reactive auth state management
 */
@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly authApiService = inject(AuthApiService);
  private readonly logger = inject(LoggerService);

  // BehaviorSubjects hold the current auth state for this TAB only
  private readonly currentUserSubject = new BehaviorSubject<User | null>(null);
  private readonly tokenSubject = new BehaviorSubject<string | null>(null);

  // Public observables (if components want to react to auth changes)
  readonly currentUser$ = this.currentUserSubject.asObservable();
  readonly token$ = this.tokenSubject.asObservable();

  constructor(private router: Router) {
    // If this tab was opened from another tab, always start fresh as Guest
    if (typeof window !== 'undefined' && window.opener) {
      try {
        sessionStorage.clear();
      } catch {
        // ignore storage errors
      }
    }

    // Restore auth from this tab's session storage (if present)
    const user = this.loadUserFromStorage();
    const token = this.loadTokenFromStorage();
    if (token && user) {
      this.currentUserSubject.next(user);
      this.tokenSubject.next(token);
    }
  }

  /**
   * Internal helper to persist / clear auth state in sessionStorage
   */
  private persistAuth(token: string | null, user: User | null): void {
    if (typeof window === 'undefined') return;
    try {
      if (!window.sessionStorage) return;

      if (token && user) {
        sessionStorage.setItem(APP_CONSTANTS.STORAGE_KEYS.TOKEN, token);
        sessionStorage.setItem(APP_CONSTANTS.STORAGE_KEYS.USER, JSON.stringify(user));
      } else {
        sessionStorage.removeItem(APP_CONSTANTS.STORAGE_KEYS.TOKEN);
        sessionStorage.removeItem(APP_CONSTANTS.STORAGE_KEYS.USER);
      }
    } catch {
      // Ignore storage errors to avoid breaking the app
    }
  }

  /**
   * Set authentication state for this tab.
   */
  private setAuthState(token: string | null, user: User | null): void {
    this.tokenSubject.next(token);
    this.currentUserSubject.next(user);
    this.persistAuth(token, user);
  }

  /**
   * Convenience method used after successful login.
   */
  private setAuth(token: string, user: User): void {
    this.setAuthState(token, user);
  }

  getToken(): string | null {
    return this.tokenSubject.value;
  }

  getUser(): User | null {
    return this.currentUserSubject.value;
  }

  /**
   * Backwards-compatible alias.
   */
  getCurrentUser(): User | null {
    return this.getUser();
  }

  /**
   * Check if user is currently logged in (in this tab).
   */
  isLoggedIn(): boolean {
    return !!this.tokenSubject.value;
  }

  /**
   * Backwards-compatible alias used by some guards.
   */
  isAuthenticated(): boolean {
    return this.isLoggedIn();
  }

  /**
   * Get the current role for this tab.
   * - 'admin' for admin users
   * - 'user' for logged-in non-admin customers
   * - 'guest' when not authenticated
   */
  getRole(): 'admin' | 'user' | 'guest' {
    const user = this.currentUserSubject.value;
    if (!user) return 'guest';
    return user.isAdmin ? 'admin' : 'user';
  }

  /**
   * Convenience boolean for admin checks.
   */
  isAdmin(): boolean {
    return this.getRole() === 'admin';
  }

  login(credentials: LoginPayload): Observable<void> {
    return new Observable(observer => {
      this.authApiService.login(credentials).subscribe({
        next: (response) => {
          this.setAuth(response.token, response.user);
          this.logger.info('User logged in successfully', { email: response.user.email });
          observer.next();
          observer.complete();
        },
        error: (error) => {
          this.logger.error('Login failed', error);
          observer.error(error);
        }
      });
    });
  }

  register(credentials: RegisterPayload): Observable<void> {
    return new Observable(observer => {
      this.authApiService.register(credentials).subscribe({
        next: () => {
          this.logger.info('User registered successfully', { email: credentials.email });
          observer.next();
          observer.complete();
        },
        error: (error) => {
          this.logger.error('Registration failed', error);
          observer.error(error);
        }
      });
    });
  }

  logout(): void {
    this.logger.info('User logged out');
    this.setAuthState(null, null);
    // Also clear any "blocked user" email stored for this tab
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        sessionStorage.removeItem(APP_CONSTANTS.STORAGE_KEYS.BLOCKED_USER_EMAIL);
      }
    } catch {
      // ignore
    }
    this.router.navigate([APP_CONSTANTS.ROUTES.LOGIN]);
  }

  private loadUserFromStorage(): User | null {
    try {
      if (typeof window === 'undefined' || !window.sessionStorage) {
        return null;
      }
      const userStr = sessionStorage.getItem(APP_CONSTANTS.STORAGE_KEYS.USER);
      return userStr ? JSON.parse(userStr) : null;
    } catch {
      return null;
    }
  }

  private loadTokenFromStorage(): string | null {
    try {
      if (typeof window === 'undefined' || !window.sessionStorage) {
        return null;
      }
      return sessionStorage.getItem(APP_CONSTANTS.STORAGE_KEYS.TOKEN);
    } catch {
      return null;
    }
  }
}

