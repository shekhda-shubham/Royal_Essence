import { Component, OnInit, ChangeDetectionStrategy, Signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';
import { CartItem } from '../../../core/models/cart-item.model';

/**
 * Cart Component
 * Optimized with OnPush change detection
 */
@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CartComponent implements OnInit {
  cart!: Signal<CartItem[]>;
  totalPrice!: Signal<number>;

  constructor(
    private cartService: CartService,
    private authService: AuthService,
    public router: Router
  ) {
    this.cart = this.cartService.cart;
    this.totalPrice = this.cartService.totalPrice;
  }

  ngOnInit(): void {
    const token = this.authService.getToken();
    if (!token) {
      alert('Please login first to access Cart.');
      this.router.navigate(['/login']);
    }
  }

  increaseQty(id: string): void {
    this.cartService.increaseQty(id);
  }

  decreaseQty(id: string): void {
    this.cartService.decreaseQty(id);
  }

  removeFromCart(id: string): void {
    this.cartService.removeFromCart(id);
  }

  clearCart(): void {
    this.cartService.clearCart();
  }

  /**
   * Navigate to the checkout page
   */
  proceedToCheckout(): void {
    if (this.cart().length === 0) return;
    this.router.navigate(['/checkout']);
  }
}


