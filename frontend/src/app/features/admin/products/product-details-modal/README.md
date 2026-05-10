# Premium Luxury Product Details Modal

## Overview
A cinematic, luxury-styled product details modal for the Aura Luxe admin panel. Built with Angular and styled with the Obsidian Royal theme (Black & Champagne Gold).

## Component Structure

```
admin/products/product-details-modal/
├── product-details-modal.component.ts
├── product-details-modal.component.html
├── product-details-modal.component.scss
└── README.md
```

## Features

### Design
- **Obsidian Royal Theme**: Black background with champagne gold accents
- **Cinematic Backdrop**: Blurred dark overlay with smooth fade-in
- **Glass Effect Modal**: Premium glass container with gold border glow
- **Two-Column Layout**: Large product image (left) + Form (right)
- **Smooth Animations**: Scale & fade entrance, floating image effect
- **Responsive Design**: Stacks vertically on mobile

### Functionality
- View and edit product details
- Update product information
- Deactivate products
- ESC key to close
- Click outside backdrop to close
- Form validation
- Loading states with luxury spinner

## Usage

### Basic Integration

```typescript
// In your component
import { ProductDetailsModalComponent } from './features/admin/products/product-details-modal/product-details-modal.component';
import { Product } from './core/models/product.model';

export class YourComponent {
  selectedProduct: Product | null = null;
  showModal = false;

  openProductModal(product: Product): void {
    this.selectedProduct = product;
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.selectedProduct = null;
  }

  onProductUpdate(updatedProduct: Product): void {
    // Handle product update
    console.log('Product updated:', updatedProduct);
    // Update your products list
  }

  onProductDeactivate(productId: string): void {
    // Handle product deactivation
    console.log('Product deactivated:', productId);
  }
}
```

```html
<!-- In your template -->
@if (showModal && selectedProduct) {
  <app-product-details-modal
    [product]="selectedProduct"
    (close)="closeModal()"
    (update)="onProductUpdate($event)"
    (deactivate)="onProductDeactivate($event)"
  />
}

<!-- Example: Click product card to open modal -->
@for (product of products(); track product._id) {
  <div class="product-card" (click)="openProductModal(product)">
    <!-- Product card content -->
  </div>
}
```

### Component API

#### Inputs
- `product: Product` (required) - The product object to display/edit

#### Outputs
- `close: EventEmitter<void>` - Emitted when modal is closed
- `update: EventEmitter<Product>` - Emitted when product is updated
- `deactivate: EventEmitter<string>` - Emitted when product is deactivated

## Styling

### Color Palette
- **Backdrop**: `rgba(0, 0, 0, 0.75)` with `backdrop-filter: blur(8px)`
- **Modal Background**: `rgba(20, 20, 25, 0.95)`
- **Gold Gradient**: `linear-gradient(135deg, #d4af37, #f5e6b3, #b8860b)`
- **Text Primary**: `#ffffff`
- **Text Secondary**: `#cfcfcf`
- **Text Muted**: `#777777`

### Typography
- **Headings**: Playfair Display / Cinzel (serif)
- **Body**: Poppins (sans-serif)

### Animations
- **Backdrop**: Fade-in (0.3s)
- **Modal**: Scale + fade entrance (0.3s cubic-bezier)
- **Image**: Floating animation (6s infinite)
- **Buttons**: Hover scale + glow effects

## Form Fields

1. **Product Name** (required)
2. **Price (INR)** (required, number)
3. **Category** (dropdown)
4. **Description** (textarea)
5. **Image URL** (optional)

## Product Meta Info

Displays:
- Product ID
- Status (Active/Inactive badge)
- Created Date
- Updated Date

## Responsive Breakpoints

- **Desktop (>968px)**: Two-column layout
- **Tablet (≤968px)**: Stacked layout, image first
- **Mobile (≤768px)**: Compact spacing, full-width buttons
- **Small Mobile (≤480px)**: Reduced padding, smaller fonts

## Keyboard Shortcuts

- **ESC**: Closes the modal
- **Click Outside**: Closes the modal

## Future Enhancements

- [ ] Image upload instead of URL input
- [ ] Multiple image support
- [ ] Product variants management
- [ ] Stock management
- [ ] Bulk edit functionality
- [ ] Product preview mode
- [ ] Undo/Redo functionality


