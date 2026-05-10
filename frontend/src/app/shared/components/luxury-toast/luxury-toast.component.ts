import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil } from 'rxjs';
import { NotificationService, NotificationMessage } from '../../../core/services/notification.service';

/**
 * Luxury Toast Component
 * Premium notification component for Aura Luxe
 * Displays elegant floating notifications with gold accents
 */
@Component({
  selector: 'app-luxury-toast',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './luxury-toast.component.html',
  styleUrl: './luxury-toast.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LuxuryToastComponent implements OnInit, OnDestroy {
  private readonly notificationService = inject(NotificationService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroy$ = new Subject<void>();
  
  notification: NotificationMessage | null = null;
  visible = false;
  private dismissTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    this.notificationService.notifications
      .pipe(takeUntil(this.destroy$))
      .subscribe((msg) => {
        this.showNotification(msg);
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.clearTimer();
  }

  /**
   * Display notification with animation
   */
  private showNotification(msg: NotificationMessage): void {
    // Clear any existing timer
    this.clearTimer();
    
    // Hide previous notification if visible
    if (this.visible) {
      this.hide();
      // Wait for fade out before showing new one
      setTimeout(() => {
        this.displayNewNotification(msg);
      }, 300);
    } else {
      this.displayNewNotification(msg);
    }
  }

  /**
   * Display new notification
   */
  private displayNewNotification(msg: NotificationMessage): void {
    this.notification = msg;
    this.visible = true;
    this.cdr.markForCheck();

    // Auto-dismiss after duration
    this.dismissTimer = setTimeout(() => {
      this.hide();
    }, msg.duration || 3000);
  }

  /**
   * Hide notification with fade animation
   */
  hide(): void {
    this.visible = false;
    this.clearTimer();
    this.cdr.markForCheck();
    
    // Wait for animation to complete before clearing message
    setTimeout(() => {
      if (!this.visible) {
        this.notification = null;
        this.cdr.markForCheck();
      }
    }, 400);
  }

  /**
   * Clear dismiss timer
   */
  private clearTimer(): void {
    if (this.dismissTimer) {
      clearTimeout(this.dismissTimer);
      this.dismissTimer = null;
    }
  }
}

