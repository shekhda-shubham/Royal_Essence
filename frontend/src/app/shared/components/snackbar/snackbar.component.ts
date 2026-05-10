import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil } from 'rxjs';
import { SnackbarService, SnackbarMessage } from '../../../core/services/snackbar.service';

/**
 * Luxury Snackbar Component
 * Premium notification component for Aura Luxe
 * Matches the dark gold-black theme with elegant animations
 */
@Component({
  selector: 'app-snackbar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './snackbar.component.html',
  styleUrl: './snackbar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SnackbarComponent implements OnInit, OnDestroy {
  private readonly snackbarService = inject(SnackbarService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroy$ = new Subject<void>();
  
  message: SnackbarMessage | null = null;
  visible = false;

  ngOnInit(): void {
    this.snackbarService.messages
      .pipe(takeUntil(this.destroy$))
      .subscribe((msg) => {
        this.showMessage(msg);
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private showMessage(msg: SnackbarMessage): void {
    this.message = msg;
    this.visible = true;
    this.cdr.markForCheck();

    // Auto-hide after duration
    setTimeout(() => {
      this.hide();
    }, msg.duration || 4000);
  }

  hide(): void {
    this.visible = false;
    this.cdr.markForCheck();
    
    // Wait for animation to complete before clearing message
    setTimeout(() => {
      if (!this.visible) {
        this.message = null;
        this.cdr.markForCheck();
      }
    }, 300);
  }
}

