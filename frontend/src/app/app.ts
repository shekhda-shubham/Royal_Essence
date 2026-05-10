import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './shared/components/navbar/navbar.component';
import { SnackbarComponent } from './shared/components/snackbar/snackbar.component';
import { LuxuryToastComponent } from './shared/components/luxury-toast/luxury-toast.component';
import { UserStatusService } from './core/services/user-status.service';

/**
 * Root App Component
 * Optimized with OnPush change detection
 */
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent, SnackbarComponent, LuxuryToastComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class App {
  title = 'Royal Essence';

  constructor(private userStatusService: UserStatusService) {}
}
