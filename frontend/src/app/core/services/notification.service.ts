import { Injectable } from '@angular/core';
import { Subject, Observable } from 'rxjs';

/**
 * Notification Type
 */
export type NotificationType = 'success' | 'error' | 'info';

/**
 * Notification Message Interface
 */
export interface NotificationMessage {
  message: string;
  type: NotificationType;
  duration?: number;
}

/**
 * Luxury Notification Service
 * Provides premium toast notifications for Aura Luxe
 * Uses Observable pattern for reactive messaging
 */
@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private readonly notifications$ = new Subject<NotificationMessage>();

  /**
   * Observable stream of notification messages
   */
  get notifications(): Observable<NotificationMessage> {
    return this.notifications$.asObservable();
  }

  /**
   * Show success notification
   * @param message - Success message to display
   * @param duration - Auto-dismiss duration in milliseconds (default: 3000)
   */
  showSuccess(message: string, duration: number = 3000): void {
    this.show({ message, type: 'success', duration });
  }

  /**
   * Show error notification
   * @param message - Error message to display
   * @param duration - Auto-dismiss duration in milliseconds (default: 4000)
   */
  showError(message: string, duration: number = 4000): void {
    this.show({ message, type: 'error', duration });
  }

  /**
   * Show info notification
   * @param message - Info message to display
   * @param duration - Auto-dismiss duration in milliseconds (default: 3000)
   */
  showInfo(message: string, duration: number = 3000): void {
    this.show({ message, type: 'info', duration });
  }

  /**
   * Show notification with custom configuration
   * @param config - Notification configuration
   */
  private show(config: NotificationMessage): void {
    this.notifications$.next({
      message: config.message,
      type: config.type,
      duration: config.duration || 3000
    });
  }
}

