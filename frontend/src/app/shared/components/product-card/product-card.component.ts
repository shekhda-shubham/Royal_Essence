import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Router } from '@angular/router';
import { Product } from '../../../core/models/product.model';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { NotificationService } from '../../../core/services/notification.service';
import { normalizeImage, FALLBACK_IMG } from '../../utils/image.util';

/**
 * Product Card Component
 * Optimized with OnPush change detection
 */
@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './product-card.component.html',
  styleUrl: './product-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductCardComponent {
  @Input({ required: true }) product!: Product;
  @Output() addToCart = new EventEmitter<Product>();

  readonly fallbackImg = FALLBACK_IMG;

  constructor(
    private authService: AuthService,
    private router: Router,
    private cartService: CartService,
    private notificationService: NotificationService
  ) {}

  normalizeImage(src: string | undefined): string | undefined {
    return normalizeImage(src);
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.onerror = null;
    img.src = this.fallbackImg;
  }

  onAddToCartClick(event: Event): void {
    // Prevent event bubbling to parent routerLink
    event.stopPropagation();
    // Prevent default button behavior
    event.preventDefault();
    
    const token = this.authService.getToken();
    const user = this.authService.getUser();
    
    if (!token || !user) {
      const shouldLogin = window.confirm('Please login first then add product.');
      if (shouldLogin) {
        this.router.navigate(['/login']);
      }
      return;
    }
    
    // Add to cart immediately via CartService
    this.cartService.addToCart(this.product);
    
    // Emit event for parent component (if needed for additional logic)
    this.addToCart.emit(this.product);
    
    // Show luxury success notification
    this.notificationService.showSuccess('Added to cart');
  }

  // Helper used in template for role-based UI
  isAdmin(): boolean {
    return this.authService.isAdmin();
  }
}

