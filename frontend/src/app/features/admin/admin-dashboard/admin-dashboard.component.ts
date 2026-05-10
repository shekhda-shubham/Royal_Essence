import { Component, OnInit, signal, computed, ChangeDetectionStrategy, ChangeDetectorRef, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { ReactiveFormsModule, FormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { firstValueFrom, switchMap, catchError, of } from 'rxjs';
import { Product } from '../../../core/models/product.model';
import { User } from '../../../core/models/user.model';
import { Order } from '../../../core/models/order.model';
import { Category } from '../../../core/models/category.model';
import { SupportTicket } from '../../../core/models/support-ticket.model';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { normalizeImage, FALLBACK_IMG } from '../../../shared/utils/image.util';

/**
 * Admin Dashboard Component
 * Comprehensive admin panel for managing products, orders, users, etc.
 * Optimized with OnPush change detection
 */
@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, FormsModule],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminDashboardComponent implements OnInit {
  activeTab = signal<string>('dashboard');
  productViewMode = signal<'add' | 'list'>('add');
  
  // Data
  products = signal<Product[]>([]);
  orders = signal<Order[]>([]);
  admins = signal<User[]>([]);
  customers = signal<User[]>([]);
  categories = signal<Category[]>([]);
  supportTickets = signal<SupportTicket[]>([]);
  counts = signal({ products: 0, admins: 0, customers: 0, categories: 0, orders: 0, support: 0 });
  
  // Loading states
  loading = signal<boolean>(false);
  submitting = signal<boolean>(false);
  
  // Forms
  productForm: FormGroup;
  categoryForm: FormGroup;
  editProductForm: FormGroup;
  
  // Selected items
  selectedProduct = signal<Product | null>(null);
  selectedCustomer = signal<User | null>(null);
  
  // Orders accordion state
  expandedOrders = signal<Set<string>>(new Set());
  
  // Toast
  toast = signal<{ type: 'success' | 'error'; message: string } | null>(null);
  
  // Category management
  newCategoryName: string = '';
  
  // File upload for product image
  selectedFile = signal<File | null>(null);
  imagePreview = signal<string | null>(null);
  selectedFileName = signal<string | null>(null);
  fileUploadError = signal<string | null>(null);

  // File upload (EDIT MODAL) - Product image replacement
  editSelectedFile = signal<File | null>(null);
  editImagePreview = signal<string | null>(null);
  editSelectedFileName = signal<string | null>(null);
  editFileUploadError = signal<string | null>(null);
  editIsDragOver = signal<boolean>(false);
  
  readonly fallbackImg = FALLBACK_IMG;

  constructor(
    private fb: FormBuilder,
    private apiService: ApiService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
    private zone: NgZone
  ) {
    this.productForm = this.fb.group({
      name: ['', Validators.required],
      price: ['', [Validators.required, Validators.min(200)]],
      image: [''],
      description: [''],
      category: ['']
    });
    
    this.categoryForm = this.fb.group({
      name: ['', Validators.required]
    });

    this.editProductForm = this.fb.group({
      name: ['', Validators.required],
      price: ['', [Validators.required, Validators.min(200)]],
      description: [''],
      category: [''],
      imageFile: [null]
    });
  }

  ngOnInit(): void {
    this.loadDashboard();
    // First check query params to restore tab state on refresh
    this.restoreActiveTabFromQueryParams();
    // Then apply route intent (for deep links like /admin/add-product)
    this.applyRouteIntent();
  }

  private applyRouteIntent(): void {
    // Supports deep-link routes like /admin/add-product without breaking the tab-based UI.
    const path = this.route.snapshot.routeConfig?.path;
    if (path === 'admin/add-product') {
      this.setActiveTab('products');
      this.setProductViewMode('add');
    }
  }

  private restoreActiveTabFromQueryParams(): void {
    // Restore active tab from URL query params on page load/refresh
    const params = this.route.snapshot.queryParams;
    const tab = params['tab'];
    if (tab && this.isValidTab(tab)) {
      this.activeTab.set(tab);
      if (tab === 'products' && params['mode']) {
        const mode = params['mode'];
        if (mode === 'add' || mode === 'list') {
          this.setProductViewMode(mode);
        }
      }
      this.loadTabData(tab);
    }
  }

  private isValidTab(tab: string): boolean {
    const validTabs = ['dashboard', 'orders', 'products', 'admin', 'customer', 'categories', 'support'];
    return validTabs.includes(tab);
  }

  // Tab navigation
  setActiveTab(tab: string): void {
    this.activeTab.set(tab);
    // Update URL with query parameter to preserve tab on refresh
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
    if (tab === 'products') {
      // Don't reset view mode if already set, just load data
      if (this.productViewMode() === 'list') {
        this.loadProducts();
      }
    }
    this.loadTabData(tab);
  }

  setProductViewMode(mode: 'add' | 'list'): void {
    this.productViewMode.set(mode);
    // Update URL with mode query parameter
    if (this.activeTab() === 'products') {
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { tab: 'products', mode },
        queryParamsHandling: 'merge',
        replaceUrl: true
      });
    }
    if (mode === 'list') {
      // Always reload products when switching to list view
      this.loadProducts();
    }
  }

  private loadTabData(tab: string): void {
    switch (tab) {
      case 'orders':
        this.loadOrders();
        break;
      case 'products':
        this.loadProducts();
        this.loadCategories();
        break;
      case 'admin':
        this.loadAdmins();
        break;
      case 'customer':
        this.loadCustomers();
        break;
      case 'categories':
        this.loadCategories();
        break;
      case 'support':
        this.loadSupportTickets();
        break;
    }
  }

  // Dashboard
  private loadDashboard(): void {
    this.loading.set(true);
    Promise.all([
      firstValueFrom(this.apiService.fetchProducts(true)).catch(() => []),
      firstValueFrom(this.apiService.listAdmins()).catch(() => []),
      firstValueFrom(this.apiService.listCustomers()).catch(() => []),
      firstValueFrom(this.apiService.listCategories()).catch(() => []),
      firstValueFrom(this.apiService.fetchOrders()).catch(() => []),
      firstValueFrom(this.apiService.listSupportTickets()).catch(() => [])
    ]).then(([prods, admins, customers, cats, orders, tickets]) => {
      this.counts.set({
        products: (prods as Product[])?.length || 0,
        admins: (admins as User[])?.length || 0,
        customers: (customers as User[])?.length || 0,
        categories: (cats as Category[])?.length || 0,
        orders: (orders as Order[])?.length || 0,
        support: (tickets as SupportTicket[])?.length || 0
      });
      this.loading.set(false);
    });
  }

  // Products
  private loadProducts(): void {
    this.loading.set(true);
    this.apiService.fetchProducts(true).subscribe({
      next: (data) => {
        // Ensure we always set an array, even if data is null/undefined
        const productsList = Array.isArray(data) ? data : [];
        this.products.set(productsList);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error loading products:', err);
        this.products.set([]); // Set empty array on error
        this.loading.set(false);
      }
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    
    if (!file) {
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      this.fileUploadError.set('Please select a valid image file');
      this.selectedFile.set(null);
      this.imagePreview.set(null);
      this.selectedFileName.set(null);
      this.productForm.patchValue({ image: '' });
      return;
    }

    this.fileUploadError.set(null);
    this.selectedFile.set(file);
    this.selectedFileName.set(file.name);

    // Read file and create preview
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      this.imagePreview.set(result);
      // Store base64 data URL in form for backend
      this.productForm.patchValue({ image: result });
    };
    reader.onerror = () => {
      this.fileUploadError.set('Failed to read image file');
      this.selectedFile.set(null);
      this.imagePreview.set(null);
      this.selectedFileName.set(null);
    };
    reader.readAsDataURL(file);
  }

  onSubmitProduct(): void {
    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.apiService.createProduct(this.productForm.value).subscribe({
      next: () => {
        this.toast.set({ type: 'success', message: 'Product created' });
        setTimeout(() => this.toast.set(null), 3000);
        this.productForm.reset();
        // Reset file upload state
        this.selectedFile.set(null);
        this.imagePreview.set(null);
        this.selectedFileName.set(null);
        this.fileUploadError.set(null);
        this.loadProducts();
        this.submitting.set(false);
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to create product' });
        setTimeout(() => this.toast.set(null), 3000);
        this.submitting.set(false);
      }
    });
  }

  toggleProductActive(product: Product): void {
    const currentProduct = this.products().find(p => p._id === product._id) || product;
    
    // Create snapshot to preserve all fields
    const currentSnapshot: Product = {
      _id: currentProduct._id,
      name: currentProduct.name,
      price: currentProduct.price,
      image: currentProduct.image,
      description: currentProduct.description,
      category: currentProduct.category,
      isActive: currentProduct.isActive,
      createdAt: currentProduct.createdAt,
      updatedAt: currentProduct.updatedAt
    };
    
    this.apiService.toggleProductActive(product._id).subscribe({
      next: (updatedProduct) => {
        // Create NEW object with all fields explicitly set
        const completeProduct: Product = {
          _id: updatedProduct._id || currentSnapshot._id,
          name: updatedProduct.name || currentSnapshot.name,
          price: updatedProduct.price ?? currentSnapshot.price,
          image: updatedProduct.image || currentSnapshot.image,
          description: updatedProduct.description ?? currentSnapshot.description,
          category: updatedProduct.category ?? currentSnapshot.category,
          createdAt: updatedProduct.createdAt || currentSnapshot.createdAt,
          updatedAt: updatedProduct.updatedAt || currentSnapshot.updatedAt,
          isActive: updatedProduct.isActive !== undefined 
            ? updatedProduct.isActive 
            : !currentSnapshot.isActive
        };

        // Update products array IMMUTABLY - create new array with new objects
        this.products.update((list) => {
          return list.map((p) => {
            if (p._id === completeProduct._id) {
              // Return completely new object - no reference sharing
              return {
                _id: completeProduct._id,
                name: completeProduct.name,
                price: completeProduct.price,
                image: completeProduct.image,
                description: completeProduct.description,
                category: completeProduct.category,
                isActive: completeProduct.isActive,
                createdAt: completeProduct.createdAt,
                updatedAt: completeProduct.updatedAt
              };
            }
            return p;
          });
        });
        
        // Update selected product if it's the one being toggled
        // Create NEW object reference to trigger change detection
        this.selectedProduct.update((current) => {
          if (current && current._id === product._id) {
            return {
              _id: completeProduct._id,
              name: completeProduct.name,
              price: completeProduct.price,
              image: completeProduct.image,
              description: completeProduct.description,
              category: completeProduct.category,
              isActive: completeProduct.isActive,
              createdAt: completeProduct.createdAt,
              updatedAt: completeProduct.updatedAt
            };
          }
          return current;
        });
        
        // Force change detection
        this.cdr.markForCheck();
        this.toast.set({ type: 'success', message: 'Product status updated' });
        setTimeout(() => this.toast.set(null), 3000);
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to update product' });
        setTimeout(() => this.toast.set(null), 3000);
      }
    });
  }

  openProductDetails(product: Product): void {
    // Always get the latest product from the products array to ensure fresh state
    const latestProduct = this.products().find(p => p._id === product._id);
    
    if (!latestProduct) {
      // If product not found in list, fetch it fresh from API
      this.apiService.getProduct(product._id).subscribe({
        next: (freshProduct) => {
          this.initializeProductModal(freshProduct);
        },
        error: () => {
          // Fallback to the product passed in if fetch fails
          this.initializeProductModal(product);
        }
      });
    } else {
      // Use the latest product from the array
      // Create a new object reference to ensure change detection triggers
      const productCopy: Product = {
        _id: latestProduct._id,
        name: latestProduct.name,
        price: latestProduct.price,
        image: latestProduct.image,
        description: latestProduct.description,
        category: latestProduct.category,
        isActive: latestProduct.isActive,
        createdAt: latestProduct.createdAt,
        updatedAt: latestProduct.updatedAt
      };
      this.initializeProductModal(productCopy);
    }
  }

  private initializeProductModal(product: Product): void {
    // Ensure all required fields are present
    const completeProduct: Product = {
      ...product,
      _id: product._id,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
      isActive: product.isActive !== undefined ? product.isActive : true
    };

    this.selectedProduct.set(completeProduct);
    this.editProductForm.patchValue({
      name: completeProduct.name,
      price: completeProduct.price,
      description: completeProduct.description || '',
      category: completeProduct.category || ''
    });
    
    // Reset modal image replacement state
    this.editSelectedFile.set(null);
    this.editImagePreview.set(null);
    this.editSelectedFileName.set(null);
    this.editFileUploadError.set(null);
    this.editIsDragOver.set(false);
    
    // Force change detection to ensure all fields render
    this.cdr.markForCheck();
  }

  closeProductDetails(): void {
    // IMPORTANT: Set to null (not empty object) to properly destroy modal
    // The *ngIf="selectedProduct() as prod" will handle the lifecycle correctly
    this.selectedProduct.set(null);
    
    // Clean up modal upload state
    this.editSelectedFile.set(null);
    this.editImagePreview.set(null);
    this.editSelectedFileName.set(null);
    this.editFileUploadError.set(null);
    this.editIsDragOver.set(false);
    
    // Reset form to prevent stale values
    this.editProductForm.reset();
    
    // Force change detection to ensure modal closes properly
    this.cdr.markForCheck();
  }

  isProductActive(product: Product | null | undefined): boolean {
    // Treat undefined as active (default), only false means inactive
    if (!product) return false;
    // Explicitly check: true or undefined/null means active, only false means inactive
    return product.isActive !== false;
  }

  getProductStatusText(product: Product | null | undefined): string {
    // Return status text based on actual product state
    if (!product) return 'Deactivated';
    // If isActive is explicitly false, return "Deactivated", otherwise "Active"
    return product.isActive === false ? 'Deactivated' : 'Active';
  }

  updateSelectedProduct(): void {
    const current = this.selectedProduct();
    if (!current || this.editProductForm.invalid) return;
    if (this.editFileUploadError()) return;

    this.submitting.set(true);

    const file = this.editSelectedFile();
    const basePayload = {
      name: this.editProductForm.value.name,
      price: this.editProductForm.value.price,
      description: this.editProductForm.value.description,
      category: this.editProductForm.value.category
    };

    const payload: Partial<Product> | FormData = (() => {
      if (!file) return basePayload;
      const fd = new FormData();
      fd.append('name', String(basePayload.name ?? ''));
      fd.append('price', String(basePayload.price ?? ''));
      fd.append('description', String(basePayload.description ?? ''));
      fd.append('category', String(basePayload.category ?? ''));
      fd.append('image', file);
      return fd;
    })();

    // Store current product fields for preservation
    const currentProductSnapshot: Product = {
      _id: current._id,
      name: current.name,
      price: current.price,
      image: current.image,
      description: current.description,
      category: current.category,
      isActive: current.isActive,
      createdAt: current.createdAt,
      updatedAt: current.updatedAt
    };

    // Update product and then fetch complete product data
    this.apiService.updateProduct(current._id, payload).pipe(
      switchMap((updated) => {
        // After successful update, fetch the complete product to ensure all fields
        return this.apiService.getProduct(current._id).pipe(
          catchError(() => {
            // Fallback: Use updated response if getProduct fails
            return of(updated);
          })
        );
      })
    ).subscribe({
      next: (productData) => {
        // Create NEW object reference with ALL fields explicitly set
        // Never mutate - always create new object
        const completeProduct: Product = {
          _id: productData._id || currentProductSnapshot._id,
          name: productData.name || currentProductSnapshot.name,
          price: productData.price ?? currentProductSnapshot.price,
          image: productData.image || currentProductSnapshot.image,
          description: productData.description ?? currentProductSnapshot.description,
          category: productData.category ?? currentProductSnapshot.category,
          // CRITICAL: Preserve metadata fields from snapshot
          createdAt: productData.createdAt || currentProductSnapshot.createdAt,
          updatedAt: productData.updatedAt || currentProductSnapshot.updatedAt,
          isActive: productData.isActive !== undefined 
            ? productData.isActive 
            : (currentProductSnapshot.isActive !== undefined ? currentProductSnapshot.isActive : true)
        };

        // Update products array IMMUTABLY - create new array with new objects
        this.products.update((list) => {
          const newList = list.map((p) => {
            if (p._id === completeProduct._id) {
              // Return completely new object - no reference sharing
              return {
                _id: completeProduct._id,
                name: completeProduct.name,
                price: completeProduct.price,
                image: completeProduct.image,
                description: completeProduct.description,
                category: completeProduct.category,
                isActive: completeProduct.isActive,
                createdAt: completeProduct.createdAt,
                updatedAt: completeProduct.updatedAt
              };
            }
            // Return existing product unchanged
            return p;
          });
          return newList;
        });

        // Update selectedProduct with NEW object reference
        // This creates a fresh reference that triggers change detection
        this.selectedProduct.set({
          _id: completeProduct._id,
          name: completeProduct.name,
          price: completeProduct.price,
          image: completeProduct.image,
          description: completeProduct.description,
          category: completeProduct.category,
          isActive: completeProduct.isActive,
          createdAt: completeProduct.createdAt,
          updatedAt: completeProduct.updatedAt
        });

        // Clear modal state
        this.editSelectedFile.set(null);
        this.editImagePreview.set(null);
        this.editSelectedFileName.set(null);
        this.editFileUploadError.set(null);
        this.editIsDragOver.set(false);

        // Show success and trigger change detection
        this.toast.set({ type: 'success', message: 'Product updated' });
        setTimeout(() => this.toast.set(null), 3000);
        this.submitting.set(false);
        
        // CRITICAL: Force change detection for OnPush strategy
        this.cdr.markForCheck();
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to update product' });
        setTimeout(() => this.toast.set(null), 3000);
        this.submitting.set(false);
      }
    });
  }

  updateProduct(): void {
    this.updateSelectedProduct();
  }

  deactivateProduct(): void {
    const current = this.selectedProduct();
    if (!current) return;
    this.toggleProductActive(current);
  }

  deleteProduct(): void {
    this.deleteSelectedProduct();
  }

  closeModal(): void {
    this.closeProductDetails();
  }

  // ==========================
  // EDIT MODAL IMAGE UPLOAD
  // ==========================

  private stageEditImageFile(file: File): void {
    const ctrl = this.editProductForm.get('imageFile');
    const allowed = new Set(['image/png', 'image/jpeg', 'image/webp']);
    if (!allowed.has(file.type)) {
      this.editFileUploadError.set('Only PNG, JPEG, or WEBP images are allowed.');
      this.editSelectedFile.set(null);
      this.editImagePreview.set(null);
      this.editSelectedFileName.set(null);
      ctrl?.setErrors({ invalidType: true });
      return;
    }

    this.editFileUploadError.set(null);
    this.editSelectedFile.set(file);
    this.editSelectedFileName.set(file.name);
    ctrl?.setErrors(null);

    const reader = new FileReader();
    reader.onload = () => {
      this.editImagePreview.set(reader.result as string);
    };
    reader.onerror = () => {
      this.editFileUploadError.set('Failed to read image file.');
      this.editSelectedFile.set(null);
      this.editImagePreview.set(null);
      this.editSelectedFileName.set(null);
    };
    reader.readAsDataURL(file);
  }

  onEditFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.stageEditImageFile(file);
  }

  onEditUploadDragOver(event: DragEvent): void {
    event.preventDefault();
    this.editIsDragOver.set(true);
  }

  onEditUploadDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.editIsDragOver.set(false);
  }

  onEditUploadDrop(event: DragEvent): void {
    event.preventDefault();
    this.editIsDragOver.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (!file) return;
    this.stageEditImageFile(file);
  }

  deleteSelectedProduct(): void {
    const current = this.selectedProduct();
    if (!current) return;
    if (!confirm('Are you sure you want to delete this product?')) return;

    this.submitting.set(true);
    this.apiService.deleteProduct(current._id).subscribe({
      next: () => {
        this.products.update((list) => list.filter((p) => p._id !== current._id));
        this.closeProductDetails();
        this.toast.set({ type: 'success', message: 'Product deleted' });
        setTimeout(() => this.toast.set(null), 3000);
        this.submitting.set(false);
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to delete product' });
        setTimeout(() => this.toast.set(null), 3000);
        this.submitting.set(false);
      }
    });
  }

  // Orders
  private loadOrders(): void {
    this.loading.set(true);
    this.apiService.fetchOrders().subscribe({
      next: (data) => {
        this.orders.set(data || []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  toggleOrderExpanded(orderId: string): void {
    const expanded = new Set(this.expandedOrders());
    if (expanded.has(orderId)) {
      expanded.delete(orderId);
    } else {
      expanded.add(orderId);
    }
    this.expandedOrders.set(expanded);
  }

  isOrderExpanded(orderId: string): boolean {
    return this.expandedOrders().has(orderId);
  }

  updateOrderStatus(order: Order, status: string): void {
    this.apiService.updateOrderStatus(order._id, status).subscribe({
      next: (updatedOrder) => {
        this.orders.update((list) =>
          list.map((o) => (o._id === updatedOrder._id ? updatedOrder : o))
        );
        this.toast.set({ type: 'success', message: 'Order status updated' });
        setTimeout(() => this.toast.set(null), 3000);
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to update order' });
        setTimeout(() => this.toast.set(null), 3000);
      }
    });
  }

  updateOrderItemStatus(order: Order, itemIndex: number, status: string): void {
    this.apiService.updateOrderStatus(order._id, status, itemIndex).subscribe({
      next: (updatedOrder) => {
        this.orders.update((list) =>
          list.map((o) => (o._id === updatedOrder._id ? updatedOrder : o))
        );
        this.toast.set({ type: 'success', message: 'Item status updated' });
        setTimeout(() => this.toast.set(null), 3000);
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to update item status' });
        setTimeout(() => this.toast.set(null), 3000);
      }
    });
  }

  clearOrder(orderId: string): void {
    if (!confirm('Are you sure you want to remove this order from the list?')) return;
    
    this.apiService.deleteOrder(orderId).subscribe({
      next: () => {
        this.orders.update((list) => list.filter((o) => o._id !== orderId));
        const expanded = new Set(this.expandedOrders());
        expanded.delete(orderId);
        this.expandedOrders.set(expanded);
        this.toast.set({ type: 'success', message: 'Order removed' });
        setTimeout(() => this.toast.set(null), 3000);
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to remove order' });
        setTimeout(() => this.toast.set(null), 3000);
      }
    });
  }

  getItemStatusColor(status: string | undefined): string {
    if (status === 'pending') return '#f59e0b'; // Amber/gold
    if (status === 'accepted') return '#22c55e'; // Green
    return '#ef4444'; // Red
  }

  formatDate(dateString: string | undefined): string {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  // Admins
  private loadAdmins(): void {
    this.loading.set(true);
    this.apiService.listAdmins().subscribe({
      next: (data) => {
        this.admins.set(data || []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }


  // Customers
  private loadCustomers(): void {
    this.loading.set(true);
    const currentSelected = this.selectedCustomer();
    this.apiService.listCustomers().subscribe({
      next: (data) => {
        this.customers.set(data || []);
        // Restore selected customer if it still exists
        if (currentSelected && currentSelected._id) {
          const updated = (data || []).find(c => c._id === currentSelected._id);
          if (updated) {
            this.selectedCustomer.set(updated);
          } else {
            this.selectedCustomer.set(null);
          }
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  selectCustomer(customer: User): void {
    this.selectedCustomer.set(customer);
  }

  blockCustomer(customer: User): void {
    if (!customer._id) return;
    this.apiService.blockCustomer(customer._id).subscribe({
      next: () => {
        this.loadCustomers();
        // Update selected customer if it's the one being blocked
        const selected = this.selectedCustomer();
        if (selected && selected._id === customer._id) {
          this.selectedCustomer.set({ ...selected, isBlocked: true });
        }
        this.toast.set({ type: 'success', message: 'Customer blocked' });
        setTimeout(() => this.toast.set(null), 3000);
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to block customer' });
        setTimeout(() => this.toast.set(null), 3000);
      }
    });
  }

  unblockCustomer(customer: User): void {
    if (!customer._id) return;
    this.apiService.unblockCustomer(customer._id).subscribe({
      next: () => {
        this.loadCustomers();
        // Update selected customer if it's the one being unblocked
        const selected = this.selectedCustomer();
        if (selected && selected._id === customer._id) {
          this.selectedCustomer.set({ ...selected, isBlocked: false });
        }
        this.toast.set({ type: 'success', message: 'Customer unblocked' });
        setTimeout(() => this.toast.set(null), 3000);
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to unblock customer' });
        setTimeout(() => this.toast.set(null), 3000);
      }
    });
  }

  // Categories
  private loadCategories(): void {
    this.loading.set(true);
    this.apiService.listCategories().subscribe({
      next: (data) => {
        this.categories.set(data || []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  onSubmitCategory(): void {
    if (this.categoryForm.invalid) return;
    this.submitting.set(true);
    this.apiService.createCategory(this.categoryForm.value.name).subscribe({
      next: () => {
        this.toast.set({ type: 'success', message: 'Category created' });
        setTimeout(() => this.toast.set(null), 3000);
        this.categoryForm.reset();
        this.loadCategories();
        this.submitting.set(false);
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to create category' });
        setTimeout(() => this.toast.set(null), 3000);
        this.submitting.set(false);
      }
    });
  }

  addCategory(): void {
    if (!this.newCategoryName.trim()) return;
    this.submitting.set(true);
    this.apiService.createCategory(this.newCategoryName.trim()).subscribe({
      next: () => {
        this.toast.set({ type: 'success', message: 'Category created' });
        setTimeout(() => this.toast.set(null), 3000);
        this.newCategoryName = '';
        this.loadCategories();
        this.submitting.set(false);
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to create category' });
        setTimeout(() => this.toast.set(null), 3000);
        this.submitting.set(false);
      }
    });
  }

  // Support Tickets
  private loadSupportTickets(): void {
    this.loading.set(true);
    this.apiService.listSupportTickets().subscribe({
      next: (data) => {
        // Normalize status so undefined / empty / unknown becomes null
        const normalized = (data || []).map(ticket => ({
          ...ticket,
          status:
            ticket.status === 'solved' || ticket.status === 'not_solved'
              ? ticket.status
              : null
        }));
        this.supportTickets.set(normalized);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  // Mutually exclusive Support actions
  solveMessage(ticket: SupportTicket): void {
    this.updateStatus(ticket, 'solved');
  }

  markNotSolved(ticket: SupportTicket): void {
    this.updateStatus(ticket, 'not_solved');
  }

  // Internal helper to update status with optimistic UI
  private updateStatus(ticket: SupportTicket, status: 'solved' | 'not_solved'): void {
    // Update local state immediately for instant UI feedback
    const currentTickets = this.supportTickets();
    const updatedTickets = currentTickets.map(t => 
      t._id === ticket._id ? { ...t, status } : t
    );
    this.supportTickets.set(updatedTickets);

    // Call API to persist the change
    this.apiService.updateSupportTicket(ticket._id, { status }).subscribe({
      next: () => {
        this.toast.set({ type: 'success', message: 'Ticket status updated' });
        setTimeout(() => this.toast.set(null), 3000);
      },
      error: () => {
        // Revert on error
        this.supportTickets.set(currentTickets);
        this.toast.set({ type: 'error', message: 'Failed to update ticket' });
        setTimeout(() => this.toast.set(null), 3000);
      }
    });
  }

  clearAllTickets(): void {
    if (!confirm('Are you sure you want to clear all support tickets? This action cannot be undone.')) {
      return;
    }
    this.submitting.set(true);
    this.apiService.deleteAllSupportTickets().subscribe({
      next: () => {
        this.supportTickets.set([]);
        this.toast.set({ type: 'success', message: 'All tickets cleared' });
        setTimeout(() => this.toast.set(null), 3000);
        this.submitting.set(false);
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to clear tickets' });
        setTimeout(() => this.toast.set(null), 3000);
        this.submitting.set(false);
      }
    });
  }

  // Utilities
  normalizeImage(src: string | undefined): string | undefined {
    return normalizeImage(src);
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.onerror = null;
    img.src = this.fallbackImg;
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(amount);
  }

  logout(): void {
    this.authService.logout();
  }
}

