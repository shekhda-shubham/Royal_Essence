import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Order, OrderItem } from '../../../../core/models/order.model';
import { normalizeImage, FALLBACK_IMG } from '../../../../shared/utils/image.util';

/**
 * Premium Order Card Component
 * Reusable component for displaying individual orders
 */
@Component({
  selector: 'app-order-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './order-card.component.html',
  styleUrl: './order-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OrderCardComponent {
  @Input({ required: true }) order!: Order;
  @Output() acceptOrder = new EventEmitter<string>();
  @Output() cancelOrder = new EventEmitter<string>();
  @Output() clearOrder = new EventEmitter<string>();
  @Output() acceptItem = new EventEmitter<{ orderId: string; itemIndex: number }>();
  @Output() cancelItem = new EventEmitter<{ orderId: string; itemIndex: number }>();

  normalizeImage = normalizeImage;
  FALLBACK_IMG = FALLBACK_IMG;

  formatCurrency(amount: number): string {
    return `$${amount.toFixed(2)}`;
  }

  formatDate(dateString?: string): string {
    if (!dateString) return '—';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getItemTotal(item: OrderItem): number {
    return (item.price || 0) * (item.quantity || 1);
  }

  onAcceptOrder(): void {
    this.acceptOrder.emit(this.order._id);
  }

  onCancelOrder(): void {
    this.cancelOrder.emit(this.order._id);
  }

  onClearOrder(): void {
    this.clearOrder.emit(this.order._id);
  }

  onAcceptItem(itemIndex: number): void {
    this.acceptItem.emit({ orderId: this.order._id, itemIndex });
  }

  onCancelItem(itemIndex: number): void {
    this.cancelItem.emit({ orderId: this.order._id, itemIndex });
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.src = this.FALLBACK_IMG;
  }
}


