import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { APP_CONSTANTS } from '../constants/app.constants';

/**
 * Admin Guard
 * Protects admin routes - requires authentication AND admin role
 * Also checks if user is blocked and redirects to contact page
 */
export const adminGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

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
    
    if (authService.isAdmin()) {
      return true;
    }
    
    // User is authenticated but not admin
    router.navigate(['/']);
    return false;
  }

  // User is not authenticated
  router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
  return false;
};

