import { inject } from '@angular/core';
import { Router, CanActivateFn, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { SnackbarService } from '../services/snackbar.service';
import { APP_CONSTANTS } from '../constants/app.constants';

/**
 * Auth Guard
 * Protects routes that require authentication
 * Shows premium snackbar notification and redirects to login with returnUrl
 * Also checks if user is blocked and redirects to contact page
 */
export const authGuard: CanActivateFn = (route, state: RouterStateSnapshot) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const snackbarService = inject(SnackbarService);

  if (authService.isLoggedIn()) {
    const user = authService.getUser();
    
    // Check if user is blocked
    if (user?.isBlocked) {
      alert('Your account has been blocked, please contact customer support for assistance');
      
      const blockedEmail = user?.email || '';
      sessionStorage.clear();
      if (blockedEmail) {
        sessionStorage.setItem(APP_CONSTANTS.STORAGE_KEYS.BLOCKED_USER_EMAIL, blockedEmail);
      }
      
      // Redirect to customer support page (blocked=true so contact form pre-fills email)
      router.navigate(['/contact'], { queryParams: { blocked: 'true' } });
      return false;
    }
    
    return true;
  }

  // Show premium snackbar notification
  snackbarService.showInfo('Please login first to access your cart.');

  // Redirect to login with returnUrl
  router.navigate(['/login'], { 
    queryParams: { returnUrl: state.url } 
  });
  
  return false;
};

