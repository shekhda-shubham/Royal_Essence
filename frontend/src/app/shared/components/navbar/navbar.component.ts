import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../core/models/user.model';
import { APP_CONSTANTS } from '../../../core/constants/app.constants';

/**
 * Navbar Component
 * Main navigation with user profile
 * Optimized with OnPush change detection
 */
@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class NavbarComponent {
  // Reactive per-tab user state for the navbar
  user = signal<User | null>(null);
  isAdminRoute = signal<boolean>(false);
  showSearch = signal<boolean>(false);
  searchValue = signal<string>('');

  constructor(
    public authService: AuthService,
    private router: Router
  ) {
    // Keep navbar user state in sync with AuthService (per tab)
    this.authService.currentUser$.subscribe((u) => {
      this.user.set(u);
    });

    // Update isAdminRoute when route changes
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        this.isAdminRoute.set(event.urlAfterRedirects.startsWith('/admin'));
      });
    
    // Initial check
    this.isAdminRoute.set(this.router.url.startsWith('/admin'));
  }

  onLogout(): void {
    this.authService.logout();
  }

  onSearchClick(): void {
    const next = !this.showSearch();
    this.showSearch.set(next);
    this.router.navigate(['/'], { fragment: 'products' });

    if (!next) {
      this.searchValue.set('');
      window.dispatchEvent(new CustomEvent('product-search', { detail: { term: '' } }));
      return;
    }

    setTimeout(() => {
      const input = document.querySelector<HTMLInputElement>('.navbar-search-input');
      if (input) {
        input.focus();
        input.select();
      }
    }, 0);
  }

  onSearchInput(term: string): void {
    this.searchValue.set(term);
    window.dispatchEvent(new CustomEvent('product-search', { detail: { term } }));
  }

  navigateToProfile(): void {
    this.router.navigate(['/profile']);
  }

  navigateToLogin(): void {
    this.router.navigate([APP_CONSTANTS.ROUTES.LOGIN]);
  }

  /**
   * Handle cart navigation with secure access control
   * If user is not authenticated, show browser alert and redirect to login with returnUrl
   * If user is authenticated, navigate normally to cart
   */
  navigateToCart(event: Event): void {
    // Prevent default navigation to handle logic in component
    event.preventDefault();
    
    // Check authentication status using AuthService
    if (!this.authService.isLoggedIn()) {
      // Show browser-native alert for guest users
      window.alert('Please login first to access your cart.');
      
      // Redirect to login with returnUrl using Angular Router
      this.router.navigate([APP_CONSTANTS.ROUTES.LOGIN], {
        queryParams: { returnUrl: APP_CONSTANTS.ROUTES.CART }
      });
    } else {
      // User is authenticated, navigate normally to cart
      this.router.navigate([APP_CONSTANTS.ROUTES.CART]);
    }
  }

  getUserInitial(): string {
    const user = this.user();
    if (!user) return '?';
    return (user.name || user.email || 'U').charAt(0).toUpperCase();
  }

  getUserDisplayName(): string {
    const user = this.user();
    if (!user) return 'Guest';
    return user.name || user.email || 'Guest';
  }
}

