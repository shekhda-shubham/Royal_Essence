import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Order, OrderItem } from '../../../core/models/order.model';
import { OrderCardComponent } from './order-card/order-card.component';

/**
 * Premium Luxury Admin Orders Management Component
 * Obsidian Royal Theme - Black & Champagne Gold
 */
@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [CommonModule, OrderCardComponent],
  templateUrl: './orders.component.html',
  styleUrl: './orders.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OrdersComponent implements OnInit {
  orders = signal<Order[]>([]);
  loading = signal<boolean>(true);

  ngOnInit(): void {
    // Simulate loading
    setTimeout(() => {
      this.loadOrders();
      this.loading.set(false);
    }, 800);
  }

  private loadOrders(): void {
    // Mock data - Replace with actual API call
    const mockOrders: Order[] = [
      {
        _id: 'ord_001_2024',
        items: [
          {
            productId: 'prod_001',
            name: 'Midnight Elegance',
            image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?w=200',
            price: 189.00,
            quantity: 2,
            status: 'pending'
          },
          {
            productId: 'prod_002',
            name: 'Rose Velvet',
            image: 'https://images.unsplash.com/photo-1595425970377-c97073c48e39?w=200',
            price: 165.00,
            quantity: 1,
            status: 'accepted'
          }
        ],
        total: 543.00,
        userEmail: 'customer@example.com',
        userName: 'John Doe',
        createdAt: new Date().toISOString(),
        status: 'pending'
      },
      {
        _id: 'ord_002_2024',
        items: [
          {
            productId: 'prod_003',
            name: 'Golden Hour',
            image: 'https://images.unsplash.com/photo-1615634260167-c8cdede054de?w=200',
            price: 199.00,
            quantity: 3,
            status: 'accepted'
          }
        ],
        total: 597.00,
        userEmail: 'jane.smith@example.com',
        userName: 'Jane Smith',
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        status: 'accepted'
      },
      {
        _id: 'ord_003_2024',
        items: [
          {
            productId: 'prod_004',
            name: 'Mystic Bloom',
            image: 'https://images.unsplash.com/photo-1612817288484-6f916006741a?w=200',
            price: 175.00,
            quantity: 1,
            status: 'cancelled'
          },
          {
            productId: 'prod_005',
            name: 'Noir Essence',
            image: 'https://images.unsplash.com/photo-1615634260167-c8cdede054de?w=200',
            price: 220.00,
            quantity: 1,
            status: 'cancelled'
          }
        ],
        total: 395.00,
        userEmail: 'mike.wilson@example.com',
        userName: 'Mike Wilson',
        createdAt: new Date(Date.now() - 172800000).toISOString(),
        status: 'cancelled'
      }
    ];

    this.orders.set(mockOrders);
  }

  onAcceptOrder(orderId: string): void {
    this.orders.update(orders =>
      orders.map(order =>
        order._id === orderId
          ? { ...order, status: 'accepted' as const }
          : order
      )
    );
  }

  onCancelOrder(orderId: string): void {
    this.orders.update(orders =>
      orders.map(order =>
        order._id === orderId
          ? { ...order, status: 'cancelled' as const }
          : order
      )
    );
  }

  onClearOrder(orderId: string): void {
    this.orders.update(orders => orders.filter(order => order._id !== orderId));
  }

  onAcceptItem(orderId: string, itemIndex: number): void {
    this.orders.update(orders =>
      orders.map(order =>
        order._id === orderId
          ? {
              ...order,
              items: order.items.map((item, idx) =>
                idx === itemIndex
                  ? { ...item, status: 'accepted' as const }
                  : item
              )
            }
          : order
      )
    );
  }

  onCancelItem(orderId: string, itemIndex: number): void {
    this.orders.update(orders =>
      orders.map(order =>
        order._id === orderId
          ? {
              ...order,
              items: order.items.map((item, idx) =>
                idx === itemIndex
                  ? { ...item, status: 'cancelled' as const }
                  : item
              )
            }
          : order
      )
    );
  }
}


