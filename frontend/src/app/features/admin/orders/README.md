# Premium Luxury Admin Orders Management

## Overview
A premium, luxury-styled "Manage Orders" page for the Aura Luxe admin panel, built with Angular and styled with the Obsidian Royal theme (Black & Champagne Gold).

## Component Structure

```
admin/orders/
├── orders.component.ts          # Main orders page component
├── orders.component.html        # Orders page template
├── orders.component.scss        # Orders page styles
├── order-card/
│   ├── order-card.component.ts  # Reusable order card component
│   ├── order-card.component.html
│   └── order-card.component.scss
└── README.md
```

## Features

### Design
- **Obsidian Royal Theme**: Black background with champagne gold accents
- **Premium Glass Cards**: Backdrop blur effect with subtle borders
- **Smooth Animations**: Fade-in on load, hover effects
- **Responsive Layout**: Mobile-friendly with horizontal scroll for tables

### Functionality
- View all orders with customer information
- Accept/Cancel entire orders
- Accept/Cancel individual order items
- Clear/Remove orders
- Status badges (Pending, Accepted, Cancelled)
- Product table with images, prices, quantities

## Usage

### Route
Access via: `/admin/orders`

### Integration
The component can also be integrated into the existing admin dashboard by importing it:

```typescript
import { OrdersComponent } from './features/admin/orders/orders.component';
```

## Data Structure

### Order Model
```typescript
interface Order {
  _id: string;
  items: OrderItem[];
  total: number;
  userEmail?: string;
  userName?: string;
  createdAt?: string;
  updatedAt?: string;
  status?: 'pending' | 'accepted' | 'cancelled';
}
```

### OrderItem Model
```typescript
interface OrderItem {
  productId: string;
  name: string;
  image?: string;
  price: number;
  quantity: number;
  status?: 'pending' | 'accepted' | 'cancelled';
}
```

## Styling

### Color Palette
- **Background**: `radial-gradient(circle at top right, #111111, #000000)`
- **Card Background**: `rgba(20, 20, 25, 0.85)`
- **Gold Gradient**: `linear-gradient(135deg, #d4af37, #f5e6b3, #b8860b)`
- **Gold Glow**: `rgba(212, 175, 55, 0.35)`
- **Text Primary**: `#ffffff`
- **Text Secondary**: `#cfcfcf`
- **Text Muted**: `#777777`

### Typography
- **Headings**: Playfair Display / Cinzel (serif)
- **Body**: Poppins (sans-serif)

## API Integration

Replace the mock data in `orders.component.ts` with actual API calls:

```typescript
private loadOrders(): void {
  this.apiService.fetchOrders().subscribe({
    next: (orders) => {
      this.orders.set(orders || []);
      this.loading.set(false);
    },
    error: (error) => {
      console.error('Error loading orders:', error);
      this.loading.set(false);
    }
  });
}
```

## Responsive Breakpoints

- **Desktop**: Full layout with side-by-side header
- **Tablet (≤1024px)**: Stacked header, full-width buttons
- **Mobile (≤768px)**: Horizontal scroll for table, stacked layout
- **Small Mobile (≤480px)**: Compact spacing, smaller fonts

## Future Enhancements

- [ ] Filter orders by status
- [ ] Search orders by customer name/email
- [ ] Sort orders by date/amount
- [ ] Pagination for large order lists
- [ ] Export orders to CSV/PDF
- [ ] Order details modal
- [ ] Real-time order updates


