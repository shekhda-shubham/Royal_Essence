import { Component, OnInit, Signal, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { CartService } from '../../../core/services/cart.service';
import { OrdersService } from '../../../core/services/orders.service';
import { AuthService } from '../../../core/services/auth.service';
import { CartItem } from '../../../core/models/cart-item.model';
import { BankDetails, ShippingAddress } from '../../../core/models/order.model';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.scss',
})
export class CheckoutComponent implements OnInit {
  cart!: Signal<CartItem[]>;
  totalPrice!: Signal<number>;

  selectedPayment = signal<'cod' | 'online'>('cod');
  isProcessing = signal(false);
  orderPlaced = signal(false);
  paymentStatus = signal<'paid' | 'unpaid'>('unpaid');
  paymentNotice = signal<{ type: 'success' | 'error'; message: string } | null>(null);

  shippingAddress: ShippingAddress = {
    fullName: '',
    phone: '',
    addressLine: '',
    city: '',
    state: '',
    pincode: '',
  };

  bankDetails: BankDetails = {
    bankName: '',
    accountHolderName: '',
    accountNumber: '',
    ifscCode: '',
  };

  constructor(
    private cartService: CartService,
    private ordersService: OrdersService,
    private authService: AuthService,
    private router: Router
  ) {
    this.cart = this.cartService.cart;
    this.totalPrice = this.cartService.totalPrice;
  }

  ngOnInit(): void {
    const token = this.authService.getToken();
    if (!token) {
      this.router.navigate(['/login']);
      return;
    }
    // If cart is empty, redirect back to cart
    if (this.cart().length === 0) {
      this.router.navigate(['/cart']);
    }
  }

  selectPayment(method: 'cod' | 'online'): void {
    this.selectedPayment.set(method);
    this.paymentNotice.set(null);
  }

  private validateCheckoutDetails(): boolean {
    const shipping = this.shippingAddress;
    const shippingFields: Array<[string, string]> = [
      ['Full name', shipping.fullName],
      ['Phone number', shipping.phone],
      ['Address', shipping.addressLine],
      ['City', shipping.city],
      ['State', shipping.state],
      ['Pincode', shipping.pincode],
    ];

    const missingShippingField = shippingFields.find(([, value]) => !String(value || '').trim());
    if (missingShippingField) {
      window.alert(`❌ ${missingShippingField[0]} is required.`);
      return false;
    }

    if (!/^\d{10}$/.test(shipping.phone.trim())) {
      window.alert('❌ Phone number must be exactly 10 digits.');
      return false;
    }

    if (!/^\d{6}$/.test(shipping.pincode.trim())) {
      window.alert('❌ Pincode must be exactly 6 digits.');
      return false;
    }

    if (this.selectedPayment() === 'online') {
      const bank = this.bankDetails;
      const bankFields: Array<[string, string]> = [
        ['Bank name', bank.bankName],
        ['Account holder name', bank.accountHolderName],
        ['Account number', bank.accountNumber],
        ['IFSC code', bank.ifscCode],
      ];
      const missingBankField = bankFields.find(([, value]) => !String(value || '').trim());
      if (missingBankField) {
        window.alert(`❌ ${missingBankField[0]} is required for online payment.`);
        return false;
      }
    }

    return true;
  }

  private async processOnlinePayment(): Promise<boolean> {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    return Math.random() >= 0.3;
  }

  async placeOrder(): Promise<void> {
    const cartItems = this.cart();
    if (!cartItems.length || this.isProcessing()) return;

    const user = this.authService.getUser();
    if (!user) {
      window.alert('❌ Please login and try again.');
      return;
    }
    if (!this.validateCheckoutDetails()) {
      return;
    }

    this.isProcessing.set(true);
    this.paymentNotice.set(null);

    const items = cartItems.map((c) => ({
      productId: c._id || c.id,
      name: c.name,
      image: c.image,
      price: c.price,
      quantity: c.quantity,
    }));

    try {
      let paymentStatus: 'paid' | 'unpaid' = 'unpaid';

      if (this.selectedPayment() === 'online') {
        const isPaymentSuccessful = await this.processOnlinePayment();
        paymentStatus = isPaymentSuccessful ? 'paid' : 'unpaid';
        if (isPaymentSuccessful) {
          this.paymentNotice.set({ type: 'success', message: 'Online payment successful. Your order has been confirmed.' });
        } else {
          this.paymentNotice.set({ type: 'error', message: 'Online payment failed. Order saved as unpaid. Please contact support for help.' });
        }
      }

      await firstValueFrom(
        this.ordersService.createOrder({
          items,
          total: this.totalPrice(),
          userEmail: user.email,
          userName: user.name,
          paymentMethod: this.selectedPayment(),
          paymentStatus,
          shippingAddress: { ...this.shippingAddress },
          bankDetails: this.selectedPayment() === 'online' ? { ...this.bankDetails } : undefined,
        })
      );

      this.paymentStatus.set(paymentStatus);
      this.cartService.clearCart();
      this.orderPlaced.set(true);

      // Redirect to orders after a brief delay so user sees success
      setTimeout(() => {
        this.router.navigate(['/orders']);
      }, 2000);
    } catch (error) {
      console.error('Checkout error:', error);
      window.alert('❌ Failed to place order. Please try again.');
    } finally {
      this.isProcessing.set(false);
    }
  }

  goBack(): void {
    this.router.navigate(['/cart']);
  }
}
