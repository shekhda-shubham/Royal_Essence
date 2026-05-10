import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { User } from '../../../core/models/user.model';
import { AuthService } from '../../../core/services/auth.service';

/**
 * Profile Component
 * Optimized with OnPush change detection
 */
@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProfileComponent implements OnInit {
  user: User | null = null;

  constructor(
    private authService: AuthService,
    public router: Router
  ) {
  }

  ngOnInit(): void {
    const token = this.authService.getToken();
    const user = this.authService.getUser();
    this.user = user;
    if (!token || !user) {
      alert('Please login to view your profile.');
      this.router.navigate(['/login']);
    }
  }

  getAvatarInitial(user: User): string {
    if (user?.name?.trim()) return user.name.trim().charAt(0).toUpperCase();
    if (user?.email?.trim()) return user.email.trim().charAt(0).toUpperCase();
    return '?';
  }

  onLogout(): void {
    this.authService.logout();
  }
}

