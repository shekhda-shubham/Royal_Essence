import { Injectable } from '@angular/core';
import { Subject, Observable } from 'rxjs';

/**
 * Snackbar Message Interface
 */
export interface SnackbarMessage {
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error';
  duration?: number;
}

/**
 * Luxury Snackbar Service
 * Provides premium notification system for Aura Luxe
 * Uses Angular best practices with Observable pattern
 */
@Injectable({
  providedIn: 'root'
})
export class SnackbarService {
  private readonly messages$ = new Subject<SnackbarMessage>();

  /**
   * Observable stream of snackbar messages
   */
  get messages(): Observable<SnackbarMessage> {
    return this.messages$.asObservable();
  }

  /**
   * Show info snackbar
   */
  showInfo(message: string, duration: number = 4000): void {
    this.show({ message, type: 'info', duration });
  }

  /**
   * Show success snackbar
   */
  showSuccess(message: string, duration: number = 3000): void {
    this.show({ message, type: 'success', duration });
  }

  /**
   * Show warning snackbar
   */
  showWarning(message: string, duration: number = 4000): void {
    this.show({ message, type: 'warning', duration });
  }

  /**
   * Show error snackbar
   */
  showError(message: string, duration: number = 5000): void {
    this.show({ message, type: 'error', duration });
  }

  /**
   * Show snackbar with custom configuration
   */
  show(config: SnackbarMessage): void {
    this.messages$.next({
      message: config.message,
      type: config.type || 'info',
      duration: config.duration || 4000
    });
  }
}

